import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function managedSecret(): string {
  const value = process.env.MANUS_JWT_SECRET || process.env.SESSION_SECRET || process.env.ENCRYPTION_KEY;
  if (!value) throw new Error("Sammati requires MANUS_JWT_SECRET, SESSION_SECRET, or ENCRYPTION_KEY for privacy data protection.");
  return value;
}

export function hashPrincipal(value: string, salt?: string): string {
  const principalSalt = salt || (process.env.HASH_SALT ? `${process.env.HASH_SALT}:sammati:principal` : `${managedSecret()}:sammati:principal`);
  return createHash("sha256").update(`${principalSalt}:${value.trim().toLowerCase()}`).digest("hex");
}

export function maskPrincipal(value: string): string {
  const normalized = value.trim();
  if (normalized.includes("@")) {
    const [local, domain] = normalized.split("@", 2);
    return `${(local?.slice(0, 2) || "••")}•••@${domain || "hidden"}`;
  }
  const digits = normalized.replace(/\D/g, "");
  return digits.length >= 4 ? `+91 ••••• •${digits.slice(-4)}` : "••••••";
}

/** MySQL timestamp columns in the managed database are second-precision. */
export function normalizeConsentDate(value: Date): Date {
  return new Date(Math.floor(value.getTime() / 1000) * 1000);
}

export function normalizeConsentTimestamp(value: Date | string): string {
  return normalizeConsentDate(new Date(value)).toISOString();
}

export function canonicalConsentPayload(input: {
  propertyId: string;
  principalHash: string;
  event: string;
  purposes: string[];
  noticeVersion: string;
  language: string;
  channel: string;
  at: string;
  prevHash: string;
}): string {
  return JSON.stringify({
    at: normalizeConsentTimestamp(input.at),
    channel: input.channel,
    event: input.event,
    language: input.language,
    noticeVersion: input.noticeVersion,
    prevHash: input.prevHash,
    principalHash: input.principalHash,
    propertyId: input.propertyId,
    purposes: [...input.purposes].sort(),
  });
}

export function hashConsentRecord(input: Parameters<typeof canonicalConsentPayload>[0]): string {
  return hashToken(canonicalConsentPayload(input));
}

export function verifyConsentHash(input: Parameters<typeof canonicalConsentPayload>[0], expected: string): boolean {
  const actual = hashConsentRecord(input);
  const a = Buffer.from(actual, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

function encryptionKey(): Buffer {
  return createHash("sha256").update(`${managedSecret()}:sammati:encryption`).digest();
}

export function encryptPrivate(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptPrivate(value: string): string {
  const [ivText, tagText, ciphertextText] = value.split(".");
  if (!ivText || !tagText || !ciphertextText) throw new Error("Invalid encrypted value");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertextText, "base64url")), decipher.final()]).toString("utf8");
}

export function requestDueDate(verifiedAt: Date, internalTargetDays: number): Date {
  const date = new Date(verifiedAt);
  date.setUTCDate(date.getUTCDate() + Math.min(Math.max(internalTargetDays, 1), 90));
  return date;
}

export function statutoryDueDate(verifiedAt: Date): Date {
  const date = new Date(verifiedAt);
  date.setUTCDate(date.getUTCDate() + 90);
  return date;
}

export function hoursSince(start: Date, now = new Date()): number {
  return Math.max(0, (now.getTime() - start.getTime()) / 3_600_000);
}
