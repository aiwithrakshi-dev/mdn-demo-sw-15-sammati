import "dotenv/config";
import bcrypt from "bcryptjs";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import pino from "pino";
import { randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "../db";
import {
  smAuditLog,
  smConsentEvents,
  smLawPacks,
  smMemberships,
  smObligations,
  smOrganizations,
  smPasswordResets,
  smResources,
  smSessions,
  smUsers,
  type SammatiResource,
} from "./schema";
import { ensureInitialSeed, reseedDemoWorkspace } from "./seed";
import { assertDemoSiteUrl, scanDemoSite } from "./scanner";
import { sdkSource } from "./sdk";
import {
  encryptPrivate,
  hashConsentRecord,
  hashPrincipal,
  hashToken,
  maskPrincipal,
  normalizeConsentDate,
  requestDueDate,
  statutoryDueDate,
  verifyConsentHash,
} from "./security";
import { documentPdf } from "./pdf";

const logger = pino({
  name: "sammati-api",
  redact: ["req.headers.cookie", "password", "contact"],
});
const SESSION_COOKIE = "sm_session";
const SESSION_DAYS = 14;
const resourceKinds = new Set([
  "properties",
  "scans",
  "data-map",
  "notices",
  "consents",
  "requests",
  "processors",
  "incidents",
  "retention",
  "children",
  "safeguards",
  "obligations",
  "documents",
  "activity",
  "team",
]);
const roles = [
  "owner",
  "privacy_lead",
  "engineer",
  "legal_reviewer",
  "auditor",
  "platform_admin",
] as const;
type Role = (typeof roles)[number];
type AuthContext = {
  user: typeof smUsers.$inferSelect;
  org: typeof smOrganizations.$inferSelect;
  membership: typeof smMemberships.$inferSelect;
  organizations: Array<typeof smOrganizations.$inferSelect>;
  sessionId: string;
};
type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<unknown>;

const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(10).max(200),
});
const signupSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().email().max(320),
  password: z
    .string()
    .min(10)
    .max(200)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
  organizationName: z.string().trim().min(2).max(180),
  sector: z.string().trim().min(2).max(120).default("other"),
});
const resetRequestSchema = z.object({ email: z.string().email().max(320) });
const resetSchema = z.object({
  token: z.string().min(20),
  password: z
    .string()
    .min(10)
    .max(200)
    .regex(/[A-Za-z]/)
    .regex(/[0-9]/),
});
const switchSchema = z.object({ orgId: z.string().uuid() });
const publicConsentSchema = z.object({
  publicKey: z.string().min(3).max(160),
  identifier: z.string().min(3).max(320),
  event: z.enum(["given", "updated", "withdrawn"]),
  purposes: z.array(z.string().min(1).max(80)).max(24),
  noticeVersion: z.string().max(32).default("1"),
  language: z.string().max(16).default("en"),
  channel: z.string().max(32).default("banner"),
});
const publicRightsSchema = z.object({
  orgSlug: z.string().min(2).max(120),
  type: z.enum([
    "access",
    "correction",
    "completion",
    "updating",
    "erasure",
    "nominate",
    "grievance",
    "withdraw",
  ]),
  contact: z.string().min(3).max(320),
  description: z.string().trim().min(2).max(4000),
});
const verifyRightsSchema = z.object({
  reference: z.string().min(8).max(80),
  otp: z.string().regex(/^\d{6}$/),
});
const preferenceSchema = z.object({
  orgSlug: z.string().min(2).max(120),
  identifier: z.string().min(3).max(320),
  purposes: z.array(z.string().min(1).max(80)).max(24).default([]),
  event: z.enum(["given", "updated", "withdrawn"]).default("withdrawn"),
  noticeVersion: z.string().max(32).default("1"),
  language: z.string().max(16).default("en"),
});
const preferenceLookupSchema = z.object({
  orgSlug: z.string().min(2).max(120),
  identifier: z.string().min(3).max(320),
});
const demoSubmitSchema = z.object({
  kind: z.string().trim().min(1).max(48).default("contact"),
  payload: z
    .record(
      z.string().trim().min(1).max(80),
      z.union([
        z.string().max(1000),
        z.number().finite(),
        z.boolean(),
        z.array(z.string().max(200)).max(24),
      ])
    )
    .default({}),
});
const settingsPatchSchema = z.object({
  name: z.string().trim().min(2).max(180).optional(),
  legalName: z.string().trim().min(2).max(240).optional(),
  sector: z.string().trim().min(2).max(120).optional(),
  grievanceContact: z
    .union([
      z.string().trim().max(1000),
      z.record(z.string(), z.string().trim().max(200)),
    ])
    .optional(),
  internalTargetDays: z.number().int().min(1).max(90).optional(),
  languages: z
    .array(z.string().trim().min(2).max(16))
    .min(1)
    .max(12)
    .optional(),
});

function jsonError(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: unknown
) {
  return res
    .status(status)
    .json({ error: { code, message, ...(fields ? { fields } : {}) } });
}
function parseJson(value: string | null | undefined): any {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
function iso(value: Date | string | null | undefined): string | null {
  return value ? new Date(value).toISOString() : null;
}
function clientIp(req: Request): string {
  return (req.ip || req.socket.remoteAddress || "unknown")
    .replace(/^::ffff:/, "")
    .split(".")
    .slice(0, 3)
    .concat(["0"])
    .join(".");
}
function sessionToken(req: Request): string | undefined {
  const header = req.header("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  const raw = req.header("cookie") || "";
  return raw
    .split(";")
    .map(v => v.trim())
    .find(v => v.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
}
function serializeResource(row: SammatiResource) {
  const custom = parseJson(row.data);
  return {
    ...custom,
    id: row.id,
    title: row.title,
    description: row.description || "",
    status: row.status,
    source: row.source || null,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}
function safeBody(body: unknown): Record<string, unknown> {
  return body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}
function wrap(handler: AsyncHandler): RequestHandler {
  return (req, res, next) => {
    void handler(req, res, next).catch(next);
  };
}
function settingsPayload(
  org: typeof smOrganizations.$inferSelect,
  languages: string[]
) {
  const contact = parseJson(org.grievanceContact);
  const grievanceContact = Object.keys(contact).length
    ? contact
    : org.grievanceContact || "";
  return {
    id: org.id,
    name: org.name,
    legalName: org.legalName,
    slug: org.slug,
    sector: org.sector,
    grievanceContact,
    internalTargetDays: org.internalRequestTargetDays,
    languages,
    childrenService: org.childrenService,
    significantDataFiduciary: org.significantDataFiduciary,
  };
}

const propertyLocks = new Map<string, Promise<void>>();
async function withPropertyLock<T>(
  propertyId: string,
  operation: () => Promise<T>
): Promise<T> {
  const previous = propertyLocks.get(propertyId) || Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>(resolve => {
    release = resolve;
  });
  propertyLocks.set(propertyId, current);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (propertyLocks.get(propertyId) === current)
      propertyLocks.delete(propertyId);
  }
}

function isHttpsRequest(req: Request): boolean {
  const forwarded = req
    .header("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwarded) return forwarded === "https";
  if (req.protocol === "https") return true;
  return process.env.APP_URL?.startsWith("https://") === true;
}

async function audit(
  ctx: Partial<AuthContext>,
  req: Request,
  action: string,
  resourceKind?: string,
  resourceId?: string,
  metadata: Record<string, unknown> = {}
) {
  const db = await getDb();
  if (!db) return;
  await db.insert(smAuditLog).values({
    id: randomUUID(),
    orgId: ctx.org?.id,
    userId: ctx.user?.id,
    action,
    resourceKind,
    resourceId,
    metadata: JSON.stringify(metadata),
    ip: clientIp(req),
  });
}

export async function loadAuth(req: Request): Promise<AuthContext | null> {
  const token = sessionToken(req);
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  const sessions = await db
    .select()
    .from(smSessions)
    .where(eq(smSessions.tokenHash, hashToken(token)))
    .limit(1);
  const session = sessions[0];
  if (!session || new Date(session.expiresAt).getTime() <= Date.now())
    return null;
  const users = await db
    .select()
    .from(smUsers)
    .where(eq(smUsers.id, session.userId))
    .limit(1);
  const memberships = await db
    .select()
    .from(smMemberships)
    .where(
      and(
        eq(smMemberships.userId, session.userId),
        eq(smMemberships.orgId, session.orgId),
        eq(smMemberships.status, "active")
      )
    )
    .limit(1);
  const orgs = await db
    .select()
    .from(smOrganizations)
    .innerJoin(smMemberships, eq(smOrganizations.id, smMemberships.orgId))
    .where(
      and(
        eq(smMemberships.userId, session.userId),
        eq(smMemberships.status, "active")
      )
    );
  const org = (
    await db
      .select()
      .from(smOrganizations)
      .where(eq(smOrganizations.id, session.orgId))
      .limit(1)
  )[0];
  if (!users[0] || !memberships[0] || !org) return null;
  const organizations = orgs.map(row => row.sm_organizations);
  return {
    user: users[0],
    org,
    membership: memberships[0],
    organizations,
    sessionId: session.id,
  };
}
async function requireAuth(
  req: Request,
  res: Response
): Promise<AuthContext | null> {
  const ctx = await loadAuth(req);
  if (!ctx) {
    jsonError(res, 401, "UNAUTHENTICATED", "Sign in to continue.");
    return null;
  }
  return ctx;
}
function permission(role: Role, kind: string, action: string): boolean {
  if (role === "platform_admin") return false;
  if (kind === "team") return role === "owner";
  if (["properties", "scans"].includes(kind))
    return ["owner", "privacy_lead", "engineer"].includes(role);
  if (kind === "data-map")
    return ["owner", "privacy_lead", "legal_reviewer"].includes(role);
  if (["notices", "documents"].includes(kind))
    return action === "publish" || action === "approve"
      ? ["owner", "legal_reviewer"].includes(role)
      : ["owner", "privacy_lead", "legal_reviewer"].includes(role);
  if (["requests", "retention"].includes(kind))
    return (
      ["owner", "privacy_lead"].includes(role) ||
      (role === "engineer" && ["assign", "confirm"].includes(action))
    );
  if (kind === "incidents")
    return (
      ["owner", "privacy_lead", "legal_reviewer"].includes(role) ||
      (role === "engineer" && ["assign", "confirm"].includes(action))
    );
  if (["processors", "safeguards", "children"].includes(kind))
    return ["owner", "privacy_lead", "legal_reviewer"].includes(role);
  if (kind === "consents") return roles.includes(role);
  return ["owner", "privacy_lead", "legal_reviewer"].includes(role);
}
function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = isHttpsRequest(req);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    maxAge: SESSION_DAYS * 86_400_000,
    path: "/",
  });
}
function clearSessionCookie(req: Request, res: Response) {
  const secure = isHttpsRequest(req);
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure,
    sameSite: secure ? "none" : "lax",
    path: "/",
  });
}

