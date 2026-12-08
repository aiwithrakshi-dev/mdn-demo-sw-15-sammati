import {
  boolean,
  index,
  int,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

const id = (name: string) => varchar(name, { length: 36 });
const time = (name: string) => timestamp(name, { mode: "date" });

export const smUsers = mysqlTable(
  "sm_users",
  {
    id: id("id").primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    platformRole: varchar("platform_role", { length: 32 }).notNull().default("user"),
    locale: varchar("locale", { length: 16 }).notNull().default("en"),
    failedLogins: int("failed_logins").notNull().default(0),
    lockedUntil: time("locked_until"),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ emailUnique: uniqueIndex("sm_users_email_unique").on(table.email) }),
);

export const smOrganizations = mysqlTable(
  "sm_organizations",
  {
    id: id("id").primaryKey(),
    name: varchar("name", { length: 180 }).notNull(),
    legalName: varchar("legal_name", { length: 240 }).notNull(),
    slug: varchar("slug", { length: 120 }).notNull(),
    sector: varchar("sector", { length: 120 }).notNull(),
    sizeBand: varchar("size_band", { length: 32 }).notNull().default("small"),
    childrenService: boolean("children_service").notNull().default(false),
    thirdScheduleClass: varchar("third_schedule_class", { length: 32 }),
    significantDataFiduciary: boolean("significant_data_fiduciary").notNull().default(false),
    grievanceContact: text("grievance_contact"),
    internalRequestTargetDays: int("internal_request_target_days").notNull().default(30),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ slugUnique: uniqueIndex("sm_org_slug_unique").on(table.slug) }),
);

export const smMemberships = mysqlTable(
  "sm_memberships",
  {
    id: id("id").primaryKey(),
    userId: id("user_id").notNull(),
    orgId: id("org_id").notNull(),
    role: varchar("role", { length: 32 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("active"),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ userOrg: uniqueIndex("sm_membership_user_org_unique").on(table.userId, table.orgId), orgIdx: index("sm_membership_org_idx").on(table.orgId) }),
);

export const smSessions = mysqlTable(
  "sm_sessions",
  {
    id: id("id").primaryKey(),
    userId: id("user_id").notNull(),
    orgId: id("org_id").notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: time("expires_at").notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ tokenUnique: uniqueIndex("sm_session_token_unique").on(table.tokenHash), userIdx: index("sm_session_user_idx").on(table.userId) }),
);

export const smPasswordResets = mysqlTable(
  "sm_password_resets",
  {
    id: id("id").primaryKey(),
    userId: id("user_id").notNull(),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    expiresAt: time("expires_at").notNull(),
    usedAt: time("used_at"),
    createdAt: time("created_at").defaultNow().notNull(),
  },
  table => ({ tokenUnique: uniqueIndex("sm_password_reset_token_unique").on(table.tokenHash) }),
);

export const smResources = mysqlTable(
  "sm_resources",
  {
    id: id("id").primaryKey(),
    orgId: id("org_id").notNull(),
    kind: varchar("kind", { length: 48 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description"),
    status: varchar("status", { length: 48 }).notNull().default("draft"),
    source: varchar("source", { length: 160 }),
    data: text("data").notNull(),
    createdAt: time("created_at").defaultNow().notNull(),
    updatedAt: time("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ orgKindIdx: index("sm_resources_org_kind_idx").on(table.orgId, table.kind), orgIdx: index("sm_resources_org_idx").on(table.orgId) }),
);

export const smConsentEvents = mysqlTable(
  "sm_consent_events",
  {
    id: id("id").primaryKey(),
    orgId: id("org_id").notNull(),
    propertyId: id("property_id").notNull(),
    principalHash: varchar("principal_hash", { length: 64 }).notNull(),
    principalMask: varchar("principal_mask", { length: 160 }).notNull(),
    event: varchar("event", { length: 16 }).notNull(),
    purposes: text("purposes").notNull(),
    noticeVersion: varchar("notice_version", { length: 32 }).notNull(),
    language: varchar("language", { length: 16 }).notNull(),
    channel: varchar("channel", { length: 32 }).notNull(),
    ipPrefix: varchar("ip_prefix", { length: 64 }),
    at: time("at").defaultNow().notNull(),
    prevHash: varchar("prev_hash", { length: 64 }).notNull(),
    hash: varchar("hash", { length: 64 }).notNull(),
  },
  table => ({ propertyAtIdx: index("sm_consent_property_at_idx").on(table.propertyId, table.at), hashUnique: uniqueIndex("sm_consent_hash_unique").on(table.hash) }),
);

export const smLawPacks = mysqlTable(
  "sm_law_packs",
  {
    id: id("id").primaryKey(),
    version: varchar("version", { length: 32 }).notNull(),
    status: varchar("status", { length: 16 }).notNull().default("published"),
    publishedAt: time("published_at"),
    notes: text("notes"),
    createdAt: time("created_at").defaultNow().notNull(),
  },
  table => ({ versionUnique: uniqueIndex("sm_law_pack_version_unique").on(table.version) }),
);

export const smObligations = mysqlTable(
  "sm_obligations",
  {
    id: id("id").primaryKey(),
    packId: id("pack_id").notNull(),
    code: varchar("code", { length: 64 }).notNull(),
    title: varchar("title", { length: 240 }).notNull(),
    summary: text("summary").notNull(),
    sourceRef: varchar("source_ref", { length: 80 }).notNull(),
    effectiveDate: varchar("effective_date", { length: 32 }).notNull(),
    appliesWhen: text("applies_when").notNull(),
    weight: int("weight").notNull().default(1),
    evidenceHint: text("evidence_hint"),
  },
  table => ({ packCodeUnique: uniqueIndex("sm_obligation_pack_code_unique").on(table.packId, table.code) }),
);

export const smAuditLog = mysqlTable(
  "sm_audit_log",
  {
    id: id("id").primaryKey(),
    orgId: id("org_id"),
    userId: id("user_id"),
    action: varchar("action", { length: 120 }).notNull(),
    resourceKind: varchar("resource_kind", { length: 48 }),
    resourceId: varchar("resource_id", { length: 36 }),
    metadata: text("metadata").notNull(),
    ip: varchar("ip", { length: 64 }),
    createdAt: time("created_at").defaultNow().notNull(),
  },
  table => ({ orgAtIdx: index("sm_audit_org_at_idx").on(table.orgId, table.createdAt) }),
);

export type SammatiUser = typeof smUsers.$inferSelect;
export type SammatiOrganization = typeof smOrganizations.$inferSelect;
export type SammatiMembership = typeof smMemberships.$inferSelect;
export type SammatiResource = typeof smResources.$inferSelect;
export type SammatiConsentEvent = typeof smConsentEvents.$inferSelect;
