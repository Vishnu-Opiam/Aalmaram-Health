import { Prisma } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createAdmin, prisma, resetDatabase, utcDay, vetted } from "./helpers";
import { seedPackage } from "../../prisma/seed-package";

const mail = vi.hoisted(() => ({ invites: [] as { link: string }[], confirmed: [] as { to: string | null }[] }));
vi.mock("@/lib/services/notifications", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/services/notifications")>()),
  sendAgencyInvite: async (i: { link: string }) => void mail.invites.push(i),
  sendProposalConfirmedNotice: async (i: { to: string | null }) => void mail.confirmed.push(i),
}));

const session = vi.hoisted(() => ({ agency: null as null | { agencyUserId: string; issuedAt: number } }));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  readAgencySession: async () => session.agency,
}));

const agencies = await import("@/lib/services/agencies");
const trips = await import("@/lib/services/agency-trips");
const blocks = await import("@/lib/services/itinerary-blocks");
const planning = await import("@/lib/services/ai-planning");
const { requireAgencyUser } = await import("@/lib/auth/guards");

type AgencyUser = Awaited<ReturnType<typeof requireAgencyUser>>;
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

/** The clinical partner and a culture catalogue, then the package (fees, FX, health-day components). */
async function inventory() {
  const partner = await prisma.vendor.create({
    data: { ...vetted(), name: "MediVision (demo)", slug: "medivision-demo", hqCity: "Kochi", phone: "+91 000", branches: { create: { name: "Centre (demo)", city: "Kochi" } } },
  });
  await seedPackage(prisma);
  const culture = await prisma.module.create({ data: { name: "Heritage & Culture", sortOrder: 1 } });
  const catalogue = await prisma.catalogue.create({ data: { moduleId: culture.id, name: "Walking Tours" } });
  const guide = await prisma.vendor.create({ data: { ...vetted(), name: "Fort Walks (demo)", slug: "fort-walks-demo", hqCity: "Kochi", phone: "+91 111", listingConsentAt: new Date() } });
  const walk = await prisma.component.create({
    data: {
      vendorId: guide.id,
      catalogueId: catalogue.id,
      name: "Fort Kochi heritage walk",
      tags: ["history", "morning"],
      price: new Prisma.Decimal("24"),
      currency: "EUR",
      durationMinutes: 120,
      clientFacingDescription: "A morning walk through the old town.",
    },
  });
  const healthComponent = await prisma.component.findFirstOrThrow({ where: { vendorId: partner.id, kind: "HEALTH_CHECK" } });
  return { walk, healthComponent };
}

async function newTrip(user: AgencyUser, email = "rhea@example.test") {
  const client = await trips.createAgencyTraveller({ name: "Rhea Moss (demo)", email, phone: null, country: "GB", sex: "FEMALE", ageBand: "50–59" }, user);
  const trip = await trips.createAgencyTrip(
    {
      clientId: client.id,
      name: "Kerala week (demo)",
      startDate: "2027-03-01",
      endDate: "2027-03-08",
      travellers: 1,
      arrivalTime: "06:00",
      departureTime: null,
      interests: ["history"],
      stayNotes: null,
    },
    user,
  );
  return { client, trip };
}

