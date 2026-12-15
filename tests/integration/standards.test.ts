import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addDays, keralaDay } from "@/domain/shared/dates";
import { createAdmin, createClientRecord, createInventory, createTrip, prisma, resetDatabase, utcDay } from "./helpers";

const mail = vi.hoisted(() => ({ invites: [] as { link: string }[] }));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async () => true,
  sendVendorBookingRequest: async () => true,
  sendItemReplacingNotice: async () => true,
  sendTripReadyNotice: async () => true,
}));
// unstable_cache and after() need a Next request; the loaders under them are what is tested.
vi.mock("next/cache", () => ({ unstable_cache: <T>(fn: T) => fn, revalidateTag: () => {} }));
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<typeof import("next/server")>()), after: () => {} }));

const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const standards = await import("@/lib/services/standards");
const complaints = await import("@/lib/services/complaints");
const blocks = await import("@/lib/services/itinerary-blocks");
const agencyTrips = await import("@/lib/services/agency-trips");
const ops = await import("@/lib/services/operations");
const after = await import("@/lib/services/after-trip");
const { loadBuilderTrip, loadLibrary, loadPlaces } = await import("@/domain/trips/queries");
const { loadPortalTrips } = await import("@/domain/trips/portal");
const { requireAgencyUser } = await import("@/lib/auth/guards");

async function signIn(agencyUserId: string) {
  session.agency = { agencyUserId, issuedAt: Math.floor(Date.now() / 1000) + 1 };
  return requireAgencyUser({ allowBeforeAgreement: true });
}
const { activeAgency, approvedTrip } = (await import("./fixtures")).agencyTripFixture({ signIn, lastInvite: () => mail.invites.at(-1)!.link });

// Relative to today: recordVetting refuses future visits and reviews over two years out.
const today = keralaDay(new Date());
const visit = (overrides: Partial<Parameters<typeof standards.recordVetting>[1]> = {}) => ({
  visitedInPersonAt: addDays(today, -30),
  visitedBy: "Inspector Secret (demo)",
  licenceChecked: true,
  licenceReference: "LIC-SECRET-42",
  insuranceSeen: true,
  notes: "Internal vetting note (demo)",
  nextReviewDue: addDays(today, 335),
  ...overrides,
});

