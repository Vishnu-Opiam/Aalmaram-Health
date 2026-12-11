import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createAdmin, prisma, resetDatabase } from "./helpers";
import { recordAgencyEnquiry, setAgencyEnquiryStatus } from "@/lib/services/agency-enquiries";
import { agencyEnquirySchema } from "@/lib/validation/schemas";

const raw = {
    agencyName: "Harbour Travel (demo)",
    contactName: "Agency Contact (demo)",
    email: "Owner@HarbourTravel.example",
    website: "harbourtravel.example",
    clientVolume: "6 to 20 a year",
    message: "Several clients have asked about health checks abroad (demo).",
    consent: "on",
};
const form = (overrides: Record<string, string> = {}) => agencyEnquirySchema.parse({ ...raw, ...overrides });

describe("agency partner requests from the website (integration)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it("stores the request apart from clients, as NEW, with when consent was given", async () => {
    const { id } = await recordAgencyEnquiry(form());
    const row = await prisma.agencyEnquiry.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({
      agencyName: "Harbour Travel (demo)",
      email: "owner@harbourtravel.example",
      website: "https://harbourtravel.example",
      status: "NEW",
    });
    expect(row.consentAt).toBeInstanceOf(Date);
    expect(await prisma.client.count()).toBe(0);
  });

  it("keeps the agency's message out of the audit log, and records status changes by name only", async () => {
    const admin = await createAdmin();
    const { id } = await recordAgencyEnquiry(form());
    await setAgencyEnquiryStatus(id, "CONTACTED", { id: admin.id, name: admin.name });
    await setAgencyEnquiryStatus(id, "CONTACTED", { id: admin.id, name: admin.name });

    const entries = await prisma.activityLog.findMany({ where: { entityId: id }, orderBy: { createdAt: "asc" } });
    expect(entries.map((e) => e.action)).toEqual(["agency_enquiry.received", "agency_enquiry.status_changed"]);
    expect(entries[1].metadata).toEqual({ from: "NEW", to: "CONTACTED" });
    expect(JSON.stringify(entries)).not.toContain("health checks abroad");
  });

  it("rejects a request without consent or with an unknown client volume", () => {
    expect(agencyEnquirySchema.safeParse(raw).success).toBe(true);
    expect(agencyEnquirySchema.safeParse({ ...raw, consent: undefined }).success).toBe(false);
    expect(agencyEnquirySchema.safeParse({ ...raw, clientVolume: "Thousands" }).success).toBe(false);
  });
});
