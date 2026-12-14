import { describe, expect, it } from "vitest";
import { agencyMaySignIn, nextAgencyStatuses, staffMayMoveAgency } from "@/domain/agencies/status";
import { brandContext, contrastOnWhite, MIN_TEXT_CONTRAST } from "@/domain/agencies/brand";
import { heldByAgency, mayHoldMarketingConsent, ownershipFor, staffMaySeeContact } from "@/domain/agencies/channel";
import { hashAccessToken, looksLikeAccessToken, newAccessToken } from "@/lib/auth/access-token";

describe("agency status", () => {
  it("lets staff pause, resume and end, but never activate by hand", () => {
    expect(staffMayMoveAgency("ACTIVE", "PAUSED")).toBe(true);
    expect(staffMayMoveAgency("PAUSED", "ACTIVE")).toBe(true);
    expect(staffMayMoveAgency("ONBOARDING", "ACTIVE")).toBe(false);
    expect(staffMayMoveAgency("ENDED", "ACTIVE")).toBe(false);
    expect(nextAgencyStatuses("ENDED")).toEqual([]);
  });

  it("allows sign-in only while onboarding or active", () => {
    expect(agencyMaySignIn("ONBOARDING")).toBe(true);
    expect(agencyMaySignIn("ACTIVE")).toBe(true);
    expect(agencyMaySignIn("PAUSED")).toBe(false);
    expect(agencyMaySignIn("ENDED")).toBe(false);
    expect(agencyMaySignIn("PROSPECT")).toBe(false);
  });
});

describe("brand context", () => {
  const agency = { id: "a1", clientFacingName: "Harbour Travel", brandingMode: "CO_BRANDED" as const, brandColour: "#1F4E5A", logoKey: null };

  it("shows Aal Care for direct trips", () => {
    const b = brandContext(null);
    expect(b).toMatchObject({ kind: "DIRECT", displayName: "Aal Care", endorsement: null, agencyId: null });
  });

  it("endorses co-branded agencies and hides us for own-brand ones", () => {
    expect(brandContext(agency)).toMatchObject({ kind: "CO_BRANDED", displayName: "Harbour Travel", endorsement: "with Aal Care", accent: "#1F4E5A" });
    expect(brandContext({ ...agency, brandingMode: "OWN_BRAND" })).toMatchObject({ kind: "OWN_BRAND", endorsement: null });
  });

  it("drops an accent too light to read on white, and links a logo only when one is stored", () => {
    expect(brandContext({ ...agency, brandColour: "#FFE066" }).accent).toBeNull();
    expect(brandContext(agency).logoUrl).toBeNull();
    expect(brandContext({ ...agency, logoKey: "agency-logos/a1/x.png" }).logoUrl).toBe("/agency-logo/a1");
  });

  it("measures contrast against white", () => {
    expect(contrastOnWhite("#000000")).toBeCloseTo(21, 0);
    expect(contrastOnWhite("#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastOnWhite("#767676")).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    expect(contrastOnWhite("not a colour")).toBe(1);
  });
});

describe("channel protection", () => {
  const today = new Date("2027-03-10T12:00:00Z");
  const trip = (start: string, end: string, status = "PLANNING") => ({ startDate: new Date(start), endDate: new Date(end), status });

  it("stores ownership consistently with the database check", () => {
    expect(ownershipFor(null)).toEqual({ ownerChannel: "DIRECT", agencyId: null });
    expect(ownershipFor("a1")).toEqual({ ownerChannel: "AGENCY", agencyId: "a1" });
    expect(mayHoldMarketingConsent({ ownerChannel: "AGENCY" })).toBe(false);
    expect(mayHoldMarketingConsent({ ownerChannel: "DIRECT" })).toBe(true);
  });

  it("shows an agency traveller's contact details only while a trip is upcoming or under way", () => {
    expect(staffMaySeeContact({ ownerChannel: "DIRECT", trips: [] }, today)).toBe(true);
    expect(staffMaySeeContact({ ownerChannel: "AGENCY", trips: [] }, today)).toBe(false);
    expect(staffMaySeeContact({ ownerChannel: "AGENCY", trips: [trip("2027-01-01", "2027-01-07", "COMPLETED")] }, today)).toBe(false);
    expect(staffMaySeeContact({ ownerChannel: "AGENCY", trips: [trip("2027-03-05", "2027-03-10")] }, today)).toBe(true);
    expect(staffMaySeeContact({ ownerChannel: "AGENCY", trips: [trip("2027-04-01", "2027-04-07")] }, today)).toBe(true);
    expect(staffMaySeeContact({ ownerChannel: "AGENCY", trips: [trip("2027-04-01", "2027-04-07", "CANCELLED")] }, today)).toBe(false);
    expect(heldByAgency("Harbour Travel")).toBe("Held by Harbour Travel");
  });
});

describe("access tokens", () => {
  it("are random, URL-safe and stored only as a hash", () => {
    const a = newAccessToken(1);
    const b = newAccessToken(1);
    expect(a.token).not.toBe(b.token);
    expect(looksLikeAccessToken(a.token)).toBe(true);
    expect(a.hash).toBe(hashAccessToken(a.token));
    expect(a.hash).not.toContain(a.token);
    expect(a.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(looksLikeAccessToken("../../etc/passwd")).toBe(false);
  });
});

describe("private storage (local driver)", async () => {
  const { deleteObject, getObject, newStorageKey, putObject, sniffImage, storageDriver } = await import("@/lib/storage");
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

  it("accepts images by their bytes, never by name or claimed type", () => {
    expect(sniffImage(png)).toEqual({ ext: "png", contentType: "image/png" });
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffImage(Buffer.from("<svg onload=alert(1)>"))).toBeNull();
  });

  it("makes its own keys and refuses ones that escape the store", async () => {
    expect(newStorageKey("agency-logos/abc", "png")).toMatch(/^agency-logos\/abc\/[0-9a-f]{32}\.png$/);
    expect(() => newStorageKey("../etc", "png")).toThrow();
    expect(() => newStorageKey("ok", "p/ng")).toThrow();
    await expect(putObject("../escape.png", png, "image/png")).rejects.toThrow(/escapes/);
  });

  it("round-trips a file locally outside production", async () => {
    expect(storageDriver()).toBe("local");
    const key = newStorageKey("test-unit", "png");
    await putObject(key, png, "image/png");
    const back = await getObject(key);
    expect(back?.contentType).toBe("image/png");
    expect(Buffer.isBuffer(back?.body) && back.body.equals(png)).toBe(true);
    await deleteObject(key);
    expect(await getObject(key)).toBeNull();
  });
});
