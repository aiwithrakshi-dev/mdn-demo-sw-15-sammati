import { describe, expect, it } from "vitest";
import { hashConsentRecord, requestDueDate, statutoryDueDate, verifyConsentHash } from "./security";

describe("Sammati consent chain hashing", () => {
  const payload = {
    propertyId: "property-1",
    principalHash: "principal-hash",
    event: "given",
    purposes: ["analytics", "necessary"],
    noticeVersion: "3",
    language: "en",
    channel: "banner",
    at: "2026-12-03T00:00:00.000Z",
    prevHash: "GENESIS",
  };

  it("verifies the canonical record and detects changed fields", () => {
    const hash = hashConsentRecord(payload);
    expect(verifyConsentHash(payload, hash)).toBe(true);
    expect(verifyConsentHash({ ...payload, purposes: ["necessary"] }, hash)).toBe(false);
    expect(verifyConsentHash({ ...payload, prevHash: "tampered" }, hash)).toBe(false);
  });

  it("canonicalizes purpose order", () => {
    expect(hashConsentRecord(payload)).toBe(hashConsentRecord({ ...payload, purposes: ["necessary", "analytics"] }));
  });
});

describe("Sammati request clocks", () => {
  it("uses the internal target but never exceeds the 90-day statutory ceiling", () => {
    const verified = new Date("2026-01-01T00:00:00.000Z");
    expect(requestDueDate(verified, 30).toISOString()).toBe("2026-01-31T00:00:00.000Z");
    expect(requestDueDate(verified, 180).toISOString()).toBe("2026-04-01T00:00:00.000Z");
    expect(statutoryDueDate(verified).toISOString()).toBe("2026-04-01T00:00:00.000Z");
  });
});