describe("standards and vetting (integration)", () => {
  let staff: { id: string; name: string };

  beforeEach(async () => {
    await resetDatabase();
    mail.invites.length = 0;
    session.agency = null;
    const admin = await createAdmin();
    staff = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  /** A vendor with one bookable item and no vetting record. */
  async function uncheckedVendor() {
    const inv = await createInventory();
    const vendor = await prisma.vendor.create({ data: { name: "Unchecked Spa (demo)", slug: "unchecked-spa-demo", hqCity: "Kochi", listingConsentAt: new Date() } });
    const massage = await prisma.component.create({
      data: { vendorId: vendor.id, catalogueId: inv.catalogue.id, name: "Unchecked massage", price: new Prisma.Decimal("40"), currency: "GBP", durationMinutes: 60, clientFacingDescription: "A massage." },
    });
    return { ...inv, unchecked: vendor, massage };
  }

  it("refuses an unchecked provider's item for staff and travellers alike, and offers it nowhere (AC9.1)", async () => {
    const { unchecked, massage, componentA } = await uncheckedVendor();
    const client = await createClientRecord();
    const trip = await createTrip(client.id);
    const add = (scope: Parameters<typeof blocks.addBlock>[0]["scope"]) =>
      blocks.addBlock({ tripId: trip.id, scope, componentId: massage.id, branchId: null, day: "2026-03-02", time: "10:00", addedBy: scope.kind === "staff" ? "TEAM" : "CLIENT" });

    await expect(add({ kind: "staff" })).rejects.toThrow(/not checked this provider in person/);
    await expect(add({ kind: "client", clientId: client.id })).rejects.toThrow(/not checked this provider in person/);
    const offered = JSON.stringify([await loadLibrary(), await loadPlaces()]);
    expect(offered).not.toContain("Unchecked massage");
    expect(offered).toContain(componentA.name);
    // The place itself stays visible; it just has nothing to add.
    expect((await loadPlaces()).find((p) => p.name === "Unchecked Spa (demo)")?.experiences).toEqual([]);

    // A visit without a licence check, or one whose review has passed, does not count.
    await standards.recordVetting(unchecked.id, visit({ licenceChecked: false }), staff);
    await prisma.vendorVetting.create({ data: { vendorId: unchecked.id, ...visit({ visitedInPersonAt: utcDay("2024-01-01"), nextReviewDue: utcDay("2025-01-01") }), recordedById: staff.id } });
    await expect(add({ kind: "staff" })).rejects.toThrow(/not checked/);

    await standards.recordVetting(unchecked.id, visit(), staff);
    await expect(add({ kind: "staff" })).resolves.toMatchObject({ id: expect.any(String) });
    expect(JSON.stringify(await loadLibrary())).toContain("Unchecked massage");

    // The record is internal: the audit trail keeps flags, never the reference, notes or visitor.
    const logs = JSON.stringify(await prisma.activityLog.findMany({ where: { action: "vendor.vetting_recorded" } }));
    expect(logs).not.toMatch(/LIC-SECRET|Internal vetting note|Inspector Secret/);
  });

  it("keeps a lapsed provider's items on existing trips, but adds no more (AC9.1)", async () => {
    const { vendor, componentA, componentB } = await createInventory();
    const client = await createClientRecord();
    const trip = await createTrip(client.id);
    await blocks.addBlock({ tripId: trip.id, scope: { kind: "staff" }, componentId: componentA.id, branchId: null, day: "2026-03-02", time: "09:00", addedBy: "TEAM" });
    await prisma.vendorVetting.updateMany({ where: { vendorId: vendor.id }, data: { nextReviewDue: utcDay("2025-12-31"), visitedInPersonAt: utcDay("2025-01-01") } });
    await expect(
      blocks.addBlock({ tripId: trip.id, scope: { kind: "staff" }, componentId: componentB.id, branchId: null, day: "2026-03-03", time: "09:00", addedBy: "TEAM" }),
    ).rejects.toThrow(/not checked/);
    expect(await prisma.itineraryItem.count({ where: { itinerary: { tripId: trip.id } } })).toBe(1);
  });

  it("places no health days while the clinic is unchecked (AC9.1)", async () => {
    const fixture = await approvedTrip(staff);
    const a = await activeAgency("Second (demo)", "owner@second.test", staff);
    const client = await agencyTrips.createAgencyTraveller({ name: "Ola Berg (demo)", email: "ola@example.test", phone: null, country: "GB", sex: "MALE", ageBand: "60–69" }, a.user);
    const trip = await agencyTrips.createAgencyTrip(
      { clientId: client.id, name: "Second week (demo)", startDate: "2027-04-01", endDate: "2027-04-08", travellers: 1, arrivalTime: "06:00", departureTime: null, interests: [], stayNotes: null },
      a.user,
    );
    await prisma.vendorVetting.deleteMany({ where: { vendor: { name: "MediVision (demo)" } } });
    await expect(agencyTrips.placeHealthDays(trip.id, null, { kind: "agency", user: a.user })).rejects.toThrow(/not checked this provider in person/);
    expect(fixture.trip.id).toBeTruthy();
  });

  it("says 'checked in person' only once every bookable provider is checked (AC9.2)", async () => {
    expect(await standards.allBookableVendorsChecked()).toBe(false); // nothing bookable yet
    const { unchecked } = await uncheckedVendor();
    // Not bookable, so they do not count: inactive, or nothing to book.
    await prisma.vendor.create({ data: { name: "Closed (demo)", slug: "closed-demo", status: "INACTIVE" } });
    await prisma.vendor.create({ data: { name: "Empty (demo)", slug: "empty-demo" } });
    expect(await standards.vettingCoverage()).toEqual({ bookable: 2, unchecked: 1 });
    expect(await standards.buildSiteTrust()).toMatchObject({ providersChecked: false });
    await standards.recordVetting(unchecked.id, visit(), staff);
    expect(await standards.buildSiteTrust()).toMatchObject({ providersChecked: true });
  });

  it("publishes SOP summaries only when written, and never with compliance or medical claims (AC9.3)", async () => {
    await expect(standards.saveStandard("DATA_HANDLING", { title: "Data handling", summary: "We are GDPR compliant.", version: "1" }, staff)).rejects.toThrow(/compliance/);
    await expect(standards.saveStandard("SERIOUS_FINDINGS", { title: "Findings", summary: "We diagnose problems early.", version: "1" }, staff)).rejects.toThrow(/medical claim/);
    await expect(standards.setStandardPublished("COMPLAINTS", true, staff)).rejects.toThrow(/summary/);

    await standards.saveStandard("COMPLAINTS", { title: "Complaints", summary: "Every complaint has an owner.", version: "1.0" }, staff);
    await standards.saveStandard("PARTNER_ONBOARDING", { title: "Partners", summary: "We meet every partner.", version: "0.9" }, staff);
    expect(await standards.loadPublishedStandards()).toEqual([]);

    await standards.setStandardPublished("COMPLAINTS", true, staff, new Date("2026-12-10T10:00:00Z"));
    await standards.setStandardPublished("PARTNER_ONBOARDING", true, staff, new Date("2026-12-11T10:00:00Z"));
    expect((await standards.loadPublishedStandards()).map((s) => [s.key, s.publishedOn])).toEqual([
      ["PARTNER_ONBOARDING", "2026-12-11"],
      ["COMPLAINTS", "2026-12-10"],
    ]);
    // Taking one down hides it; the audit trail keeps the key and version, not the words.
    await standards.setStandardPublished("COMPLAINTS", false, staff);
    expect((await standards.buildSiteTrust()).standards.map((s) => s.key)).toEqual(["PARTNER_ONBOARDING"]);
    expect(JSON.stringify(await prisma.activityLog.findMany({ where: { action: "standard.published" } }))).not.toContain("Every complaint");
  });

  it("tracks complaints with an owner and a deadline; an agency sees only its own trips' (AC9.5)", async () => {
    const { trip } = await approvedTrip(staff);
    const harbour = await prisma.trip.findUniqueOrThrow({ where: { id: trip.id }, select: { agencyId: true } });
    const other = await activeAgency("Other (demo)", "owner@other.test", staff);
    const due = utcDay("2099-01-10");

    await expect(
      complaints.openComplaint(trip.id, { raisedBy: "AGENCY", summary: "She was unwell and nobody came.", ownerId: staff.id, responseDueOn: due }, staff),
    ).rejects.toThrow(/health details/);
    await expect(
      complaints.openComplaint(trip.id, { raisedBy: "AGENCY", summary: "Late pickup.", ownerId: staff.id, responseDueOn: utcDay("2020-01-01") }, staff),
    ).rejects.toThrow(/past/);

    const c = await complaints.openComplaint(trip.id, { raisedBy: "AGENCY", summary: "Driver was an hour late (demo).", ownerId: staff.id, responseDueOn: due }, staff);
    expect((await complaints.listOpenComplaints()).map((x) => x.id)).toEqual([c.id]);

    // Leaving OPEN needs a response; then it moves only forward.
    await expect(complaints.updateComplaint(c.id, trip.id, { status: "RESPONDED", response: null }, staff)).rejects.toThrow(/response/);
    await complaints.updateComplaint(c.id, trip.id, { status: "RESPONDED", response: "We changed the transfer company (demo)." }, staff);
    await expect(complaints.updateComplaint(c.id, trip.id, { status: "RESPONDED", response: "again" }, staff)).rejects.toThrow(/moved on/);
    expect(await complaints.listOpenComplaints()).toEqual([]);

    const seen = await complaints.agencyTripComplaints(trip.id, harbour.agencyId!);
    expect(seen).toMatchObject([{ status: "RESPONDED", summary: "Driver was an hour late (demo).", response: "We changed the transfer company (demo).", ownerName: staff.name }]);
    expect(await complaints.agencyTripComplaints(trip.id, other.agency.id)).toEqual([]);

    await complaints.updateComplaint(c.id, trip.id, { status: "CLOSED", response: null }, staff);
    const closed = await prisma.complaint.findUniqueOrThrow({ where: { id: c.id } });
    expect(closed).toMatchObject({ status: "CLOSED", response: "We changed the transfer company (demo)." });
    expect(closed.closedAt).not.toBeNull();

    // No complaint words in the audit trail.
    expect(JSON.stringify(await prisma.activityLog.findMany({ where: { action: { startsWith: "complaint." } } }))).not.toMatch(/Driver was|transfer company/);
  });

  it("keeps the serious-findings checklist to two ticks, staff only (AC9.4)", async () => {
    const { trip } = await approvedTrip(staff);
    const agencyId = (await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).agencyId!;
    await expect(complaints.saveSeriousFindings(trip.id, { referralLetterGiven: true, agencyInformed: false }, staff)).rejects.toThrow(/under way/);

    await prisma.trip.update({ where: { id: trip.id }, data: { status: "IN_PROGRESS" } });
    await complaints.saveSeriousFindings(trip.id, { referralLetterGiven: true, agencyInformed: false }, staff);
    expect(await complaints.loadSeriousFindings(trip.id)).toMatchObject({ referralLetterGiven: true, agencyInformed: false, completedAt: null });
    await complaints.saveSeriousFindings(trip.id, { referralLetterGiven: true, agencyInformed: true }, staff);
    expect((await complaints.loadSeriousFindings(trip.id))?.completedAt).not.toBeNull();

    // Nothing of it reaches the agency or the timeline.
    const agencyViews = JSON.stringify([await ops.loadAgencyTripOps(trip.id, agencyId), await after.loadAgencyTripSummary(trip.id, agencyId)]);
    expect(agencyViews).not.toMatch(/serious|referralLetter|SeriousFinding/i);
    expect(await prisma.tripEvent.count({ where: { tripId: trip.id, title: { contains: "finding", mode: "insensitive" } } })).toBe(0);

    // A direct traveller's trip has no agency to inform.
    const client = await createClientRecord();
    const direct = await createTrip(client.id);
    await prisma.trip.update({ where: { id: direct.id }, data: { status: "COMPLETED" } });
    await complaints.saveSeriousFindings(direct.id, { referralLetterGiven: true, agencyInformed: true }, staff);
    expect(await complaints.loadSeriousFindings(direct.id)).toMatchObject({ agencyInformed: false, completedAt: expect.any(Date) });
  });

  it("never shows vetting records, complaints or the checklist to the traveller (projection leaks)", async () => {
    const { vendor, componentA } = await createInventory();
    await prisma.vendorVetting.updateMany({ where: { vendorId: vendor.id }, data: { licenceReference: "LIC-SECRET-42", notes: "Internal vetting note (demo)", visitedBy: "Inspector Secret (demo)" } });
    const client = await createClientRecord();
    const trip = await createTrip(client.id);
    await blocks.addBlock({ tripId: trip.id, scope: { kind: "staff" }, componentId: componentA.id, branchId: null, day: "2026-03-02", time: "09:00", addedBy: "TEAM" });
    await prisma.trip.update({ where: { id: trip.id }, data: { status: "IN_PROGRESS" } });
    await complaints.openComplaint(trip.id, { raisedBy: "TRAVELLER", summary: "Complaint words (demo).", ownerId: staff.id, responseDueOn: utcDay("2099-01-01") }, staff);
    await complaints.saveSeriousFindings(trip.id, { referralLetterGiven: true, agencyInformed: false }, staff);

    const traveller = JSON.stringify([
      await loadBuilderTrip(trip.id, { kind: "client", clientId: client.id }),
      await loadPortalTrips(client.id),
      await loadLibrary(),
      await loadPlaces(),
    ]);
    expect(traveller).not.toMatch(/LIC-SECRET|Internal vetting note|Inspector Secret|vettings|nextReviewDue/);
    expect(traveller).not.toMatch(/Complaint words|referralLetterGiven|seriousFindings/);
  });
});
