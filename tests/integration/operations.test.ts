import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, prisma, resetDatabase } from "./helpers";
import { seedPackage } from "../../prisma/seed-package";

const mail = vi.hoisted(() => ({
  invites: [] as { link: string }[],
  vendor: [] as { to: string; subject: string; body: string }[],
  replacing: [] as { to: string }[],
  ready: [] as { to: string }[],
}));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async () => true,
  sendVendorBookingRequest: async (i: { to: string; subject: string; body: string }) => (mail.vendor.push(i), true),
  sendItemReplacingNotice: async (i: { to: string }) => void mail.replacing.push(i),
  sendTripReadyNotice: async (i: { to: string }) => void mail.ready.push(i),
}));

const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const agencies = await import("@/lib/services/agencies");
const trips = await import("@/lib/services/agency-trips");
const blocks = await import("@/lib/services/itinerary-blocks");
const ops = await import("@/lib/services/operations");
const files = await import("@/lib/services/files");
const { requireAgencyUser } = await import("@/lib/auth/guards");

const tokenOf = (link: string) => link.split("/").pop()!;

async function signIn(agencyUserId: string) {
  session.agency = { agencyUserId, issuedAt: Math.floor(Date.now() / 1000) + 1 };
  return requireAgencyUser({ allowBeforeAgreement: true });
}

async function activeAgency(name: string, email: string, staff: { id: string; name: string }) {
  const agency = await agencies.createAgency(
    { name, tradingName: null, clientFacingName: `${name} Holidays`, abtaNumber: null, website: null, country: "GB", replyToEmail: null, notes: null },
    staff,
  );
  await agencies.inviteAgencyUser({ agencyId: agency.id, name: `${name} owner`, email, role: "OWNER" }, { kind: "staff", user: staff });
  const owner = await agencies.acceptInvite(tokenOf(mail.invites.at(-1)!.link), "a-long-password-1");
  await agencies.acceptAgreement(await signIn(owner.id));
  return { agency, user: await signIn(owner.id) };
}

/** An agency trip, approved and waiting for payment: 4 health-day items, one walk, one own supplier line. */
async function approvedTrip(staff: { id: string; name: string }) {
  await prisma.vendor.create({
    data: {
      name: "MediVision (demo)",
      slug: "medivision-demo",
      hqCity: "Kochi",
      bookingEmail: "bookings@medivision.test",
      cancellationTerms: "Free to cancel up to 48 hours before.",
      branches: { create: { name: "Centre (demo)", city: "Kochi" } },
    },
  });
  await seedPackage(prisma);
  const culture = await prisma.module.create({ data: { name: "Heritage & Culture", sortOrder: 1 } });
  const catalogue = await prisma.catalogue.create({ data: { moduleId: culture.id, name: "Walking Tours" } });
  const guide = await prisma.vendor.create({ data: { name: "Fort Walks (demo)", slug: "fort-walks-demo", hqCity: "Kochi", listingConsentAt: new Date() } });
  const walk = await prisma.component.create({
    data: {
      vendorId: guide.id,
      catalogueId: catalogue.id,
      name: "Fort Kochi heritage walk",
      price: new Prisma.Decimal("24"),
      currency: "GBP",
      durationMinutes: 120,
      clientFacingDescription: "A morning walk.",
    },
  });

  const a = await activeAgency("Harbour (demo)", "owner@harbour.test", staff);
  const client = await trips.createAgencyTraveller({ name: "Rhea Moss (demo)", email: "rhea@example.test", phone: null, country: "GB", sex: "FEMALE", ageBand: "50–59" }, a.user);
  const trip = await trips.createAgencyTrip(
    { clientId: client.id, name: "Kerala week (demo)", startDate: "2027-03-01", endDate: "2027-03-08", travellers: 1, arrivalTime: "06:00", departureTime: null, interests: [], stayNotes: null },
    a.user,
  );
  await trips.placeHealthDays(trip.id, null, { kind: "agency", user: a.user });
  await blocks.addBlock({ tripId: trip.id, scope: { kind: "agency", agencyId: a.agency.id }, componentId: walk.id, branchId: null, day: "2027-03-06", time: "09:00", addedBy: "AGENCY" });
  await trips.addSupplierLine(trip.id, { day: "2027-03-01", time: null, name: "Stay (demo)", description: null, costGbp: 400 }, a.user);
  await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2999, showOnProposal: true }, a.user);
  const shared = await trips.shareProposal(trip.id, { kind: "agency", user: a.user });
  await trips.confirmProposal(tokenOf(shared.link));
  a.user = await signIn(a.user.id);
  await trips.approveProposal(shared.proposalId, { kind: "agency", user: a.user });
  return { a, trip, guide };
}

