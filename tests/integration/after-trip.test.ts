import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, createClientRecord, createTrip, prisma, resetDatabase, utcDay } from "./helpers";

const mail = vi.hoisted(() => ({
  invites: [] as { link: string }[],
  nextTrip: [] as { to: string; travellerName: string }[],
}));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async () => true,
  sendVendorBookingRequest: async () => true,
  sendItemReplacingNotice: async () => true,
  sendTripReadyNotice: async () => true,
  sendNextTripRequest: async (i: { to: string; travellerName: string }) => (mail.nextTrip.push(i), true),
}));
// unstable_cache needs a Next request; the cached loader is a thin wrapper over loadApprovedTestimonials.
vi.mock("next/cache", () => ({ unstable_cache: <T>(fn: T) => fn, revalidateTag: () => {} }));

const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const ops = await import("@/lib/services/operations");
const billing = await import("@/lib/services/billing");
const after = await import("@/lib/services/after-trip");
const feedback = await import("@/lib/services/feedback");
const report = await import("@/lib/services/business-report");
const { requireAgencyUser } = await import("@/lib/auth/guards");

async function signIn(agencyUserId: string) {
  session.agency = { agencyUserId, issuedAt: Math.floor(Date.now() / 1000) + 1 };
  return requireAgencyUser({ allowBeforeAgreement: true });
}
const { activeAgency, approvedTrip } = (await import("./fixtures")).agencyTripFixture({ signIn, lastInvite: () => mail.invites.at(-1)!.link });

const at = (iso: string) => new Date(iso);
const status = async (id: string) => (await prisma.trip.findUniqueOrThrow({ where: { id } })).status;
const png = () => new File([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])], "beach.png");