describe("agency trips and proposals (integration)", () => {
  let staff: { id: string; name: string };

  beforeEach(async () => {
    await resetDatabase();
    mail.invites.length = 0;
    mail.confirmed.length = 0;
    session.agency = null;
    const admin = await createAdmin();
    staff = { id: admin.id, name: admin.name };
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it("creates travellers and trips only inside the agency", async () => {
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { client, trip } = await newTrip(a.user);
    const row = await prisma.trip.findUniqueOrThrow({ where: { id: trip.id }, include: { client: true } });
    expect(row.agencyId).toBe(a.agency.id);
    expect(row.client.ownerChannel).toBe("AGENCY");
    expect(row.client.marketingOptIn).toBe(false);
    expect(row.packageVariants).toEqual(["FEMALE"]);

    // A taken email is refused without saying whose traveller it is.
    await expect(trips.createAgencyTraveller({ name: "X", email: "rhea@example.test", phone: null, country: null, sex: null, ageBand: null }, a.user)).rejects.toMatchObject({
      code: "VALIDATION",
    });

    const b = await activeAgency("Lantern (demo)", "b@lantern.test", staff);
    await expect(newTripFor(b.user, client.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(trips.liveQuote(trip.id, { kind: "agency", user: b.user })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(trips.placeHealthDays(trip.id, null, { kind: "agency", user: b.user })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("places the health days from the package, never on arrival day, and locks them", async () => {
    const { walk, healthComponent } = await inventory();
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { trip } = await newTrip(a.user);
    const scope = { kind: "agency", agencyId: a.agency.id } as const;

    await expect(trips.placeHealthDays(trip.id, "2027-03-01", { kind: "agency", user: a.user })).rejects.toMatchObject({ code: "VALIDATION" });
    const placed = await trips.placeHealthDays(trip.id, "2027-03-03", { kind: "agency", user: a.user });
    expect(placed.healthStart).toEqual(utcDay("2027-03-03"));
    const items = await prisma.itineraryItem.findMany({ where: { itinerary: { tripId: trip.id } }, orderBy: { startsAt: "asc" } });
    expect(items.length).toBe(4);
    expect(items.every((i) => i.source === "PACKAGE" && i.addedBy === "TEAM")).toBe(true);
    expect(items[0].startsAt.toISOString().slice(0, 10)).toBe("2027-03-03");
    expect(items.at(-1)!.startsAt.toISOString().slice(0, 10)).toBe("2027-03-05");

    await expect(blocks.removeBlock({ blockId: items[0].id, scope })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(blocks.moveBlock({ blockId: items[0].id, scope, day: "2027-03-06", time: "09:00", branchId: null })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      blocks.addBlock({ tripId: trip.id, scope, componentId: healthComponent.id, branchId: null, day: "2027-03-06", time: "09:00", addedBy: "AGENCY" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await blocks.addBlock({ tripId: trip.id, scope, componentId: walk.id, branchId: null, day: "2027-03-06", time: "09:00", addedBy: "AGENCY" });

    // Moving the health days rebuilds them; the agency's own item stays.
    await trips.placeHealthDays(trip.id, "2027-03-02", { kind: "agency", user: a.user });
    expect(await prisma.itineraryItem.count({ where: { itinerary: { tripId: trip.id }, source: "PACKAGE" } })).toBe(4);
    expect(await prisma.itineraryItem.count({ where: { itinerary: { tripId: trip.id }, source: "CATALOGUE" } })).toBe(1);
  });

  it("prices the trip: clinic cost, fee, add-ons; own suppliers count only in the margin", async () => {
    const { walk } = await inventory();
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { trip } = await newTrip(a.user);
    await trips.placeHealthDays(trip.id, null, { kind: "agency", user: a.user });
    await blocks.addBlock({ tripId: trip.id, scope: { kind: "agency", agencyId: a.agency.id }, componentId: walk.id, branchId: null, day: "2027-03-06", time: "09:00", addedBy: "AGENCY" });
    await trips.addSupplierLine(trip.id, { day: "2027-03-01", time: null, name: "Lakeside stay (demo)", description: "7 nights", costGbp: 700 }, a.user);
    await expect(trips.addSupplierLine(trip.id, { day: "2027-04-01", time: null, name: "Late", description: null, costGbp: 1 }, a.user)).rejects.toMatchObject({ code: "VALIDATION" });
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 3000, showOnProposal: true }, a.user);

    const q = await trips.liveQuote(trip.id, { kind: "agency", user: a.user });
    const female = await prisma.packagePrice.findFirstOrThrow({ where: { variant: "FEMALE" }, orderBy: { effectiveFrom: "desc" } });
    const fee = await prisma.feeSchedule.findFirstOrThrow({ where: { channel: "AGENCY" } });
    const eurRate = await prisma.fxRate.findFirstOrThrow({ where: { quote: "EUR" } });
    expect(q.partnerCostGbp.toString()).toBe(female.partnerCostGbp.toString());
    expect(q.feeGbp.toString()).toBe(fee.amountGbp.toString());
    expect(q.addOnsCostGbp.toString()).toBe(new Prisma.Decimal(24).dividedBy(eurRate.rate).toDecimalPlaces(2).toString());
    expect(q.supplierCostGbp.toString()).toBe("700");
    expect(q.totalCostGbp.toString()).toBe(q.partnerCostGbp.plus(q.feeGbp).plus(q.addOnsCostGbp).toString());
    expect(q.marginGbp!.toString()).toBe(new Prisma.Decimal(3000).minus(q.allInCostGbp).toString());
    expect(q.problems).toEqual([]);
  });

  it("drafts the free days with AI as suggestions the agency must keep before sharing", async () => {
    await inventory();
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { trip } = await newTrip(a.user);
    await expect(planning.draftAgencyWeek(trip.id, a.agency.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await trips.placeHealthDays(trip.id, "2027-03-02", { kind: "agency", user: a.user });
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2500, showOnProposal: true }, a.user);

    const { added } = await planning.draftAgencyWeek(trip.id, a.agency.id);
    expect(added).toBeGreaterThan(0);
    const ai = await prisma.itineraryItem.findMany({ where: { itinerary: { tripId: trip.id }, addedBy: "AI" }, include: { component: { include: { catalogue: { include: { module: true } } } } } });
    for (const item of ai) {
      expect(["2027-03-01", "2027-03-02", "2027-03-03", "2027-03-04"]).not.toContain(item.startsAt.toISOString().slice(0, 10));
      expect(item.component.catalogue.module.name).not.toMatch(/health|medical/i);
    }
    const run = await prisma.aiRun.findFirstOrThrow({ where: { entityId: trip.id }, orderBy: { createdAt: "desc" } });
    expect(run.promptVersion).toMatch(/^week-draft-/);

    await expect(trips.shareProposal(trip.id, { kind: "agency", user: a.user })).rejects.toThrow(/suggested items/);
    expect(await planning.keepAgencySuggestions(trip.id, a.agency.id)).toBe(added);
    await expect(trips.shareProposal(trip.id, { kind: "agency", user: a.user })).resolves.toMatchObject({ link: expect.stringContaining("/proposal/") });
  });

  it("shares a proposal that shows only the selling price, then confirm and approve lock the trip", async () => {
    await inventory();
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { trip } = await newTrip(a.user);
    await trips.placeHealthDays(trip.id, null, { kind: "agency", user: a.user });
    await trips.addSupplierLine(trip.id, { day: "2027-03-06", time: "18:00", name: "Sunset cruise (demo)", description: null, costGbp: 321.45 }, a.user);
    await expect(trips.shareProposal(trip.id, { kind: "agency", user: a.user })).rejects.toThrow(/selling price/);
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2999, showOnProposal: true }, a.user);

    const first = await trips.shareProposal(trip.id, { kind: "agency", user: a.user });
    const shared = await trips.shareProposal(trip.id, { kind: "agency", user: a.user });
    // Sharing again withdraws the earlier link.
    expect(await trips.loadProposalView(tokenOf(first.link))).toBeNull();
    const token = tokenOf(shared.link);

    const view = (await trips.loadProposalView(token))!;
    expect(view.priceGbp).toBe("2999");
    expect(view.agency?.clientFacingName).toBe("Harbour (demo) Holidays");
    const json = JSON.stringify(view);
    const quote = await prisma.tripQuote.findFirstOrThrow({ where: { tripId: trip.id, supersededAt: null } });
    for (const secret of [quote.partnerCostGbp, quote.feeGbp, quote.totalCostGbp, quote.supplierCostGbp]) {
      expect(json).not.toContain(`"${secret.toString()}"`);
    }
    expect(json).not.toMatch(/costGbp|feeGbp|partnerCost|margin|321\.45|agencyId|shareTokenHash|adminNotes/);
    expect((await prisma.proposal.findFirstOrThrow({ where: { id: shared.proposalId } })).viewedAt).not.toBeNull();

    // Hiding the price hides it on the proposal.
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2999, showOnProposal: false }, a.user);
    expect((await trips.loadProposalView(token))!.priceGbp).toBeNull();
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2999, showOnProposal: true }, a.user);

    // Approve needs the traveller's confirmation first.
    await expect(trips.approveProposal(shared.proposalId, { kind: "agency", user: a.user })).rejects.toMatchObject({ code: "CONFLICT" });
    await trips.confirmProposal(token);
    await expect(trips.confirmProposal(token)).rejects.toMatchObject({ code: "CONFLICT" });
    expect(mail.confirmed.length).toBe(1);
    const confirmed = await prisma.proposal.findUniqueOrThrow({ where: { id: shared.proposalId } });
    expect(confirmed.status).toBe("CONFIRMED");
    expect(confirmed.termsVersion).toBeTruthy();

    // Not another agency, and not staff: the agency approves its own traveller.
    const b = await activeAgency("Lantern (demo)", "b@lantern.test", staff);
    await expect(trips.approveProposal(shared.proposalId, { kind: "agency", user: b.user })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(trips.approveProposal(shared.proposalId, { kind: "staff", user: staff })).rejects.toMatchObject({ code: "FORBIDDEN" });

    a.user = await signIn(a.user.id);
    await trips.approveProposal(shared.proposalId, { kind: "agency", user: a.user });
    const locked = await prisma.trip.findUniqueOrThrow({ where: { id: trip.id }, include: { itinerary: true } });
    expect(locked.status).toBe("AWAITING_PAYMENT");
    expect(locked.itinerary!.confirmedAt).not.toBeNull();
    await expect(trips.addSupplierLine(trip.id, { day: "2027-03-06", time: null, name: "Late add", description: null, costGbp: 5 }, a.user)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("refuses approval when the trip changed after sharing, and refuses expired links", async () => {
    await inventory();
    const a = await activeAgency("Harbour (demo)", "a@harbour.test", staff);
    const { trip } = await newTrip(a.user);
    await trips.placeHealthDays(trip.id, null, { kind: "agency", user: a.user });
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2000, showOnProposal: true }, a.user);
    const shared = await trips.shareProposal(trip.id, { kind: "agency", user: a.user });
    await trips.confirmProposal(tokenOf(shared.link));
    await trips.setAgencyPrice(trip.id, { sellPriceGbp: 2100, showOnProposal: true }, a.user);
    await expect(trips.approveProposal(shared.proposalId, { kind: "agency", user: a.user })).rejects.toThrow(/changed after the proposal/);

    const again = await trips.shareProposal(trip.id, { kind: "agency", user: a.user });
    await prisma.proposal.update({ where: { id: again.proposalId }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await trips.loadProposalView(tokenOf(again.link))).toBeNull();
    await expect(trips.confirmProposal(tokenOf(again.link))).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await trips.loadProposalView("not-a-token")).toBeNull();
  });

  it("will not share a direct traveller's proposal on planning-figure prices", async () => {
    await inventory();
    const client = await prisma.client.create({ data: { name: "Direct Dana (demo)", email: "dana@example.test", status: "PLANNING" } });
    const trip = await prisma.trip.create({
      data: { clientId: client.id, name: "Direct (demo)", startDate: utcDay("2027-03-01"), endDate: utcDay("2027-03-08"), travellers: 1, itinerary: { create: {} } },
    });
    await trips.placeHealthDays(trip.id, null, { kind: "staff", user: staff });
    await expect(trips.shareProposal(trip.id, { kind: "staff", user: staff })).rejects.toThrow(/planning figure/);
  });
});

function newTripFor(user: AgencyUser, clientId: string) {
  return trips.createAgencyTrip(
    { clientId, name: "Poach", startDate: "2027-03-01", endDate: "2027-03-08", travellers: 1, arrivalTime: null, departureTime: null, interests: [], stayNotes: null },
    user,
  );
}