async function findPropertyByKey(publicKey: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(smResources)
    .where(eq(smResources.kind, "properties"));
  return (
    rows
      .map(row => ({ row, data: parseJson(row.data) }))
      .find(
        item => item.data.publicKey === publicKey && item.data.verified === true
      ) || null
  );
}
async function findOrgBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;
  return (
    (
      await db
        .select()
        .from(smOrganizations)
        .where(eq(smOrganizations.slug, slug))
        .limit(1)
    )[0] || null
  );
}
function canonicalDemoSlug(slug: string): string {
  return slug === "store" ? "kirana-mart" : slug;
}
function demoPropertyMatches(data: any, requestedSlug: string): boolean {
  const slug = canonicalDemoSlug(requestedSlug);
  return (
    data.slug === slug ||
    data.demoPath === `/demo-sites/${requestedSlug}` ||
    data.demoPath === `/demo-sites/${slug}`
  );
}
function taskComplete(task: any): boolean {
  return [
    "complete",
    "completed",
    "closed",
    "resolved",
    "done",
    "ignored",
  ].includes(String(task?.status || "").toLowerCase());
}

async function dashboard(ctx: AuthContext) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const resources = await db
    .select()
    .from(smResources)
    .where(eq(smResources.orgId, ctx.org.id));
  const consents = await db
    .select()
    .from(smConsentEvents)
    .where(eq(smConsentEvents.orgId, ctx.org.id));
  const publishedPack = (
    await db
      .select()
      .from(smLawPacks)
      .where(eq(smLawPacks.status, "published"))
      .orderBy(desc(smLawPacks.publishedAt))
      .limit(1)
  )[0];
  const obligations = publishedPack
    ? await db
        .select()
        .from(smObligations)
        .where(eq(smObligations.packId, publishedPack.id))
    : [];
  const byKind = (kind: string) => resources.filter(row => row.kind === kind);
  const dataFor = (kind: string) =>
    byKind(kind).map(row => parseJson(row.data));
  const statuses = (kind: string) => byKind(kind).map(row => row.status);
  const hasReady = (kind: string) =>
    statuses(kind).some(status =>
      [
        "published",
        "approved",
        "confirmed",
        "configured",
        "complete",
        "signed",
        "closed",
        "resolved",
      ].includes(status)
    );
  const processorRows = byKind("processors");
  const individualProcessors = processorRows.filter(
    row => parseJson(row.data).processorKey
  );
  const processorTotal = individualProcessors.length
    ? individualProcessors.length
    : processorRows.reduce(
        (sum, row) => sum + Number(parseJson(row.data).total || 0),
        0
      );
  const missingDpas = individualProcessors.length
    ? individualProcessors.filter(
        row => parseJson(row.data).contractStatus !== "signed"
      ).length
    : processorRows.reduce(
        (sum, row) => sum + Number(parseJson(row.data).missingDpas || 0),
        0
      );
  const requestRows = byKind("requests");
  const individualRequests = requestRows.filter(
    row => parseJson(row.data).requestKey
  );
  const openRows = individualRequests.length
    ? individualRequests.filter(row =>
        ["open", "pending_verification", "in_progress"].includes(row.status)
      )
    : requestRows.filter(row =>
        ["open", "pending_verification", "in_progress"].includes(row.status)
      );
  const requestOpen = individualRequests.length
    ? openRows.length
    : requestRows.reduce(
        (sum, row) => sum + Number(parseJson(row.data).open || 0),
        0
      );
  const dueDays = openRows
    .map(row => {
      const due = parseJson(row.data).dueInternal;
      return typeof due === "string"
        ? Math.ceil((new Date(due).getTime() - Date.now()) / 86_400_000)
        : null;
    })
    .filter((value): value is number => value !== null);
  const requestDue = dueDays.length ? Math.max(0, Math.min(...dueDays)) : 0;
  const safeguards = dataFor("safeguards");
  const safeguardRatio = safeguards.length
    ? Math.max(
        ...safeguards.map(data =>
          Number(data.controls)
            ? Number(data.met || 0) / Number(data.controls)
            : 0
        )
      )
    : 0;
  const incidentRows = byKind("incidents");
  const evidence: Record<string, "met" | "partly" | "not_met"> = {};
  for (const obligation of obligations) {
    const code = obligation.code;
    let state: "met" | "partly" | "not_met" = "not_met";
    if (code === "notice")
      state = statuses("notices").includes("published")
        ? "met"
        : statuses("notices").some(status =>
              ["approved", "in_review", "draft"].includes(status)
            )
          ? "partly"
          : "not_met";
    else if (code === "consent") state = consents.length ? "met" : "not_met";
    else if (code === "withdrawal")
      state = consents.some(row => row.event === "withdrawn")
        ? "met"
        : consents.length
          ? "partly"
          : "not_met";
    else if (code === "security")
      state =
        safeguardRatio >= 1
          ? "met"
          : safeguardRatio > 0
            ? "partly"
            : hasReady("safeguards")
              ? "partly"
              : "not_met";
    else if (code === "breach")
      state =
        incidentRows.length === 0 ||
        incidentRows.every(row => ["closed", "resolved"].includes(row.status))
          ? "met"
          : incidentRows.some(
                row =>
                  parseJson(row.data).boardInitialAt ||
                  parseJson(row.data).principalsNotifiedAt
              )
            ? "partly"
            : "not_met";
    else if (code === "retention")
      state = hasReady("retention") ? "met" : "not_met";
    else if (code === "rights") state = requestRows.length ? "met" : "not_met";
    else if (code === "grievance")
      state = ctx.org.grievanceContact ? "met" : "not_met";
    else if (code === "children")
      state = !ctx.org.childrenService
        ? "met"
        : hasReady("children")
          ? "met"
          : statuses("children").length
            ? "partly"
            : "not_met";
    else if (code === "processor")
      state =
        processorTotal > 0 && missingDpas === 0
          ? "met"
          : processorTotal > 0
            ? "partly"
            : "not_met";
    else if (code === "contact")
      state = ctx.org.grievanceContact ? "met" : "not_met";
    else if (code === "logs")
      state =
        consents.length && byKind("activity").length
          ? "met"
          : consents.length || byKind("activity").length
            ? "partly"
            : "not_met";
    evidence[code] = state;
  }
  const met = obligations.filter(row => evidence[row.code] === "met").length;
  const partly = obligations.filter(
    row => evidence[row.code] === "partly"
  ).length;
  const notMet = obligations.length - met - partly;
  const totalWeight = obligations.reduce((sum, row) => sum + row.weight, 0);
  const achievedWeight = obligations.reduce(
    (sum, row) =>
      sum +
      (evidence[row.code] === "met"
        ? row.weight
        : evidence[row.code] === "partly"
          ? row.weight / 2
          : 0),
    0
  );
  const consentByDay = new Map<string, { given: number; withdrawn: number }>();
  consents.forEach(row => {
    const date = new Date(row.at).toISOString().slice(0, 10);
    const point = consentByDay.get(date) || { given: 0, withdrawn: 0 };
    if (row.event === "withdrawn") point.withdrawn += 1;
    else point.given += 1;
    consentByDay.set(date, point);
  });
  const trend = [...consentByDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30)
    .map(([date, value]) => ({ date, ...value }));
  const now = Date.now();
  const recent = consents.filter(
    row => now - new Date(row.at).getTime() <= 30 * 86_400_000
  ).length;
  const prior = consents.filter(row => {
    const age = now - new Date(row.at).getTime();
    return age > 30 * 86_400_000 && age <= 60 * 86_400_000;
  }).length;
  const activities = byKind("activity")
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 10)
    .map(row => {
      const data = parseJson(row.data);
      return {
        id: row.id,
        title: row.title,
        detail: row.description || "",
        at: data.at || iso(row.updatedAt),
        kind: data.kind || "activity",
      };
    });
  const nextActions = resources
    .filter(row =>
      ["partly", "draft", "in_review", "active", "needs_review"].includes(
        row.status
      )
    )
    .slice(0, 8)
    .map(row => ({
      id: row.id,
      title: row.title,
      description: row.description || "Review this item.",
      source: row.source || "Sammati",
      route: `/app/${row.kind}/${row.id}`,
      status: row.status,
    }));
  const metWeight = obligations.reduce(
    (sum, row) => sum + (evidence[row.code] === "met" ? row.weight : 0),
    0
  );
  return {
    score: totalWeight ? Math.round((metWeight / totalWeight) * 100) : 0,
    met,
    partly,
    notMet,
    total: obligations.length,
    consentTotal: consents.length,
    consentGrowth: prior ? Math.round(((recent - prior) / prior) * 100) : 0,
    openRequests: requestOpen,
    requestDue,
    processorTotal,
    missingDpas,
    trend,
    activity: activities,
    nextActions,
    properties: byKind("properties").map(serializeResource),
  };
}