const bookingsOf = (tripId: string) =>
  prisma.booking.findMany({
    where: { itineraryItem: { itinerary: { tripId } } },
    include: { itineraryItem: { include: { component: true } }, events: { orderBy: { at: "asc" } } },
    orderBy: { itineraryItem: { startsAt: "asc" } },
  });

describe("booking and operations (integration)", () => {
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

  it("starts booking only with a case manager, one booking per item, none for the agency's own suppliers", async () => {
    const { a, trip } = await approvedTrip(staff);
    await expect(ops.startBooking(trip.id, staff)).rejects.toThrow(/case manager/);

    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [staff.id] }, staff);
    const assigned = await prisma.trip.findUniqueOrThrow({ where: { id: trip.id }, include: { assistants: true } });
    expect(assigned.caseManagerId).toBe(staff.id);
    expect(assigned.assistants).toEqual([]); // the case manager is not also an assistant

    const { created } = await ops.startBooking(trip.id, staff);
    expect(created).toBe(5);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("BOOKING");
    const bookings = await bookingsOf(trip.id);
    expect(bookings.filter((b) => b.itineraryItem.source === "PACKAGE")).toHaveLength(4);
    expect(bookings.every((b) => b.status === "PENDING" && b.dueBy && b.events[0].type === "CREATED")).toBe(true);
    const health = bookings.find((b) => b.itineraryItem.source === "PACKAGE")!;
    expect(health.cancellationTermsSnapshot).toMatchObject({ terms: "Free to cancel up to 48 hours before." });
    await expect(ops.startBooking(trip.id, staff)).rejects.toMatchObject({ code: "CONFLICT" });

    const view = (await ops.loadAgencyTripOps(trip.id, a.agency.id))!;
    expect(view.contact?.name).toBe(staff.name);
    expect(view.bookings).toHaveLength(5);
    expect(view.bookings.every((b) => b.progress === "Being booked")).toBe(true);
    expect(view.timeline.map((e) => e.title)).toEqual(["Booking has started", `${staff.name} is your contact at Aal Care`]);
  });

  it("drafts a request without the guest's name, and only a person sends it", async () => {
    const { trip } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await ops.startBooking(trip.id, staff);
    const [health] = await bookingsOf(trip.id);

    const draft = await ops.draftBookingRequest(health.id, staff);
    expect(draft.body).toContain("{{guest}}");
    expect(draft.body).not.toContain("Rhea");
    expect(mail.vendor).toHaveLength(0);
    const run = await prisma.aiRun.findFirstOrThrow({ where: { task: "BOOKING_REQUEST" } });
    expect(JSON.stringify(run.output)).not.toMatch(/Rhea|guest|MediVision/);

    await ops.sendBookingRequest(health.id, draft, staff);
    expect(mail.vendor).toHaveLength(1);
    expect(mail.vendor[0].to).toBe("bookings@medivision.test");
    expect(mail.vendor[0].body).toContain("Lead guest: Rhea Moss (demo).");
    const sent = (await bookingsOf(trip.id))[0];
    expect(sent.status).toBe("REQUESTED");
    expect(sent.events.map((e) => e.type)).toEqual(["CREATED", "DRAFTED", "SENT"]);

    // A vendor with no booking address is refused before anything is sent.
    const walk = (await bookingsOf(trip.id)).find((b) => b.itineraryItem.component.name.startsWith("Fort"))!;
    await expect(ops.sendBookingRequest(walk.id, draft, staff)).rejects.toThrow(/booking email/);
    await expect(ops.sendBookingRequest(walk.id, { subject: "Booking", body: "This will cure your condition, guaranteed." }, staff)).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect(mail.vendor).toHaveLength(1);
  });

  it("a decline opens a task and tells the agency; the last confirmation makes the trip ready", async () => {
    const { a, trip, guide } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await ops.startBooking(trip.id, staff);
    await prisma.vendor.update({ where: { id: guide.id }, data: { email: "hello@fortwalks.test" } });
    const all = await bookingsOf(trip.id);
    const walk = all.find((b) => b.itineraryItem.component.name.startsWith("Fort"))!;

    await ops.recordBookingOutcome(walk.id, { outcome: "REQUESTED" }, staff);
    await ops.recordBookingOutcome(walk.id, { outcome: "DECLINED", note: "Fully booked that morning" }, staff);
    const task = await prisma.task.findFirstOrThrow({ where: { bookingId: walk.id } });
    expect(task).toMatchObject({ kind: "REPLACE_ITEM", assigneeId: staff.id, doneAt: null });
    expect(mail.replacing).toEqual([expect.objectContaining({ to: "owner@harbour.test" })]);
    expect((await ops.loadAgencyTripOps(trip.id, a.agency.id))!.bookings.find((b) => b.title.startsWith("Fort"))!.progress).toBe(
      "Finding an alternative",
    );

    // Requested again (new time agreed by phone), then everything confirmed.
    await ops.sendBookingRequest(walk.id, { subject: "Booking request: walk", body: "Could you take {{guest}} at 10:00 instead, please?" }, staff);
    for (const b of all) {
      const r = await ops.recordBookingOutcome(b.id, { outcome: "CONFIRMED", reference: `REF-${b.id.slice(-4)}` }, staff);
      expect(r.ready).toBe(b.id === all.at(-1)!.id);
    }
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("READY");
    expect(await prisma.task.count({ where: { doneAt: null } })).toBe(0);
    expect(mail.ready).toEqual([expect.objectContaining({ to: "owner@harbour.test" })]);
    const titles = (await ops.loadAgencyTripOps(trip.id, a.agency.id))!.timeline.map((e) => e.title);
    expect(titles[0]).toBe("Everything is booked");
    expect(titles).toContain("Finding an alternative for Fort Kochi heritage walk");
    await expect(ops.recordBookingOutcome(walk.id, { outcome: "REQUESTED" }, staff)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("flags overdue bookings once, with a follow-up task, and sends nothing", async () => {
    const { trip } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await ops.startBooking(trip.id, staff);
    const later = new Date(Date.now() + 10 * 24 * 3600_000);

    expect((await ops.flagOverdueBookings(new Date())).flagged).toBe(0);
    expect((await ops.flagOverdueBookings(later)).flagged).toBe(5);
    expect((await ops.flagOverdueBookings(later)).flagged).toBe(0);
    expect(await prisma.task.count({ where: { kind: "FOLLOW_UP_BOOKING", assigneeId: staff.id } })).toBe(5);
    expect(mail.vendor.length + mail.replacing.length + mail.ready.length).toBe(0);

    const board = await ops.loadOpsBoard(later);
    expect(board.overdue).toHaveLength(5);
    expect(board.stages.find((s) => s.status === "BOOKING")!.trips).toHaveLength(1);
    expect(board.tasks.every((t) => t.assignee?.id === staff.id)).toBe(true);
  });

  it("records milestones on a ready trip and moves it along; results are never part of them", async () => {
    const { trip } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await expect(ops.recordMilestone(trip.id, "ARRIVED", null, staff)).rejects.toMatchObject({ code: "CONFLICT" });
    await ops.startBooking(trip.id, staff);
    for (const b of await bookingsOf(trip.id)) await ops.recordBookingOutcome(b.id, { outcome: "CONFIRMED" }, staff);

    await ops.recordMilestone(trip.id, "ARRIVED", null, staff);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("IN_PROGRESS");
    await expect(ops.recordMilestone(trip.id, "HEALTH_DAY_DONE", null, staff)).rejects.toMatchObject({ code: "CONFLICT" });
    await ops.recordMilestone(trip.id, "HEALTH_DAY_DONE", 1, staff);
    await ops.recordMilestone(trip.id, "DEPARTED", null, staff);
    expect((await prisma.trip.findUniqueOrThrow({ where: { id: trip.id } })).status).toBe("COMPLETED");
  });

  it("keeps internal notes, references, requests and files away from the agency", async () => {
    const { a, trip } = await approvedTrip(staff);
    await ops.assignCaseManager(trip.id, { caseManagerId: staff.id, assistantIds: [] }, staff);
    await ops.startBooking(trip.id, staff);
    const [health] = await bookingsOf(trip.id);
    await ops.draftBookingRequest(health.id, staff);
    await ops.recordBookingOutcome(health.id, { outcome: "NOTE", note: "PRIVATE-NOTE asked about fasting" }, staff);
    await ops.recordBookingOutcome(health.id, { outcome: "CONFIRMED", reference: "REF-SECRET-123" }, staff);
    const pdf = new File([Buffer.from("%PDF-1.4 demo")], "confirmation.pdf");
    await files.storeFile({ owner: { type: "Booking", id: health.id }, purpose: "VENDOR_CONFIRMATION", file: pdf, actor: staff });
    await ops.setQuestionnaireComplete(trip.id, true, staff);

    const view = (await ops.loadAgencyTripOps(trip.id, a.agency.id))!;
    expect(view.questionnaireCompletedAt).not.toBeNull();
    const json = JSON.stringify(view);
    expect(json).not.toMatch(/PRIVATE-NOTE|REF-SECRET|vendorReference|requestBody|requestSubject|dueBy|confirmation\.pdf|cancellationTerms|bookings@medivision|Lead guest/);
    expect(view.timeline.map((e) => e.title)).toContain("Health questionnaire completed");

    const other = await activeAgency("Lantern (demo)", "b@lantern.test", staff);
    expect(await ops.loadAgencyTripOps(trip.id, other.agency.id)).toBeNull();

    // The trip can record only that the questionnaire is done, never answers.
    const questionnaireFields = Object.keys(Prisma.TripScalarFieldEnum).filter((f) => /questionnaire/i.test(f));
    expect(questionnaireFields).toEqual(["questionnaireCompletedAt"]);
  });

  it("stores only PDFs and images, up to 5 MB, and serves them back", async () => {
    const owner = { type: "Booking" as const, id: "booking-x" };
    await expect(files.storeFile({ owner, purpose: "VENDOR_CONFIRMATION", file: new File(["hello"], "note.txt"), actor: staff })).rejects.toThrow(/PDF/);
    await expect(
      files.storeFile({ owner, purpose: "VENDOR_CONFIRMATION", file: new File([Buffer.alloc(6 * 1024 * 1024, 1)], "big.pdf"), actor: staff }),
    ).rejects.toThrow(/5 MB/);
    const stored = await files.storeFile({ owner, purpose: "VENDOR_CONFIRMATION", file: new File([Buffer.from("%PDF-1.7 x")], "../../Booking ref.PDF"), actor: staff });
    const opened = await files.openFile(stored.id);
    expect(opened.fileName).toBe("Booking ref.pdf");
    expect(opened.contentType).toBe("application/pdf");
    await files.deleteFilesOf(owner);
    expect(await prisma.storedFile.count()).toBe(0);
  });
});
