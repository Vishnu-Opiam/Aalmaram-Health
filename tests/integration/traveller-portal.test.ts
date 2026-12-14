import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, createClientRecord, createTrip, prisma, resetDatabase } from "./helpers";

const mail = vi.hoisted(() => ({
  invites: [] as { link: string }[],
  changes: [] as { to: string; message: string; link: string }[],
}));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async () => true,
  sendTravellerChangeRequest: async (i: { to: string; message: string; link: string }) => (mail.changes.push(i), true),
}));

const session = vi.hoisted(() => ({
  agency: null as null | { agencyUserId: string; issuedAt: number },
  client: null as null | { clientId: string; issuedAt: number },
}));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
  readClientSession: async () => session.client,
}));

const blocks = await import("@/lib/services/itinerary-blocks");
const planning = await import("@/lib/services/ai-planning");
const trips = await import("@/lib/services/agency-trips");
const billing = await import("@/lib/services/billing");
const files = await import("@/lib/services/files");
const { requestAgencyChange } = await import("@/lib/services/person-request");
const { loadHealthDays } = await import("@/lib/services/portal-health");
const { loadBuilderTrip } = await import("@/domain/trips/queries");
const { requireAgencyUser } = await import("@/lib/auth/guards");
const itineraryPdf = await import("@/app/trip/(portal)/documents/itinerary/route");
const fileRoute = await import("@/app/trip/files/[id]/route");

async function signIn(agencyUserId: string) {
  session.agency = { agencyUserId, issuedAt: Math.floor(Date.now() / 1000) + 1 };
  return requireAgencyUser({ allowBeforeAgreement: true });
}
const { activeAgency, approvedTrip } = (await import("./fixtures")).agencyTripFixture({ signIn, lastInvite: () => mail.invites.at(-1)!.link });
async function asClient(clientId: string) {
  // A portal session counts only after a password is set (clientSessionIsCurrent).
  await prisma.client.update({ where: { id: clientId }, data: { passwordSetAt: new Date(Date.now() - 60_000) } });
  session.client = { clientId, issuedAt: Math.floor(Date.now() / 1000) };
}