export async function registerSammati(app: Express): Promise<void> {
  try {
    await ensureInitialSeed();
  } catch (error) {
    logger.warn(
      { err: error instanceof Error ? error.message : "seed failed" },
      "Sammati seed unavailable; API will report database errors"
    );
  }
  const router = express.Router();
  router.use(express.json({ limit: "1mb" }));

  router.get(
    "/auth/me",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      res.json({
        user: {
          id: ctx.user.id,
          name: ctx.user.name,
          email: ctx.user.email,
          role: ctx.membership.role,
        },
        org: {
          id: ctx.org.id,
          name: ctx.org.name,
          slug: ctx.org.slug,
          sector: ctx.org.sector,
        },
        organizations: ctx.organizations.map(org => ({
          id: org.id,
          name: org.name,
          slug: org.slug,
          sector: org.sector,
        })),
      });
    })
  );
  router.post(
    "/auth/login",
    wrap(async (req, res) => {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Enter a valid email and password.",
          parsed.error.flatten().fieldErrors
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const users = await db
        .select()
        .from(smUsers)
        .where(eq(smUsers.email, parsed.data.email.toLowerCase()))
        .limit(1);
      const user = users[0];
      if (!user) {
        await audit({}, req, "auth.login_failed", undefined, undefined, {
          reason: "invalid_credentials",
        });
        return jsonError(
          res,
          401,
          "INVALID_CREDENTIALS",
          "Email or password is incorrect."
        );
      }
      if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now())
        return jsonError(
          res,
          423,
          "ACCOUNT_LOCKED",
          "Too many attempts. Try again in 15 minutes."
        );
      const valid = await bcrypt.compare(
        parsed.data.password,
        user.passwordHash
      );
      if (!valid) {
        const failures = user.failedLogins + 1;
        await db
          .update(smUsers)
          .set({
            failedLogins: failures >= 5 ? 0 : failures,
            lockedUntil:
              failures >= 5 ? new Date(Date.now() + 15 * 60_000) : null,
          })
          .where(eq(smUsers.id, user.id));
        await audit(
          { user } as Partial<AuthContext>,
          req,
          "auth.login_failed",
          undefined,
          undefined,
          { reason: "invalid_credentials" }
        );
        return jsonError(
          res,
          failures >= 5 ? 423 : 401,
          failures >= 5 ? "ACCOUNT_LOCKED" : "INVALID_CREDENTIALS",
          failures >= 5
            ? "Too many attempts. Try again in 15 minutes."
            : "Email or password is incorrect."
        );
      }
      const memberships = await db
        .select()
        .from(smMemberships)
        .where(
          and(
            eq(smMemberships.userId, user.id),
            eq(smMemberships.status, "active")
          )
        )
        .limit(1);
      const membership = memberships[0];
      if (!membership)
        return jsonError(
          res,
          403,
          "NO_ORGANIZATION",
          "This account is not assigned to an organisation."
        );
      const token = randomBytes(32).toString("base64url");
      await db.insert(smSessions).values({
        id: randomUUID(),
        userId: user.id,
        orgId: membership.orgId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
        ip: clientIp(req),
        userAgent: req.get("user-agent")?.slice(0, 255),
      });
      await db
        .update(smUsers)
        .set({ failedLogins: 0, lockedUntil: null })
        .where(eq(smUsers.id, user.id));
      setSessionCookie(req, res, token);
      await audit({ user } as Partial<AuthContext>, req, "auth.login");
      res.json({ success: true });
    })
  );
  router.post(
    "/auth/logout",
    wrap(async (req, res) => {
      const token = sessionToken(req);
      const ctx = await loadAuth(req);
      const db = await getDb();
      if (token && db)
        await db
          .delete(smSessions)
          .where(eq(smSessions.tokenHash, hashToken(token)));
      clearSessionCookie(req, res);
      if (ctx) await audit(ctx, req, "auth.logout");
      res.json({ success: true });
    })
  );
  router.post(
    "/auth/signup",
    wrap(async (req, res) => {
      const parsed = signupSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Check the highlighted fields.",
          parsed.error.flatten().fieldErrors
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const email = parsed.data.email.toLowerCase();
      if (
        (
          await db
            .select({ id: smUsers.id })
            .from(smUsers)
            .where(eq(smUsers.email, email))
            .limit(1)
        ).length
      )
        return jsonError(
          res,
          409,
          "EMAIL_EXISTS",
          "An account already uses this email."
        );
      const userId = randomUUID();
      const orgId = randomUUID();
      await db.insert(smUsers).values({
        id: userId,
        name: parsed.data.name,
        email,
        passwordHash: await bcrypt.hash(parsed.data.password, 12),
        platformRole: "user",
      });
      await db.insert(smOrganizations).values({
        id: orgId,
        name: parsed.data.organizationName,
        legalName: parsed.data.organizationName,
        slug: `${parsed.data.organizationName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${orgId.slice(0, 6)}`,
        sector: parsed.data.sector,
        grievanceContact: JSON.stringify({ email }),
      });
      await db.insert(smMemberships).values({
        id: randomUUID(),
        userId,
        orgId,
        role: "owner",
        status: "active",
      });
      const token = randomBytes(32).toString("base64url");
      await db.insert(smSessions).values({
        id: randomUUID(),
        userId,
        orgId,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
        ip: clientIp(req),
        userAgent: req.get("user-agent")?.slice(0, 255),
      });
      setSessionCookie(req, res, token);
      res.status(201).json({ success: true });
    })
  );
  router.post(
    "/auth/forgot-password",
    wrap(async (req, res) => {
      const parsed = resetRequestSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(res, 400, "VALIDATION_ERROR", "Enter a valid email.");
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const user = (
        await db
          .select()
          .from(smUsers)
          .where(eq(smUsers.email, parsed.data.email.toLowerCase()))
          .limit(1)
      )[0];
      const response: Record<string, unknown> = { success: true };
      if (user) {
        const token = randomBytes(32).toString("base64url");
        await db.insert(smPasswordResets).values({
          id: randomUUID(),
          userId: user.id,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + 30 * 60_000),
        });
        if (process.env.DEMO_MODE === "true")
          response.demoLink = `/reset-password/${token}`;
      }
      res.json(response);
    })
  );
  router.post(
    "/auth/reset-password",
    wrap(async (req, res) => {
      const parsed = resetSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Choose a password with at least 10 characters, a letter and a number."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const reset = (
        await db
          .select()
          .from(smPasswordResets)
          .where(eq(smPasswordResets.tokenHash, hashToken(parsed.data.token)))
          .limit(1)
      )[0];
      if (
        !reset ||
        reset.usedAt ||
        new Date(reset.expiresAt).getTime() < Date.now()
      )
        return jsonError(
          res,
          400,
          "INVALID_RESET",
          "This reset link is invalid or expired."
        );
      await db
        .update(smUsers)
        .set({ passwordHash: await bcrypt.hash(parsed.data.password, 12) })
        .where(eq(smUsers.id, reset.userId));
      await db
        .update(smPasswordResets)
        .set({ usedAt: new Date() })
        .where(eq(smPasswordResets.id, reset.id));
      res.json({ success: true });
    })
  );

  router.post(
    "/orgs/switch",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const parsed = switchSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Choose a valid organisation."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const membership = (
        await db
          .select()
          .from(smMemberships)
          .where(
            and(
              eq(smMemberships.userId, ctx.user.id),
              eq(smMemberships.orgId, parsed.data.orgId),
              eq(smMemberships.status, "active")
            )
          )
          .limit(1)
      )[0];
      if (!membership)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "You do not belong to that organisation."
        );
      await db
        .update(smSessions)
        .set({ orgId: parsed.data.orgId })
        .where(eq(smSessions.id, ctx.sessionId));
      await audit(ctx, req, "org.switch", undefined, parsed.data.orgId);
      res.json({ success: true });
    })
  );
  router.get(
    "/dashboard",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      try {
        res.json(await dashboard(ctx));
      } catch {
        jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      }
    })
  );
  router.get(
    "/public/demo-summary",
    wrap(async (_req, res) => {
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const org = (
        await db
          .select()
          .from(smOrganizations)
          .where(eq(smOrganizations.slug, "kirana-mart"))
          .limit(1)
      )[0];
      if (!org)
        return jsonError(
          res,
          404,
          "DEMO_NOT_SEEDED",
          "The demo workspace is not seeded."
        );
      const memberships = await db
        .select()
        .from(smMemberships)
        .where(
          and(eq(smMemberships.orgId, org.id), eq(smMemberships.role, "owner"))
        )
        .limit(1);
      const user = memberships[0]
        ? (
            await db
              .select()
              .from(smUsers)
              .where(eq(smUsers.id, memberships[0].userId))
              .limit(1)
          )[0]
        : undefined;
      if (!user || !memberships[0])
        return jsonError(
          res,
          404,
          "DEMO_NOT_SEEDED",
          "The demo workspace is not seeded."
        );
      const summary = await dashboard({
        user,
        org,
        membership: memberships[0],
        organizations: [org],
        sessionId: "public-demo",
      });
      res.json({
        score: summary.score,
        met: summary.met,
        partly: summary.partly,
        notMet: summary.notMet,
        total: summary.total,
        consentTotal: summary.consentTotal,
        openRequests: summary.openRequests,
        processorTotal: summary.processorTotal,
        nextActions: summary.nextActions.map(
          ({ id, title, description, source, route }) => ({
            id,
            title,
            description,
            source,
            route,
          })
        ),
      });
    })
  );
  router.get(
    "/settings",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const property = (
        await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, "properties")
            )
          )
          .limit(1)
      )[0];
      const languages = property
        ? (parseJson(property.data).languages as string[] | undefined) || ["en"]
        : ["en"];
      res.json(settingsPayload(ctx.org, languages));
    })
  );
  router.patch(
    "/settings",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (
        ctx.membership.role !== "owner" &&
        ctx.membership.role !== "platform_admin"
      )
        return jsonError(
          res,
          403,
          "FORBIDDEN",
          "Only an owner can change organisation settings."
        );
      const parsed = settingsPatchSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Check the organisation settings.",
          parsed.error.flatten().fieldErrors
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const changes: Partial<typeof smOrganizations.$inferInsert> = {};
      if (parsed.data.name !== undefined) changes.name = parsed.data.name;
      if (parsed.data.legalName !== undefined)
        changes.legalName = parsed.data.legalName;
      if (parsed.data.sector !== undefined) changes.sector = parsed.data.sector;
      if (parsed.data.grievanceContact !== undefined)
        changes.grievanceContact =
          typeof parsed.data.grievanceContact === "string"
            ? parsed.data.grievanceContact
            : JSON.stringify(parsed.data.grievanceContact);
      if (parsed.data.internalTargetDays !== undefined)
        changes.internalRequestTargetDays = parsed.data.internalTargetDays;
      if (Object.keys(changes).length)
        await db
          .update(smOrganizations)
          .set(changes)
          .where(eq(smOrganizations.id, ctx.org.id));
      if (parsed.data.languages) {
        const properties = await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, "properties")
            )
          );
        for (const property of properties)
          await db
            .update(smResources)
            .set({
              data: JSON.stringify({
                ...parseJson(property.data),
                languages: parsed.data.languages,
              }),
            })
            .where(eq(smResources.id, property.id));
      }
      await audit(ctx, req, "settings.update", "organization", ctx.org.id, {
        fields: Object.keys(parsed.data),
      });
      const updated = (
        await db
          .select()
          .from(smOrganizations)
          .where(eq(smOrganizations.id, ctx.org.id))
          .limit(1)
      )[0]!;
      const property = (
        await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, "properties")
            )
          )
          .limit(1)
      )[0];
      res.json(
        settingsPayload(
          updated,
          property
            ? (parseJson(property.data).languages as string[] | undefined) || [
                "en",
              ]
            : ["en"]
        )
      );
    })
  );
  router.post(
    "/settings/reset-demo",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (
        ctx.membership.role !== "owner" &&
        ctx.membership.role !== "platform_admin"
      )
        return jsonError(
          res,
          403,
          "FORBIDDEN",
          "Only an owner can reset demo data."
        );
      if (
        !new Set(["kirana-mart", "arogya-labs", "pragati-kids"]).has(
          ctx.org.slug
        )
      )
        return jsonError(
          res,
          403,
          "DEMO_ONLY",
          "Reset demo data is available only for seeded demo organisations."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      await reseedDemoWorkspace(ctx.org.id);
      await audit(ctx, req, "settings.reset_demo", "organization", ctx.org.id, {
        demoOnly: true,
      });
      res.json({
        success: true,
        orgId: ctx.org.id,
        warning:
          "Demo resources and consent events were reseeded for this organisation. Identity, memberships and law-pack data were preserved.",
      });
    })
  );

  router.get(
    "/resources/:kind",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (!resourceKinds.has(req.params.kind))
        return jsonError(
          res,
          404,
          "RESOURCE_KIND_NOT_FOUND",
          "Unknown resource kind."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      if (req.params.kind === "consents") {
        const rows = await db
          .select()
          .from(smConsentEvents)
          .where(eq(smConsentEvents.orgId, ctx.org.id))
          .orderBy(desc(smConsentEvents.at))
          .limit(100);
        return res.json({
          items: rows.map(row => ({
            id: row.id,
            title: `${row.event} consent`,
            description: `Principal ${row.principalMask}`,
            status: row.event,
            source: `Notice ${row.noticeVersion}`,
            createdAt: iso(row.at),
            propertyId: row.propertyId,
            principalHash: row.principalHash,
            principalMask: row.principalMask,
            event: row.event,
            purposes: parseJson(row.purposes),
            noticeVersion: row.noticeVersion,
            language: row.language,
            channel: row.channel,
            prevHash: row.prevHash,
            hash: row.hash,
          })),
        });
      }
      if (req.params.kind === "team") {
        const rows = await db
          .select()
          .from(smMemberships)
          .where(eq(smMemberships.orgId, ctx.org.id));
        const users = await Promise.all(
          rows.map(
            async membership =>
              (
                await db
                  .select()
                  .from(smUsers)
                  .where(eq(smUsers.id, membership.userId))
                  .limit(1)
              )[0]
          )
        );
        return res.json({
          items: rows.map((membership, index) => ({
            id: membership.id,
            title: users[index]?.name || "Team member",
            description: users[index]?.email || "",
            status: membership.status,
            source: "Membership",
            createdAt: iso(membership.createdAt),
            role: membership.role,
            email: users[index]?.email || null,
          })),
        });
      }
      const rows = await db
        .select()
        .from(smResources)
        .where(
          and(
            eq(smResources.orgId, ctx.org.id),
            eq(smResources.kind, req.params.kind)
          )
        )
        .orderBy(desc(smResources.updatedAt))
        .limit(Math.min(Number(req.query.limit) || 100, 100));
      res.json({ items: rows.map(serializeResource) });
    })
  );
  router.post(
    "/resources/:kind",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      if (
        !resourceKinds.has(req.params.kind) ||
        req.params.kind === "consents" ||
        req.params.kind === "team"
      )
        return jsonError(
          res,
          400,
          "INVALID_RESOURCE_KIND",
          "This resource is managed by a dedicated endpoint."
        );
      if (!permission(ctx.membership.role as Role, req.params.kind, "create"))
        return jsonError(
          res,
          403,
          "FORBIDDEN",
          "Your role cannot create this resource."
        );
      const body = safeBody(req.body);
      const title = typeof body.title === "string" ? body.title.trim() : "";
      if (!title || title.length > 240)
        return jsonError(res, 400, "VALIDATION_ERROR", "A title is required.", {
          title: "Required",
        });
      const { title: _title, description, status, source, ...custom } = body;
      if (["notices","documents"].includes(req.params.kind) && status && status !== "draft") return jsonError(res,409,"ACTION_REQUIRED","Create a draft before review, approval and publication.");
      if (["requests","incidents"].includes(req.params.kind) && status === "closed") return jsonError(res,409,"ACTION_REQUIRED","Closure must follow its evidence-checked action.");
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const id = randomUUID();
      await db.insert(smResources).values({
        id,
        orgId: ctx.org.id,
        kind: req.params.kind,
        title,
        description: typeof description === "string" ? description : null,
        status: typeof status === "string" ? status : "draft",
        source: typeof source === "string" ? source : "User entry",
        data: JSON.stringify({ ...custom, createdBy: ctx.user.id }),
      });
      await audit(ctx, req, "resource.create", req.params.kind, id);
      const row = (
        await db
          .select()
          .from(smResources)
          .where(eq(smResources.id, id))
          .limit(1)
      )[0]!;
      res.status(201).json(serializeResource(row));
    })
  );
  router.get(
    "/resources/:kind/:id/pdf",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const row = (
        await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.id, req.params.id),
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, req.params.kind)
            )
          )
          .limit(1)
      )[0];
      if (!row)
        return jsonError(res, 404, "RESOURCE_NOT_FOUND", "Resource not found.");
      const data = parseJson(row.data);
      const language =
        typeof req.query.language === "string" &&
        /^[A-Za-z-]{2,16}$/.test(req.query.language)
          ? req.query.language
          : "en";
      const stored =
        row.kind === "notices" &&
        data.content &&
        typeof data.content === "object"
          ? data.content[language] || data.content.en
          : null;
      const text =
        typeof stored === "string"
          ? stored
          : [row.description || "", JSON.stringify(data, null, 2)]
              .filter(Boolean)
              .join("\n\n");
      const pdf = await documentPdf(row.title, text, language);
      res.type("application/pdf").send(pdf);
    })
  );
  router.get('/resources/:kind/:id',wrap(async(req,res)=>{
    const ctx=await requireAuth(req,res);if(!ctx)return;const db=await getDb();if(!db)return jsonError(res,503,'DATABASE_UNAVAILABLE','Managed database unavailable.');
    const row=(await db.select().from(smResources).where(and(eq(smResources.id,req.params.id),eq(smResources.orgId,ctx.org.id),eq(smResources.kind,req.params.kind))).limit(1))[0];
    if(!row)return jsonError(res,404,'RESOURCE_NOT_FOUND','Resource not found.');res.json(serializeResource(row));
  }));
  router.patch(
    "/resources/:kind/:id",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const row = (
        await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.id, req.params.id),
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, req.params.kind)
            )
          )
          .limit(1)
      )[0];
      if (!row)
        return jsonError(res, 404, "RESOURCE_NOT_FOUND", "Resource not found.");
      if (["notices","documents"].includes(row.kind) && row.status === "published")
        return jsonError(
          res,
          409,
          "PUBLISHED_IMMUTABLE",
          "Published notices are immutable; create a new version instead."
        );
      if (!permission(ctx.membership.role as Role, req.params.kind, "update"))
        return jsonError(
          res,
          403,
          "FORBIDDEN",
          "Your role cannot update this resource."
        );
      const body = safeBody(req.body);
      const existing = parseJson(row.data);
      const { title, description, status, source, ...custom } = body;
      if (
        typeof status === "string" &&
        ["approved", "published", ...(["requests","incidents"].includes(row.kind)?["closed"]:[])].includes(status) &&
        status !== row.status
      )
        return jsonError(
          res,
          409,
          "ACTION_REQUIRED",
          "Approval and publication must use their dedicated actions."
        );
      await db
        .update(smResources)
        .set({
          title: typeof title === "string" ? title : row.title,
          description:
            typeof description === "string" ? description : row.description,
          status: typeof status === "string" ? status : row.status,
          source: typeof source === "string" ? source : row.source,
          data: JSON.stringify({
            ...existing,
            ...custom,
            createdBy: existing.createdBy || ctx.user.id,
          }),
        })
        .where(eq(smResources.id, row.id));
      await audit(ctx, req, "resource.update", row.kind, row.id);
      const updated = (
        await db
          .select()
          .from(smResources)
          .where(eq(smResources.id, row.id))
          .limit(1)
      )[0]!;
      res.json(serializeResource(updated));
    })
  );
  router.post(
    "/resources/:kind/:id/:action",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const row = (
        await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.id, req.params.id),
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, req.params.kind)
            )
          )
          .limit(1)
      )[0];
      if (!row)
        return jsonError(res, 404, "RESOURCE_NOT_FOUND", "Resource not found.");
      const action = req.params.action;
      if (["notices","documents"].includes(row.kind) && row.status === "published")
        return jsonError(
          res,
          409,
          "PUBLISHED_IMMUTABLE",
          "Published notices are immutable; create a new version instead."
        );
      if (!permission(ctx.membership.role as Role, row.kind, action))
        return jsonError(
          res,
          403,
          "FORBIDDEN",
          "Your role cannot perform this action."
        );
      const data = parseJson(row.data);
      const body = safeBody(req.body);
      let status = row.status;
      let extra: Record<string, unknown> = {};
      if (action === "scan") {
        const url =
          typeof body.url === "string"
            ? body.url
            : `${process.env.APP_URL || "http://localhost:3000"}${String(data.demoPath || "")}`;
        try {
          assertDemoSiteUrl(url);
          const result = await scanDemoSite(url);
          status = "complete";
          extra = {
            scannerUrl: result.url,
            pagesCrawled: 1,
            findings: result.findings,
            scannedAt: new Date().toISOString(),
          };
          const propertyId =
            row.kind === "properties" ? row.id : data.propertyId;
          if (typeof propertyId === "string") {
            const property = (
              await db
                .select()
                .from(smResources)
                .where(
                  and(
                    eq(smResources.id, propertyId),
                    eq(smResources.kind, "properties")
                  )
                )
                .limit(1)
            )[0];
            if (property)
              await db
                .update(smResources)
                .set({
                  data: JSON.stringify({
                    ...parseJson(property.data),
                    findings: result.findings,
                    lastScanAt: extra.scannedAt,
                  }),
                })
                .where(eq(smResources.id, property.id));
          }
          if (row.kind === "properties") {
            await db.insert(smResources).values({
              id: randomUUID(),
              orgId: row.orgId,
              kind: "scans",
              title: `${row.title} scan`,
              description: "Scanner findings stored for review.",
              status: "complete",
              source: "Playwright demo scanner",
              data: JSON.stringify({ propertyId: row.id, ...extra }),
            });
          }
        } catch (error) {
          return jsonError(
            res,
            422,
            "SCAN_BLOCKED",
            error instanceof Error
              ? error.message
              : "Only an internal demo site can be scanned."
          );
        }
      } else if (action === "review") {
        if (row.kind === "notices") {
          const language =
            typeof body.language === "string" ? body.language.trim() : "";
          const submitted =
            typeof body.content === "string" ? body.content.trim() : "";
          if (
            !/^[A-Za-z-]{2,16}$/.test(language) ||
            !submitted ||
            submitted.length > 20000
          )
            return jsonError(
              res,
              400,
              "VALIDATION_ERROR",
              "Submit a valid language and notice content for review."
            );
          const content = {
            ...(data.content &&
            typeof data.content === "object" &&
            !Array.isArray(data.content)
              ? data.content
              : {}),
            [language]: submitted,
          };
          const reviewedLanguages = Array.from(
            new Set([
              ...(Array.isArray(data.reviewedLanguages)
                ? data.reviewedLanguages.map(String)
                : []),
              language,
            ])
          );
          const required =
            Array.isArray(data.languages) && data.languages.length
              ? data.languages.map(String)
              : ["en"];
          const translationNeedsReview = required
            .filter((item: string) => item !== "en")
            .some((item: string) => !reviewedLanguages.includes(item));
          const checklist = Array.isArray(data.checklist)
            ? data.checklist.map((item: any) =>
                item.item === "Translations reviewed"
                  ? { ...item, complete: !translationNeedsReview }
                  : item
              )
            : [];
          status = "in_review";
          extra = {
            content,
            reviewedLanguages,
            translationNeedsReview,
            checklist,
            reviewedAt: new Date().toISOString(),
            reviewedBy: ctx.user.id,
          };
        } else {
          status = "in_review";
          extra = {
            reviewedAt: new Date().toISOString(),
            reviewedBy: ctx.user.id,
          };
        }
      } else if (action === "generate") {
        const maps = await db
          .select()
          .from(smResources)
          .where(
            and(
              eq(smResources.orgId, ctx.org.id),
              eq(smResources.kind, "data-map")
            )
          );
        const categories = [
          ...new Set(
            maps.flatMap(map => {
              const value = parseJson(map.data);
              return Array.isArray(value.categories)
                ? value.categories.map(String)
                : [];
            })
          ),
        ];
        const purposes = [
          ...new Set(
            maps.flatMap(map => {
              const value = parseJson(map.data);
              return Array.isArray(value.purposes)
                ? value.purposes.map(String)
                : [];
            })
          ),
        ];
        const subject = categories.length
          ? categories.join(", ")
          : "name and contact details";
        const purposeText = purposes.length
          ? purposes.join(", ")
          : "providing the requested service";
        const contact =
          Object.values(parseJson(ctx.org.grievanceContact))
            .filter(Boolean)
            .join(" · ") || "the designated privacy contact";
        const english = `${ctx.org.name} privacy notice\n\nCategories: ${subject}.\nPurposes: ${purposeText}.\n\nWithdrawal: withdraw optional consent at /preferences/${ctx.org.slug}.\nRights: exercise access, correction, erasure or grievance rights at /rights/${ctx.org.slug}.\nGrievance contact: ${contact}.\n\nBoard guidance: the Board or governing body should review this notice, its purposes and safeguards before publication. You may complain to the Data Protection Board of India after pursuing the grievance process at /rights/${ctx.org.slug}.\n\nSource: DPDP-2026.1. Disclaimer: Summary for guidance, not legal advice. Check the official text and your counsel.`;
        const kannada = `[ಪರಿಶೀಲನೆ ಅಗತ್ಯ — ಕನ್ನಡ ಅನುವಾದ] ${ctx.org.name} ಗೌಪ್ಯತಾ ಸೂಚನೆ\n\nವರ್ಗಗಳು: ${subject}.\nಉದ್ದೇಶಗಳು: ${purposeText}.\n\nಹಿಂಪಡೆಯುವಿಕೆ: ಆಯ್ಕೆಯ ಒಪ್ಪಿಗೆಯನ್ನು ಯಾವುದೇ ಸಮಯದಲ್ಲಿ /preferences/${ctx.org.slug} ನಲ್ಲಿ ಹಿಂಪಡೆಯಬಹುದು.\nಹಕ್ಕುಗಳು: ಪ್ರವೇಶ, ತಿದ್ದುಪಡಿ, ಅಳಿಸುವಿಕೆ ಅಥವಾ ದೂರುಗಾಗಿ /rights/${ctx.org.slug} ಗೆ ವಿನಂತಿಸಿ.\nದೂರು ಸಂಪರ್ಕ: ${contact}.\n\nಮಂಡಳಿ ಮಾರ್ಗದರ್ಶನ: ಪ್ರಕಟಿಸುವ ಮೊದಲು ಮಂಡಳಿ ಅಥವಾ ಆಡಳಿತ ಮಂಡಳಿಯು ಈ ಸೂಚನೆ, ಉದ್ದೇಶಗಳು ಮತ್ತು ರಕ್ಷಣಾ ಕ್ರಮಗಳನ್ನು ಪರಿಶೀಲಿಸಬೇಕು. ದೂರು ಪ್ರಕ್ರಿಯೆಯನ್ನು ಅನುಸರಿಸಿದ ನಂತರ /rights/${ctx.org.slug} ಮೂಲಕ ಭಾರತದ ಡೇಟಾ ಪ್ರೊಟೆಕ್ಷನ್ ಬೋರ್ಡ್‌ಗೆ ದೂರು ನೀಡಬಹುದು.\n\nಮೂಲ: DPDP-2026.1. ನಿರಾಕರಣೆ: ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಸಾರಾಂಶ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ. ಅಧಿಕೃತ ಪಠ್ಯ ಮತ್ತು ನಿಮ್ಮ ಸಲಹೆಗಾರರನ್ನು ಪರಿಶೀಲಿಸಿ.`;
        const hindi = `[समीक्षा आवश्यक — हिन्दी अनुवाद] ${ctx.org.name} की गोपनीयता सूचना\n\nश्रेणियाँ: ${subject}.\nउद्देश्य: ${purposeText}.\n\nवापसी: वैकल्पिक सहमति किसी भी समय /preferences/${ctx.org.slug} पर वापस ली जा सकती है।\nअधिकार: पहुँच, सुधार, मिटाने या शिकायत के लिए /rights/${ctx.org.slug} पर अनुरोध करें।\nशिकायत संपर्क: ${contact}.\n\nबोर्ड मार्गदर्शन: प्रकाशन से पहले बोर्ड या शासी निकाय को इस सूचना, उद्देश्यों और सुरक्षा उपायों की समीक्षा करनी चाहिए। शिकायत प्रक्रिया अपनाने के बाद /rights/${ctx.org.slug} के माध्यम से भारत के डेटा प्रोटेक्शन बोर्ड में शिकायत की जा सकती है।\n\nस्रोत: DPDP-2026.1. अस्वीकरण: मार्गदर्शन के लिए सारांश, कानूनी सलाह नहीं। आधिकारिक पाठ और अपने सलाहकार की जाँच करें।`;
        status = "in_review";
        extra = {
          content: {
            en: english,
            kn: kannada,
            hi: hindi,
          },
          languages: ["en", "kn", "hi"],
          translationNeedsReview: true,
          generatedAt: new Date().toISOString(),
          generatedBy: ctx.user.id,
          createdBy: data.createdBy || ctx.user.id,
          checklist: [
            { item: "Purposes and categories stated", complete: true },
            { item: "Withdrawal and rights path stated", complete: true },
            {
              item: "Grievance contact, Board guidance and complaint path stated",
              complete: true,
            },
            { item: "Translations reviewed", complete: false },
          ],
        };
      } else if (action === "approve") {
        const content =
          data.content && typeof data.content === "object"
            ? (data.content as Record<string, unknown>)
            : {};
        const checklist = Array.isArray(data.checklist)
          ? (data.checklist as Array<Record<string, unknown>>)
          : [];
        const english = typeof content.en === "string" ? content.en.trim() : "";
        const contactValues = Object.values(parseJson(ctx.org.grievanceContact))
          .filter(Boolean)
          .map(String);
        const meaningful =
          english.length >= 80 &&
          /(withdraw|preferences)/i.test(english) &&
          /rights?/i.test(english) &&
          /(board|governing body)/i.test(english) &&
          /(grievance|contact)/i.test(english) &&
          (contactValues.length === 0 ||
            contactValues.some(value => english.includes(value)));
        const complete =
          row.kind !== "notices" ||
          (["en", "kn", "hi"].every(
            language =>
              typeof content[language] === "string" &&
              String(content[language]).trim().length > 0
          ) &&
            checklist.length > 0 &&
            checklist.every(item => item.complete === true) &&
            meaningful &&
            data.translationNeedsReview !== true);
        if (row.kind === "notices" && row.status !== "in_review")
          return jsonError(
            res,
            409,
            "REVIEW_REQUIRED",
            "A notice must be reviewed before approval."
          );
        if (!complete)
          return jsonError(
            res,
            422,
            "INCOMPLETE_RESOURCE",
            "Complete all notice languages and checklist items before approval."
          );
        if (!data.createdBy || data.createdBy === ctx.user.id)
          return jsonError(
            res,
            409,
            "SEPARATION_OF_DUTIES",
            "The author cannot approve their own resource."
          );
        status = "approved";
        extra = {
          approvedAt: new Date().toISOString(),
          approvedBy: ctx.user.id,
        };
      } else if (action === "publish") {
        if (row.status !== "approved")
          return jsonError(
            res,
            409,
            "APPROVAL_REQUIRED",
            "Only an approved resource can be published."
          );
        status = "published";
        extra = {
          publishedAt: new Date().toISOString(),
          publishedBy: ctx.user.id,
        };
      } else if (action === "close") {
        if (row.kind === "requests") {
          const tasks = Array.isArray(data.tasks) ? data.tasks : [];
          if (!data.responseAt)
            return jsonError(
              res,
              409,
              "RESPONSE_REQUIRED",
              "Record a response before closing this request."
            );
          if (tasks.some((task: any) => !taskComplete(task)))
            return jsonError(
              res,
              409,
              "TASKS_INCOMPLETE",
              "Complete every system or processor task before closing this request."
            );
        }
        if (row.kind === "incidents") {
          const lessons =
            typeof body.lessons === "string"
              ? body.lessons.trim()
              : String(data.lessons || data.lessonsLearned || "").trim();
          const reviewed =
            body.review === true ||
            body.reviewed === true ||
            Boolean(
              data.reviewedAt || data.review === true || data.reviewed === true
            );
          if (
            !lessons ||
            !reviewed ||
            !data.principalsNotifiedAt ||
            !data.boardDetailedAt
          )
            return jsonError(
              res,
              409,
              "INCIDENT_EVIDENCE_REQUIRED",
              "Record lessons, review, principal notice and Board notice before closing."
            );
          extra = {
            lessons,
            reviewedAt: data.reviewedAt || new Date().toISOString(),
          };
        }
        status = "closed";
      } else if (action === "sign") {
        status = "signed";
        extra = { signedAt: new Date().toISOString(), signedBy: ctx.user.id };
      } else if (action === "confirm") status = "confirmed";
      else if (action === "ignore") status = "ignored";
      else if (action === "run")
        extra = { lastRunAt: new Date().toISOString() };
      else if (action === "notify") {
        if (row.kind !== "incidents")
          return jsonError(
            res,
            400,
            "ACTION_NOT_SUPPORTED",
            "Notify is supported for incidents only."
          );
        const at = new Date().toISOString();
        extra = {
          principalsNotifiedAt: at,
          boardInitialAt: at,
          lastAction: action,
          lastActionAt: at,
        };
      } else if (action === "report") {
        if (row.kind !== "incidents")
          return jsonError(
            res,
            400,
            "ACTION_NOT_SUPPORTED",
            "Report is supported for incidents only."
          );
        const at = new Date().toISOString();
        status = "reported";
        extra = {
          boardDetailedAt: at,
          boardReference: `SIM-BOARD-${randomBytes(4).toString("hex").toUpperCase()}`,
          reportContent: `Simulated Board detailed report for ${row.title}. Severity: ${String(data.severity || "unknown")}; affected principals: ${String(data.affected || "not recorded")}. This is a template for review, not a filing.`,
          lastAction: action,
          lastActionAt: at,
        };
      } else if (action === "respond") {
        if (row.kind !== "requests")
          return jsonError(
            res,
            400,
            "ACTION_NOT_SUPPORTED",
            "Respond is supported for requests only."
          );
        const response =
          typeof body.response === "string"
            ? body.response.trim()
            : typeof body.message === "string"
              ? body.message.trim()
              : "";
        if (!response || response.length > 4000)
          return jsonError(
            res,
            400,
            "VALIDATION_ERROR",
            "A response of 1–4000 characters is required."
          );
        const at = new Date().toISOString();
        status = "in_progress";
        extra = {
          encryptedResponse: encryptPrivate(response),
          responseSummary:
            "A response has been recorded for the verified principal.",
          responseAt: at,
          respondedBy: ctx.user.id,
          lastAction: action,
          lastActionAt: at,
        };
      } else if (action === "assign")
        extra = {
          assigneeId:
            typeof body.assigneeId === "string" ? body.assigneeId : ctx.user.id,
          lastAction: action,
          lastActionAt: new Date().toISOString(),
        };
      else
        return jsonError(
          res,
          400,
          "ACTION_NOT_SUPPORTED",
          "Unsupported resource action."
        );
      await db
        .update(smResources)
        .set({ status, data: JSON.stringify({ ...data, ...extra }) })
        .where(eq(smResources.id, row.id));
      await audit(ctx, req, `resource.${action}`, row.kind, row.id);
      const updated = (
        await db
          .select()
          .from(smResources)
          .where(eq(smResources.id, row.id))
          .limit(1)
      )[0]!;
      res.json(serializeResource(updated));
    })
  );

  router.get(
    "/consents/verify",
    wrap(async (req, res) => {
      const ctx = await requireAuth(req, res);
      if (!ctx) return;
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const rows = await db
        .select()
        .from(smConsentEvents)
        .where(eq(smConsentEvents.orgId, ctx.org.id))
        .orderBy(smConsentEvents.at);
      const byProperty = new Map<string, typeof rows>();
      rows.forEach(row =>
        byProperty.set(row.propertyId, [
          ...(byProperty.get(row.propertyId) || []),
          row,
        ])
      );
      const chains = [...byProperty.entries()].map(([propertyId, events]) => {
        let previous = "GENESIS";
        let brokenAt: string | null = null;
        for (const event of events) {
          const valid =
            event.prevHash === previous &&
            verifyConsentHash(
              {
                propertyId: event.propertyId,
                principalHash: event.principalHash,
                event: event.event,
                purposes: JSON.parse(event.purposes) as string[],
                noticeVersion: event.noticeVersion,
                language: event.language,
                channel: event.channel,
                at: new Date(event.at).toISOString(),
                prevHash: event.prevHash,
              },
              event.hash
            );
          if (!valid) {
            brokenAt = event.id;
            break;
          }
          previous = event.hash;
        }
        return {
          propertyId,
          valid: !brokenAt,
          events: events.length,
          headHash: previous,
          brokenAt,
        };
      });
      res.json({
        valid: chains.every(chain => chain.valid),
        chains,
        checkedAt: new Date().toISOString(),
      });
    })
  );

  router.get(
    "/law-pack",
    wrap(async (_req, res) => {
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const pack = (
        await db
          .select()
          .from(smLawPacks)
          .where(eq(smLawPacks.status, "published"))
          .orderBy(desc(smLawPacks.publishedAt))
          .limit(1)
      )[0];
      const rows = pack
        ? await db
            .select()
            .from(smObligations)
            .where(eq(smObligations.packId, pack.id))
        : [];
      res.json({
        version: pack?.version || "unavailable",
        status: pack?.status || "unavailable",
        disclaimer:
          "Summary for guidance, not legal advice. Check the official text and your counsel.",
        items: rows.map(row => ({
          id: row.id,
          code: row.code,
          title: row.title,
          summary: row.summary,
          source: row.sourceRef,
          sourceRef: row.sourceRef,
          effectiveDate: row.effectiveDate,
          weight: row.weight,
          appliesWhen: parseJson(row.appliesWhen),
          evidenceHint: row.evidenceHint,
        })),
      });
    })
  );

  router.get(
    "/public/banner/:key",
    wrap(async (req, res) => {
      const property = await findPropertyByKey(req.params.key);
      if (!property)
        return jsonError(
          res,
          404,
          "PROPERTY_NOT_FOUND",
          "Banner configuration not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const org = (
        await db
          .select()
          .from(smOrganizations)
          .where(eq(smOrganizations.id, property.row.orgId))
          .limit(1)
      )[0];
      res.json({
        property: {
          id: property.row.id,
          publicKey: property.data.publicKey,
          slug: property.data.slug,
          languages: property.data.languages || ["en"],
          bannerConfig: property.data.bannerConfig || {},
        },
        org: org ? { name: org.name, slug: org.slug } : null,
      });
    })
  );
  const demoConfig = wrap(async (req: Request, res: Response) => {
    const db = await getDb();
    if (!db)
      return jsonError(
        res,
        503,
        "DATABASE_UNAVAILABLE",
        "The managed database is unavailable."
      );
    const propertyRows = await db
      .select()
      .from(smResources)
      .where(eq(smResources.kind, "properties"));
    const found = propertyRows
      .map(row => ({ row, data: parseJson(row.data) }))
      .find(item => demoPropertyMatches(item.data, req.params.slug) && item.data.publicKey === ({store:"kirana-public",kirana:"kirana-public","kirana-mart":"kirana-public",arogya:"arogya-public","arogya-labs":"arogya-public",pragati:"pragati-public","pragati-kids":"pragati-public"} as Record<string,string>)[req.params.slug]);
    if (!found)
      return jsonError(res, 404, "PROPERTY_NOT_FOUND", "Demo site not found.");
    const org = (
      await db
        .select()
        .from(smOrganizations)
        .where(eq(smOrganizations.id, found.row.orgId))
        .limit(1)
    )[0];
    res.json({
      publicKey: found.data.publicKey,
      orgSlug: org?.slug || null,
      propertySlug: found.data.slug,
      name: org?.name || found.row.title,
      demoPath: found.data.demoPath || null,
      languages: found.data.languages || ["en"],
      noticeVersion: found.data.bannerConfig?.noticeVersion || "3",
    });
  });
  router.get("/public/demo/:slug", demoConfig);
  router.get("/public/demo-config/:slug", demoConfig);
  router.post(
    "/public/demo/:slug/submit",
    wrap(async (req, res) => {
      const parsed = demoSubmitSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Demo submission is invalid.",
          parsed.error.flatten().fieldErrors
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const properties = await db
        .select()
        .from(smResources)
        .where(eq(smResources.kind, "properties"));
      const found = properties
        .map(row => ({ row, data: parseJson(row.data) }))
        .find(item => demoPropertyMatches(item.data, req.params.slug) && item.data.publicKey === ({store:"kirana-public",kirana:"kirana-public","kirana-mart":"kirana-public",arogya:"arogya-public","arogya-labs":"arogya-public",pragati:"pragati-public","pragati-kids":"pragati-public"} as Record<string,string>)[req.params.slug]);
      if (!found)
        return jsonError(
          res,
          404,
          "PROPERTY_NOT_FOUND",
          "Demo site not found."
        );
      const serialized = JSON.stringify(parsed.data.payload);
      if (serialized.length > 20_000)
        return jsonError(
          res,
          413,
          "PAYLOAD_TOO_LARGE",
          "Demo submission is too large."
        );
      const reference = `DEMO-${randomBytes(5).toString("hex").toUpperCase()}`;
      await db.insert(smResources).values({
        id: randomUUID(),
        orgId: found.row.orgId,
        kind: "activity",
        title: `Demo ${parsed.data.kind} submitted`,
        description:
          "Demo submission accepted; submitted values are encrypted.",
        status: "submitted",
        source: "Public demo form",
        data: JSON.stringify({
          reference,
          propertySlug: found.data.slug,
          submissionKind: parsed.data.kind,
          encryptedPayload: encryptPrivate(serialized),
          fieldCount: Object.keys(parsed.data.payload).length,
          submittedAt: new Date().toISOString(),
        }),
      });
      res.status(201).json({ accepted: true, reference });
    })
  );
  async function loadPublishedNotice(
    db: any,
    org: typeof smOrganizations.$inferSelect,
    requestedPropertySlug?: string
  ) {
    const rows = await db
      .select()
      .from(smResources)
      .where(
        and(eq(smResources.orgId, org.id), eq(smResources.kind, "notices"))
      );
    const requested = requestedPropertySlug
      ? canonicalDemoSlug(requestedPropertySlug)
      : "";
    const properties = await db
      .select()
      .from(smResources)
      .where(
        and(eq(smResources.orgId, org.id), eq(smResources.kind, "properties"))
      );
    const property = requested
      ? properties
          .map((row: any) => ({ row, data: parseJson(row.data) }))
          .find((item: any) => item.data.slug === requested)
      : undefined;
    if (requestedPropertySlug && !property)
      return { error: "PROPERTY_NOT_FOUND" as const };
    const published = rows
      .filter((row: any) => row.status === "published")
      .find((row: any) => {
        const data = parseJson(row.data);
        return requested
          ? data.propertySlug === requested ||
              (property && data.propertyId === property.row.id)
          : true;
      });
    if (!published) return { error: "NOTICE_NOT_FOUND" as const };
    return {
      row: published,
      data: parseJson(published.data),
      propertySlug:
        requested || String(parseJson(published.data).propertySlug || ""),
    };
  }
  router.get(
    "/public/notice/:orgSlug",
    wrap(async (req, res) => {
      const org = await findOrgBySlug(req.params.orgSlug);
      if (!org)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "Notice not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const selected = await loadPublishedNotice(
        db,
        org,
        typeof req.query.propertySlug === "string"
          ? req.query.propertySlug
          : undefined
      );
      if (selected.error === "PROPERTY_NOT_FOUND")
        return jsonError(
          res,
          404,
          "PROPERTY_NOT_FOUND",
          "The requested property was not found."
        );
      if (selected.error)
        return jsonError(
          res,
          404,
          "NOTICE_NOT_FOUND",
          "No published notice is available for this property."
        );
      const data = selected.data;
      const propertySlug = selected.propertySlug || "kirana-mart";
      const content = {
        en: String(
          data.content?.en || "This notice explains how personal data is used."
        ),
        kn: String(
          data.content?.kn ||
            "[Kannada translation needs review] The English source is available while this translation is reviewed."
        ),
        hi: String(
          data.content?.hi ||
            "[Hindi translation needs review] The English source is available while this translation is reviewed."
        ),
      };
      res.json({
        notice: {
          title: selected.row.title,
          content,
          version: data.version || 1,
          propertySlug,
          publishedAt: data.publishedAt || iso(selected.row.updatedAt),
          pdfUrl: `/api/v1/public/notice/${encodeURIComponent(org.slug)}/pdf?propertySlug=${encodeURIComponent(propertySlug)}`,
        },
        org: { name: org.name, slug: org.slug },
      });
    })
  );
  router.get(
    "/public/notice/:orgSlug/pdf",
    wrap(async (req, res) => {
      const org = await findOrgBySlug(req.params.orgSlug);
      if (!org)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "Notice not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const selected = await loadPublishedNotice(
        db,
        org,
        typeof req.query.propertySlug === "string"
          ? req.query.propertySlug
          : undefined
      );
      if (selected.error === "PROPERTY_NOT_FOUND")
        return jsonError(
          res,
          404,
          "PROPERTY_NOT_FOUND",
          "The requested property was not found."
        );
      if (selected.error)
        return jsonError(
          res,
          404,
          "NOTICE_NOT_FOUND",
          "No published notice is available for this property."
        );
      const language =
        typeof req.query.language === "string" &&
        /^[A-Za-z-]{2,16}$/.test(req.query.language)
          ? req.query.language
          : "en";
      const text = String(
        selected.data.content?.[language] || selected.data.content?.en || ""
      );
      const pdf = await documentPdf(selected.row.title, text, language);
      res.type("application/pdf").send(pdf);
    })
  );
  router.post(
    "/public/consent",
    wrap(async (req, res) => {
      const parsed = publicConsentSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Consent event is invalid.",
          parsed.error.flatten().fieldErrors
        );
      const property = await findPropertyByKey(parsed.data.publicKey);
      if (!property)
        return jsonError(res, 404, "PROPERTY_NOT_FOUND", "Unknown public key.");
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      return withPropertyLock(property.row.id, async () => {
        const latest = (
          await db
            .select()
            .from(smConsentEvents)
            .where(eq(smConsentEvents.propertyId, property.row.id))
            .orderBy(desc(smConsentEvents.at))
            .limit(1)
        )[0];
        let at = normalizeConsentDate(new Date());
        if (latest && at.getTime() <= new Date(latest.at).getTime())
          at = new Date(new Date(latest.at).getTime() + 1000);
        const principalHash = hashPrincipal(parsed.data.identifier);
        const prevHash = latest?.hash || "GENESIS";
        const payload = {
          propertyId: property.row.id,
          principalHash,
          event: parsed.data.event,
          purposes: parsed.data.purposes,
          noticeVersion: parsed.data.noticeVersion,
          language: parsed.data.language,
          channel: parsed.data.channel,
          at: at.toISOString(),
          prevHash,
        };
        const hash = hashConsentRecord(payload);
        await db.insert(smConsentEvents).values({
          id: randomUUID(),
          orgId: property.row.orgId,
          propertyId: property.row.id,
          principalHash,
          principalMask: maskPrincipal(parsed.data.identifier),
          event: parsed.data.event,
          purposes: JSON.stringify(parsed.data.purposes),
          noticeVersion: parsed.data.noticeVersion,
          language: parsed.data.language,
          channel: parsed.data.channel,
          ipPrefix: clientIp(req),
          at,
          prevHash,
          hash,
        });
        res
          .status(201)
          .json({ accepted: true, event: parsed.data.event, hash });
      });
    })
  );
  router.post(
    "/public/rights",
    wrap(async (req, res) => {
      const parsed = publicRightsSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Check the rights request fields.",
          parsed.error.flatten().fieldErrors
        );
      const org = await findOrgBySlug(parsed.data.orgSlug);
      if (!org)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "Rights channel not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const reference = `SM-${randomBytes(5).toString("hex").toUpperCase()}`;
      const otp =
        process.env.DEMO_MODE === "true"
          ? "123456"
          : String(100000 + (randomBytes(4).readUInt32BE(0) % 900000));
      const id = randomUUID();
      const verifiedAt = null;
      const dueInternal = requestDueDate(
        new Date(),
        org.internalRequestTargetDays
      );
      const dueStatutory = statutoryDueDate(new Date());
      await db.insert(smResources).values({
        id,
        orgId: org.id,
        kind: "requests",
        title: `${parsed.data.type} rights request ${reference}`,
        description: `Public ${parsed.data.type} rights request received; details are protected.`,
        status: "pending_verification",
        source: "Public rights form",
        data: JSON.stringify({
          reference,
          type: parsed.data.type,
          summary: `A ${parsed.data.type} request was received for verified handling.`,
          encryptedDescription: encryptPrivate(parsed.data.description),
          principalHash: hashPrincipal(parsed.data.contact),
          principalMask: maskPrincipal(parsed.data.contact),
          contact: encryptPrivate(parsed.data.contact),
          otpHash: hashToken(otp),
          verifiedAt,
          dueInternal: dueInternal.toISOString(),
          dueStatutory: dueStatutory.toISOString(),
        }),
      });
      const response: Record<string, unknown> = {
        reference,
        status: "pending_verification",
      };
      if (process.env.DEMO_MODE === "true") response.demoOtp = otp;
      res.status(201).json(response);
    })
  );
  router.post(
    "/public/rights/verify",
    wrap(async (req, res) => {
      const parsed = verifyRightsSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Reference or OTP is invalid."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const rows = await db
        .select()
        .from(smResources)
        .where(eq(smResources.kind, "requests"));
      const row = rows.find(
        candidate =>
          parseJson(candidate.data).reference === parsed.data.reference
      );
      if (!row)
        return jsonError(res, 404, "REQUEST_NOT_FOUND", "Request not found.");
      const data = parseJson(row.data);
      if (data.verifiedAt)
        return res.json({
          reference: parsed.data.reference,
          status: row.status,
          verifiedAt: data.verifiedAt,
          alreadyVerified: true,
        });
      if (data.otpHash !== hashToken(parsed.data.otp))
        return jsonError(
          res,
          400,
          "INVALID_OTP",
          "The verification code is incorrect."
        );
      const verifiedAt = new Date();
      const org = (
        await db
          .select()
          .from(smOrganizations)
          .where(eq(smOrganizations.id, row.orgId))
          .limit(1)
      )[0];
      const actualResources = await db
        .select()
        .from(smResources)
        .where(eq(smResources.orgId, row.orgId));
      data.verifiedAt = verifiedAt.toISOString();
      data.dueInternal = requestDueDate(
        verifiedAt,
        org?.internalRequestTargetDays || 30
      ).toISOString();
      data.dueStatutory = statutoryDueDate(verifiedAt).toISOString();
      data.tasks = actualResources
        .filter(resource =>
          ["properties", "processors"].includes(resource.kind)
        )
        .map(resource => ({
          id: resource.id,
          system: resource.kind === "properties" ? resource.title : undefined,
          processor:
            resource.kind === "processors" ? resource.title : undefined,
          action: "Review and return the verified principal’s relevant records",
          status: "pending",
        }));
      await db
        .update(smResources)
        .set({ status: "open", data: JSON.stringify(data) })
        .where(eq(smResources.id, row.id));
      res.json({
        reference: parsed.data.reference,
        status: "open",
        verifiedAt: data.verifiedAt,
        dueInternal: data.dueInternal,
        dueStatutory: data.dueStatutory,
        taskCount: data.tasks.length,
      });
    })
  );
  router.get(
    "/public/preferences",
    wrap(async (_req, res) =>
      jsonError(
        res,
        410,
        "LEGACY_PREFERENCE_ENDPOINT",
        "This legacy endpoint is retired. Use POST /public/preferences/lookup; identifiers are never returned."
      )
    )
  );
  router.post(
    "/public/preferences/lookup",
    wrap(async (req, res) => {
      const parsed = preferenceLookupSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "orgSlug and identifier are required."
        );
      const org = await findOrgBySlug(parsed.data.orgSlug);
      if (!org)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "Preference centre not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const events = await db
        .select()
        .from(smConsentEvents)
        .where(
          and(
            eq(smConsentEvents.orgId, org.id),
            eq(
              smConsentEvents.principalHash,
              hashPrincipal(parsed.data.identifier)
            )
          )
        )
        .orderBy(desc(smConsentEvents.at))
        .limit(1);
      const event = events[0];
      res.json({
        org: { name: org.name, slug: org.slug },
        identifier: maskPrincipal(parsed.data.identifier),
        purposes: event ? parseJson(event.purposes) : ["necessary"],
        lastEvent: event?.event || null,
      });
    })
  );
  router.post(
    "/public/preferences",
    wrap(async (req, res) => {
      const parsed = preferenceSchema.safeParse(req.body);
      if (!parsed.success)
        return jsonError(
          res,
          400,
          "VALIDATION_ERROR",
          "Preference payload is invalid.",
          parsed.error.flatten().fieldErrors
        );
      const org = await findOrgBySlug(parsed.data.orgSlug);
      if (!org)
        return jsonError(
          res,
          404,
          "ORGANIZATION_NOT_FOUND",
          "Preference centre not found."
        );
      const db = await getDb();
      if (!db)
        return jsonError(
          res,
          503,
          "DATABASE_UNAVAILABLE",
          "The managed database is unavailable."
        );
      const principalHash = hashPrincipal(parsed.data.identifier);
      const principalLatest = (
        await db
          .select()
          .from(smConsentEvents)
          .where(
            and(
              eq(smConsentEvents.orgId, org.id),
              eq(smConsentEvents.principalHash, principalHash)
            )
          )
          .orderBy(desc(smConsentEvents.at))
          .limit(1)
      )[0];
      const properties = await db
        .select()
        .from(smResources)
        .where(
          and(eq(smResources.orgId, org.id), eq(smResources.kind, "properties"))
        );
      const property =
        (principalLatest &&
          properties.find(
            candidate => candidate.id === principalLatest.propertyId
          )) ||
        properties.find(
          candidate =>
            parseJson(candidate.data).slug === canonicalDemoSlug(org.slug)
        ) ||
        properties[0];
      if (!property)
        return jsonError(
          res,
          404,
          "PROPERTY_NOT_FOUND",
          "No property is configured."
        );
      return withPropertyLock(property.id, async () => {
        const previous = (
          await db
            .select()
            .from(smConsentEvents)
            .where(eq(smConsentEvents.propertyId, property.id))
            .orderBy(desc(smConsentEvents.at))
            .limit(1)
        )[0];
        let at = normalizeConsentDate(new Date());
        if (previous && at.getTime() <= new Date(previous.at).getTime())
          at = new Date(new Date(previous.at).getTime() + 1000);
        const event = parsed.data.event || "withdrawn";
        const purposes = event === "withdrawn" ? [] : parsed.data.purposes;
        const payload = {
          propertyId: property.id,
          principalHash,
          event,
          purposes,
          noticeVersion: parsed.data.noticeVersion,
          language: parsed.data.language,
          channel: "preference_centre",
          at: at.toISOString(),
          prevHash: previous?.hash || "GENESIS",
        };
        const hash = hashConsentRecord(payload);
        await db.insert(smConsentEvents).values({
          id: randomUUID(),
          orgId: org.id,
          propertyId: property.id,
          principalHash,
          principalMask: maskPrincipal(parsed.data.identifier),
          event,
          purposes: JSON.stringify(purposes),
          noticeVersion: parsed.data.noticeVersion,
          language: parsed.data.language,
          channel: "preference_centre",
          ipPrefix: clientIp(req),
          at,
          prevHash: payload.prevHash,
          hash,
        });
        res.json({
          saved: true,
          hash,
          event,
          purposes,
          propertyId: property.id,
          at: at.toISOString(),
        });
      });
    })
  );
  app.get("/sdk/v1/sammati.js", (_req, res) => {
    res
      .set("Cache-Control", "public, max-age=300")
      .type("application/javascript")
      .send(sdkSource());
  });
  app.use("/api/v1", router);
  app.use(
    (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
      logger.error(
        { err: error instanceof Error ? error.message : "unknown" },
        "Sammati API error"
      );
      if (!res.headersSent)
        jsonError(
          res,
          500,
          "INTERNAL_ERROR",
          "Something went wrong. Try again."
        );
    }
  );
}

export {
  hashConsentRecord,
  verifyConsentHash,
  requestDueDate,
  statutoryDueDate,
} from "./security";