describe("during and after the trip (integration)", () => {
  let staff: { id: string; name: string };

  beforeEach(async () => {
    await resetDatabase();
    for (const list of Object.values(mail)) list.length = 0;
    session.agency = null;
    const admin = await createAdmin();
    staff = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  /** The fixture's agency trip (1 to 8 March 2027), every booking confirmed: READY. */
  async function readyTrip() {
    const fixture = await approvedTrip(staff);
    await ops.assignCaseManager(fixture.trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await billing.setDepositWaived(fixture.trip.id, true, staff);
    await ops.startBooking(fixture.trip.id, staff);
    const bookings = await prisma.booking.findMany({ where: { itineraryItem: { itinerary: { tripId: fixture.trip.id } } } });
    for (const b of bookings) await ops.recordBookingOutcome(b.id, { outcome: "CONFIRMED" }, staff);
    expect(await status(fixture.trip.id)).toBe("READY");
    const { client } = await prisma.trip.findUniqueOrThrow({ where: { id: fixture.trip.id }, select: { client: true } });
    return { ...fixture, client };
  }

  it("moves trips by date: under way on day one, complete after the last day, once", async () => {
    const { trip } = await readyTrip();
    expect(await after.advanceTripsByDate(at("2027-02-28T12:00:00Z"))).toEqual({ started: 0, completed: 0 });
    // 1 March in Kerala starts at 18:30 UTC on 28 February.
    expect(await after.advanceTripsByDate(at("2027-02-28T19:00:00Z"))).toEqual({ started: 1, completed: 0 });
    expect(await status(trip.id)).toBe("IN_PROGRESS");
    expect(await after.advanceTripsByDate(at("2027-03-08T12:00:00Z"))).toEqual({ started: 0, completed: 0 });
    expect(await after.advanceTripsByDate(at("2027-03-09T12:00:00Z"))).toEqual({ started: 0, completed: 1 });
    expect(await status(trip.id)).toBe("COMPLETED");
    expect(await after.advanceTripsByDate(at("2027-03-10T12:00:00Z"))).toEqual({ started: 0, completed: 0 });
    const events = await prisma.tripEvent.findMany({ where: { tripId: trip.id, type: { in: ["TRIP_STARTED", "TRIP_COMPLETED"] } } });
    expect(events.map((e) => e.title).sort()).toEqual(["The trip is complete", "The trip is under way"]);
  });

  it("catches up a ready trip whose dates have passed, in two steps", async () => {
    const { trip } = await readyTrip();
    expect(await after.advanceTripsByDate(at("2027-04-01T12:00:00Z"))).toEqual({ started: 1, completed: 1 });
    expect(await status(trip.id)).toBe("COMPLETED");
  });

  it("logs logistics incidents; health matters are a bare referral; the agency sees one fixed line", async () => {
    const { a, trip } = await readyTrip();
    const day3 = utcDay("2027-03-03");

    await expect(after.logIncident(trip.id, { kind: "LATE_TRANSFER", occurredOn: utcDay("2027-04-01"), note: null }, staff)).rejects.toThrow(/within the trip/);
    await expect(after.logIncident(trip.id, { kind: "OTHER_LOGISTICS", occurredOn: day3, note: "Felt unwell, fever" }, staff)).rejects.toThrow(/logistics/);
    await expect(after.logIncident(trip.id, { kind: "REFERRED_TO_MEDIVISION", occurredOn: day3, note: "chest" }, staff)).rejects.toThrow(/no note/);
    // And the database refuses it even if a code path forgot.
    await expect(
      prisma.incident.create({ data: { tripId: trip.id, kind: "REFERRED_TO_MEDIVISION", occurredOn: day3, note: "anything", loggedById: staff.id } }),
    ).rejects.toThrow();

    const late = await after.logIncident(trip.id, { kind: "LATE_TRANSFER", occurredOn: day3, note: "INTERNAL-NOTE driver stuck at the ferry" }, staff);
    const referral = await after.logIncident(trip.id, { kind: "REFERRED_TO_MEDIVISION", occurredOn: day3, note: null }, staff);
    await expect(after.resolveIncident(referral.id, trip.id, "RESOLVED", staff)).rejects.toThrow(/handed to MediVision/);
    await after.resolveIncident(referral.id, trip.id, "REFERRED", staff);
    await after.resolveIncident(late.id, trip.id, "REPLACED", staff);
    await expect(after.resolveIncident(late.id, trip.id, "RESOLVED", staff)).rejects.toThrow(/already closed/);

    const view = (await ops.loadAgencyTripOps(trip.id, a.agency.id))!;
    const titles = view.timeline.map((e) => e.title);
    expect(titles).toContain("Late transfer on day 3: replaced with an alternative");
    expect(titles).toContain("Referred to MediVision on day 3");
    expect(JSON.stringify(view)).not.toMatch(/INTERNAL-NOTE|ferry/);

    // The only free text on an incident is the staff note.
    expect(Object.keys(Prisma.IncidentScalarFieldEnum)).toEqual([
      "id", "tripId", "kind", "occurredOn", "note", "resolution", "resolvedAt", "loggedById", "resolvedById", "createdAt",
    ]);
  });

  it("gives the agency a summary once complete: delivered, incidents, score; never notes or words", async () => {
    const { a, trip, client } = await readyTrip();
    await after.logIncident(trip.id, { kind: "ROOM_CHANGE", occurredOn: utcDay("2027-03-02"), note: "INTERNAL-NOTE noisy room" }, staff);
    expect(await after.loadAgencyTripSummary(trip.id, a.agency.id)).toBeNull(); // not finished yet

    await after.advanceTripsByDate(at("2027-04-01T12:00:00Z"));
    await feedback.saveFeedback(client, trip.id, { score: 4, comment: "SECRET-WORDS lovely week", gpResponse: "GP-ANSWER", consents: { quote: true, photos: true, gp: true } });

    const summary = (await after.loadAgencyTripSummary(trip.id, a.agency.id))!;
    expect(summary.feedbackScore).toBe(4);
    expect(summary.bookings).toEqual({ booked: 5, cancelled: 0, byAgency: 1 });
    expect(summary.incidents).toEqual(["Room change on day 2: being handled"]);
    expect(summary.days.flatMap((d) => d.items)).toContain("Fort Kochi heritage walk");
    expect(summary.milestones.map((m) => m.title)).toEqual(expect.arrayContaining(["The trip is under way", "The trip is complete"]));
    expect(JSON.stringify(summary)).not.toMatch(/INTERNAL-NOTE|SECRET-WORDS|GP-ANSWER|noisy/);

    const other = await activeAgency("Lantern (demo)", "b@lantern.test", staff);
    expect(await after.loadAgencyTripSummary(trip.id, other.agency.id)).toBeNull();
  });

  it("never asks an agency's traveller for publicity consent", async () => {
    const { trip, client } = await readyTrip();
    await expect(feedback.saveFeedback(client, trip.id, { score: 5, comment: "x", gpResponse: null, consents: { quote: true, photos: true, gp: false } })).rejects.toThrow(/last day/);
    await after.advanceTripsByDate(at("2027-04-01T12:00:00Z"));
    await feedback.saveFeedback(client, trip.id, { score: 5, comment: "Wonderful", gpResponse: null, consents: { quote: true, photos: true, gp: false } });
    const row = await prisma.tripFeedback.findUniqueOrThrow({ where: { tripId: trip.id } });
    expect([row.quoteConsentAt, row.photoConsentAt, row.consentVersion]).toEqual([null, null, null]);
    expect((await feedback.loadTravellerFeedback(client.id, trip.id)).consentsOffered).toBe(false);
  });

  describe("a direct traveller's feedback and testimonials", () => {
    async function completedDirectTrip() {
      const client = await createClientRecord({ name: "Elena Fischer (demo)" });
      const trip = await createTrip(client.id, { startDate: utcDay("2026-03-01"), endDate: utcDay("2026-03-08") });
      await prisma.trip.update({ where: { id: trip.id }, data: { status: "COMPLETED" } });
      return { client, trip };
    }

    it("versions consent, publishes only approved quotes and drops them when consent goes", async () => {
      const { client, trip } = await completedDirectTrip();
      const quote = { score: 5, comment: "The week was calm and well run.", gpResponse: "My GP read the reports.", consents: { quote: true, photos: false, gp: true } };
      await feedback.saveFeedback(client, trip.id, quote);
      const fb = await prisma.tripFeedback.findUniqueOrThrow({ where: { tripId: trip.id } });
      expect(fb.consentVersion).toBe("2026-12-holding");
      expect(fb.quoteConsentAt).not.toBeNull();
      expect(await feedback.loadApprovedTestimonials()).toEqual([]); // never shown before approval

      await expect(feedback.approveTestimonial(fb.id, " ", staff)).rejects.toThrow(/credit/);
      await feedback.approveTestimonial(fb.id, "Elena, Munich", staff);
      expect(await feedback.loadApprovedTestimonials()).toEqual([{ id: fb.id, quote: quote.comment, attribution: "Elena, Munich", photoIds: [] }]);
      // The GP answer is never part of the public projection.
      expect(JSON.stringify(await feedback.loadApprovedTestimonials())).not.toMatch(/GP/);

      // Saving again with consent kept keeps the approval and the original consent time.
      await feedback.saveFeedback(client, trip.id, { ...quote, score: 4 });
      const again = await prisma.tripFeedback.findUniqueOrThrow({ where: { tripId: trip.id } });
      expect(again.approvedAt).not.toBeNull();
      expect(again.quoteConsentAt).toEqual(fb.quoteConsentAt);

      // New words need a new approval.
      await feedback.saveFeedback(client, trip.id, { ...quote, comment: "Changed my words." });
      expect(await feedback.loadApprovedTestimonials()).toEqual([]);
      await feedback.approveTestimonial(fb.id, "Elena, Munich", staff);

      // Withdrawing consent takes it off the site at once.
      await feedback.saveFeedback(client, trip.id, { ...quote, comment: "Changed my words.", consents: { quote: false, photos: false, gp: true } });
      expect(await feedback.loadApprovedTestimonials()).toEqual([]);
      await expect(feedback.approveTestimonial(fb.id, "Elena, Munich", staff)).rejects.toThrow(/not agreed/);

      // Audited with flags and the version, never the words.
      const logs = await prisma.activityLog.findMany({ where: { entityType: "TripFeedback" } });
      expect(logs.length).toBeGreaterThanOrEqual(5);
      expect(JSON.stringify(logs)).not.toMatch(/calm|Changed my words|GP read/);
      expect(logs.some((l) => (l.metadata as { withdrawn?: boolean }).withdrawn === true)).toBe(true);
    });

    it("refuses a health claim as a quote", async () => {
      const { client, trip } = await completedDirectTrip();
      await feedback.saveFeedback(client, trip.id, { score: 5, comment: "This cured my back.", gpResponse: null, consents: { quote: true, photos: false, gp: false } });
      const fb = await prisma.tripFeedback.findUniqueOrThrow({ where: { tripId: trip.id } });
      await expect(feedback.approveTestimonial(fb.id, "Elena, Munich", staff)).rejects.toThrow(/health claim/);
    });

    it("takes photos only with consent, up to three, images only, public only once approved", async () => {
      const { client, trip } = await completedDirectTrip();
      await feedback.saveFeedback(client, trip.id, { score: 5, comment: "Lovely.", gpResponse: null, consents: { quote: true, photos: false, gp: false } });
      await expect(feedback.addFeedbackPhoto(client, trip.id, png())).rejects.toThrow(/photo consent/);

      await feedback.saveFeedback(client, trip.id, { score: 5, comment: "Lovely.", gpResponse: null, consents: { quote: true, photos: true, gp: false } });
      await expect(feedback.addFeedbackPhoto(client, trip.id, new File([Buffer.from("%PDF-1.4 x")], "x.pdf"))).rejects.toThrow(/photo/);
      const photo = await feedback.addFeedbackPhoto(client, trip.id, png());
      await feedback.addFeedbackPhoto(client, trip.id, png());
      await feedback.addFeedbackPhoto(client, trip.id, png());
      await expect(feedback.addFeedbackPhoto(client, trip.id, png())).rejects.toThrow(/up to 3/);

      expect(await feedback.openTestimonialPhoto(photo.id)).toBeNull(); // not approved yet
      const fb = await prisma.tripFeedback.findUniqueOrThrow({ where: { tripId: trip.id } });
      await feedback.approveTestimonial(fb.id, "Elena, Munich", staff);
      expect(await feedback.openTestimonialPhoto(photo.id)).not.toBeNull();
      expect((await feedback.loadApprovedTestimonials())[0].photoIds).toHaveLength(3);

      // Another traveller cannot touch these photos.
      const stranger = await createClientRecord({ name: "Someone Else (demo)" });
      await expect(feedback.removeFeedbackPhoto(stranger, trip.id, photo.id)).rejects.toMatchObject({ code: "NOT_FOUND" });

      // Withdrawing photo consent removes the photos.
      await feedback.saveFeedback(client, trip.id, { score: 5, comment: "Lovely.", gpResponse: null, consents: { quote: true, photos: false, gp: false } });
      expect(await prisma.storedFile.count({ where: { ownerType: "TripFeedback" } })).toBe(0);
      expect(await feedback.openTestimonialPhoto(photo.id)).toBeNull();
    });

    it("plan another trip: a single staff task, no email", async () => {
      const { client, trip } = await completedDirectTrip();
      expect(await after.requestNextTrip(client, trip.id)).toEqual({ routedTo: "team" });
      await after.requestNextTrip(client, trip.id);
      expect(await prisma.task.count({ where: { kind: "PLAN_NEXT_TRIP", doneAt: null } })).toBe(1);
      expect(mail.nextTrip).toEqual([]);
    });
  });

  it("plan another trip for an agency's traveller goes to the agency, never to our team", async () => {
    const { trip, client } = await readyTrip();
    expect(await after.requestNextTrip(client, trip.id)).toEqual({ routedTo: "agency" });
    expect(mail.nextTrip).toEqual([expect.objectContaining({ to: "owner@harbour.test", travellerName: client.name })]);
    expect(await prisma.task.count({ where: { kind: "PLAN_NEXT_TRIP" } })).toBe(0);
  });

  it("reports trips by channel, conversion, fee revenue and bookings on time", async () => {
    const { trip } = await readyTrip();
    const direct = await createClientRecord();
    await createTrip(direct.id);
    const r = await report.loadBusinessReport();
    expect(r.totals.trips).toBe(2);
    const agencyRow = r.byChannel.find((c) => c.channel === "Harbour (demo)")!;
    expect(agencyRow).toMatchObject({ trips: 1, live: 1, proposed: 1, approved: 1, conversion: 100 });
    expect(r.byChannel[0]).toMatchObject({ channel: "Direct", trips: 1, planning: 1, proposed: 0, conversion: null });
    expect(r.bookings.confirmed).toBe(5);
    expect(r.healthDays.placed).toBe(1);
    expect(trip.id).toBeTruthy();
  });
});