describe("the traveller portal (integration, AC7)", () => {
  let staff: { id: string; name: string };

  beforeEach(async () => {
    await resetDatabase();
    for (const list of Object.values(mail)) list.length = 0;
    session.agency = null;
    session.client = null;
    const admin = await createAdmin();
    staff = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  /** An agency trip still in planning, with the health days placed and a walk added by the agency. */
  async function planningAgencyTrip() {
    const { a, trip, guide } = await approvedTrip(staff);
    const walk = await prisma.component.findFirstOrThrow({ where: { vendorId: guide.id } });
    const { clientId } = await prisma.trip.findUniqueOrThrow({ where: { id: trip.id }, select: { clientId: true } });
    const second = await trips.createAgencyTrip(
      { clientId, name: "Second week (demo)", startDate: "2027-05-01", endDate: "2027-05-08", travellers: 1, arrivalTime: "06:00", departureTime: null, interests: [], stayNotes: null },
      a.user,
    );
    await trips.placeHealthDays(second.id, null, { kind: "agency", user: a.user });
    await blocks.addBlock({ tripId: second.id, scope: { kind: "agency", agencyId: a.agency.id }, componentId: walk.id, branchId: null, day: "2027-05-06", time: "09:00", addedBy: "AGENCY" });
    return { a, trip: second, clientId, walk, approved: trip };
  }

  it("shows an agency's traveller no prices and no way to edit (AC7.4, AC7.5)", async () => {
    const { trip, clientId, a } = await planningAgencyTrip();
    const view = await loadBuilderTrip(trip.id, { kind: "client", clientId });
    expect(view).toMatchObject({ byAgency: true, editable: false, total: null });
    expect(view!.days.flatMap((d) => d.blocks).every((b) => b.price === null)).toBe(true);
    // Projection leak: nothing internal in what reaches the browser.
    expect(JSON.stringify(view)).not.toMatch(/costGbp|marginGbp|sellPrice|feeGbp|partnerCost|internalNotes/);

    // The agency itself still sees its prices.
    const own = await loadBuilderTrip(trip.id, { kind: "agency", agencyId: a.agency.id });
    expect(own!.total).not.toBeNull();
  });

  it("refuses every plan change from an agency's traveller, in the services (AC7.4)", async () => {
    const { trip, clientId, walk } = await planningAgencyTrip();
    const scope = { kind: "client", clientId } as const;
    const item = await prisma.itineraryItem.findFirstOrThrow({ where: { itinerary: { tripId: trip.id }, componentId: walk.id } });
    const forbidden = { code: "FORBIDDEN" };
    await expect(blocks.addBlock({ tripId: trip.id, scope, componentId: walk.id, branchId: null, day: "2027-05-07", time: "09:00", addedBy: "CLIENT" })).rejects.toMatchObject(forbidden);
    await expect(blocks.moveBlock({ blockId: item.id, scope, day: "2027-05-07", time: "10:00", branchId: null })).rejects.toMatchObject(forbidden);
    await expect(blocks.removeBlock({ blockId: item.id, scope })).rejects.toMatchObject(forbidden);
    await expect(blocks.confirmItinerary(trip.id, scope)).rejects.toMatchObject(forbidden);
    await expect(planning.draftItinerary(trip.id, { scope })).rejects.toMatchObject(forbidden);
    await expect(planning.suggestionsForSlot(trip.id, scope, "2027-05-07", "09:00")).rejects.toMatchObject(forbidden);
    expect(await prisma.itineraryItem.count({ where: { itinerary: { tripId: trip.id } } })).toBe(5);
  });

  it("still lets a direct traveller shape their own plan", async () => {
    const { walk } = await planningAgencyTrip();
    const client = await createClientRecord();
    const trip = await createTrip(client.id, { startDate: new Date("2027-06-01T00:00:00Z"), endDate: new Date("2027-06-08T00:00:00Z") });
    const scope = { kind: "client", clientId: client.id } as const;
    await blocks.addBlock({ tripId: trip.id, scope, componentId: walk.id, branchId: null, day: "2027-06-03", time: "09:00", addedBy: "CLIENT" });
    const view = await loadBuilderTrip(trip.id, scope);
    expect(view).toMatchObject({ byAgency: false, editable: true });
    expect(view!.total).toBe(new Prisma.Decimal(24).toString());
  });

  it("sends a change request to the agency and logs no words of it (AC7.4)", async () => {
    const { trip, clientId, a } = await planningAgencyTrip();
    const client = await prisma.client.findUniqueOrThrow({ where: { id: clientId } });
    await requestAgencyChange(client, trip.id, "Could we swap the walk for a cooking class?");
    expect(mail.changes).toHaveLength(1);
    const owner = await prisma.agencyUser.findFirstOrThrow({ where: { agencyId: a.agency.id, role: "OWNER" } });
    expect(mail.changes[0]).toMatchObject({ to: owner.email, link: expect.stringContaining(`/agency/trips/${trip.id}`) });
    const log = await prisma.activityLog.findFirstOrThrow({ where: { action: "trip.change_requested" } });
    expect(JSON.stringify(log)).not.toContain("cooking");

    // A direct traveller has no agency to ask, and nobody asks about another's trip.
    const direct = await createClientRecord();
    const own = await createTrip(direct.id);
    await expect(requestAgencyChange(direct, own.id, "Hello there")).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(requestAgencyChange(direct, trip.id, "Hello there")).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("gives health days, indicative tests and approved wording, without prices (AC7.3)", async () => {
    const { trip, clientId } = await planningAgencyTrip();
    await prisma.client.update({ where: { id: clientId }, data: { sex: null } });
    expect((await loadHealthDays(trip.id, clientId))!.personalised).toBe(false);
    await prisma.client.update({ where: { id: clientId }, data: { sex: "FEMALE" } });
    const view = await loadHealthDays(trip.id, clientId);
    expect(view!.days.map((d) => d.dayNumber)).toEqual([1, 2, 3]);
    expect(view!.days[0].items.some((i) => i.fasting)).toBe(true);
    expect(view!.personalised).toBe(true);
    expect(view!.tests.essential.length).toBeGreaterThan(0);
    expect(view!.questionnaire.done).toBe(false);
    expect(JSON.stringify(view)).not.toMatch(/Gbp|Inr|price/i);
    expect(await loadHealthDays(trip.id, (await createClientRecord()).id)).toBeNull();
  });

  it("serves travel documents and the itinerary PDF only to the trip's own traveller (AC7.6)", async () => {
    const { trip, clientId } = await planningAgencyTrip();
    const pdf = new File([Buffer.from("%PDF-1.4\n% demo\n")], "voucher.pdf", { type: "application/pdf" });
    const stored = await files.storeFile({ owner: { type: "Trip", id: trip.id }, purpose: "TRAVEL_DOCUMENT", file: pdf, actor: staff });
    expect((await files.listTravelDocuments(trip.id)).map((f) => f.id)).toEqual([stored.id]);

    const other = await createClientRecord();
    expect(await files.openTravellerFile(stored.id, other.id)).toBeNull();
    expect(await files.openTravellerFile(stored.id, clientId)).not.toBeNull();

    const getFile = () => fileRoute.GET(new Request("http://localhost/x"), { params: Promise.resolve({ id: stored.id }) });
    expect((await getFile()).status).toBe(404);
    await asClient(other.id);
    expect((await getFile()).status).toBe(404);
    await asClient(clientId);
    const res = await getFile();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");

    const itin = await itineraryPdf.GET(new Request(`http://localhost/trip/documents/itinerary?trip=${trip.id}`));
    expect(itin.status).toBe(200);
    expect(Buffer.from(await itin.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");

    await files.removeTravelDocument(stored.id, trip.id, staff);
    expect(await files.listTravelDocuments(trip.id)).toEqual([]);
  });

  it("never shows an agency-billed invoice to the traveller (AC7.5)", async () => {
    const { approved, clientId } = await planningAgencyTrip();
    await billing.updateBillingSettings(
      { depositPercent: 30, balanceWeeksBeforeTravel: 6, invoicePrefix: "AAL", companyName: "Aal Care (demo)", companyAddress: "1 Example Street", companyEmail: "a@aal.example", bankDetails: "demo", status: "ASSUMED" },
      staff,
    );
    const invoice = await billing.issueInvoice(approved.id, staff);
    expect(await billing.loadInvoice(invoice.id, { clientId })).toBeNull();
    expect(await billing.listInvoices({ clientId })).toEqual([]);
  });
});
