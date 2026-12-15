import "server-only";
import { Prisma, type PackageVariant } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { conflict, forbidden, notFound, validation } from "@/lib/errors";
import type { CurrentAgencyUser } from "@/lib/auth/guards";
import { hashAccessToken, looksLikeAccessToken, newAccessToken } from "@/lib/auth/access-token";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { assertVendorsVetted, confirmItinerary } from "@/lib/services/itinerary-blocks";
import { currentFxRates, feeInForce, healthDaysOf, loadPackage } from "@/lib/services/health-check-package";
import { sendProposalConfirmedNotice } from "@/lib/services/notifications";
import { planHealthDays } from "@/domain/health-check/schedule";
import { isPublishable, priceInForce } from "@/domain/health-check/pricing";
import { computeQuote, defaultVariants, type Quote } from "@/domain/quotes/quote";
import type { FrozenBreakdown } from "@/domain/billing/invoice";
import { PROPOSAL_TERMS_VERSION, PROPOSAL_TTL_HOURS, proposalMayMove } from "@/domain/quotes/proposal";
import { assertItineraryEditable } from "@/domain/trips/status";
import { ownershipFor } from "@/domain/agencies/channel";
import { parseDateInput } from "@/domain/shared/dates";

/**
 * Agency trips (AC4): the agency creates its traveller and trip, places the
 * package's health days, adds catalogue items and its own suppliers, sets
 * its selling price and shares a proposal. Staff use the same functions for
 * direct travellers (AC4.7). Every trip id is re-scoped to the caller.
 */

type Staff = { id: string; name: string };
export type TripActor = { kind: "staff"; user: Staff } | { kind: "agency"; user: CurrentAgencyUser };

function audit(actor: TripActor) {
  return actor.kind === "staff"
    ? { actorUserId: actor.user.id, actorLabel: actor.user.name }
    : { actorUserId: null, actorLabel: `${actor.user.name} (${actor.user.agency.name})` };
}

function scopeWhere(actor: TripActor) {
  return actor.kind === "agency" ? { agencyId: actor.user.agency.id } : {};
}

async function loadTrip(tripId: string, actor: TripActor) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, ...scopeWhere(actor) },
    select: {
      id: true,
      name: true,
      status: true,
      startDate: true,
      endDate: true,
      travellers: true,
      departureTime: true,
      packageVariants: true,
      agencyId: true,
      client: { select: { id: true, name: true, sex: true } },
      itinerary: { select: { id: true, confirmedAt: true } },
    },
  });
  if (!trip || !trip.itinerary) throw notFound("That trip");
  return { ...trip, itinerary: trip.itinerary };
}

async function loadEditableTrip(tripId: string, actor: TripActor) {
  const trip = await loadTrip(tripId, actor);
  assertItineraryEditable(trip.status, trip.itinerary.confirmedAt);
  return trip;
}

// ------------------------------------------------------------------ travellers and trips

export type TravellerInput = {
  name: string;
  email: string;
  phone: string | null;
  country: string | null;
  sex: "MALE" | "FEMALE" | null;
  ageBand: string | null;
};

export async function createAgencyTraveller(input: TravellerInput, user: CurrentAgencyUser) {
  // Emails are unique across all clients. The message does not say whose
  // traveller it is, so one agency cannot probe another's client list.
  const taken = await prisma.client.findUnique({ where: { email: input.email }, select: { id: true } });
  if (taken) throw validation("That email cannot be used.", { email: ["This email is already in use. Contact Aal Care if this is your traveller."] });

  const client = await prisma.client.create({
    data: { ...input, status: "PLANNING", ...ownershipFor(user.agency.id) },
    select: { id: true },
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.CLIENT_CREATED,
    entityType: "Client",
    entityId: client.id,
    ...audit({ kind: "agency", user }),
    metadata: { agencyId: user.agency.id, agencyUserId: user.id },
  });
  return client;
}

export type AgencyTripInput = {
  clientId: string;
  name: string;
  startDate: string;
  endDate: string;
  travellers: number;
  arrivalTime: string | null;
  departureTime: string | null;
  interests: string[];
  stayNotes: string | null;
};

export async function createAgencyTrip(input: AgencyTripInput, user: CurrentAgencyUser) {
  const client = await prisma.client.findFirst({
    where: { id: input.clientId, agencyId: user.agency.id },
    select: { id: true, sex: true },
  });
  if (!client) throw notFound("That traveller");

  const trip = await prisma.$transaction(async (tx) => {
    const created = await tx.trip.create({
      data: {
        clientId: client.id,
        agencyId: user.agency.id,
        name: input.name,
        startDate: parseDateInput(input.startDate),
        endDate: parseDateInput(input.endDate),
        travellers: input.travellers,
        arrivalTime: input.arrivalTime,
        departureTime: input.departureTime,
        stayNotes: input.stayNotes,
        packageVariants: defaultVariants(input.travellers, client.sex),
        itinerary: { create: {} },
        requirements: { create: { summary: "Planned by the agency.", interests: input.interests } },
      },
      select: { id: true },
    });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.TRIP_CREATED,
        entityType: "Trip",
        entityId: created.id,
        ...audit({ kind: "agency", user }),
        metadata: { clientId: client.id, agencyId: user.agency.id },
      },
      tx,
    );
    return created;
  });
  return trip;
}

// ------------------------------------------------------------------ health days

/**
 * Places (or moves) the three health days. They are rebuilt from the
 * package templates every time, so an agency can never hand-edit them; the
 * scheduler refuses arrival day and a consultation too close to the flight.
 */
export async function placeHealthDays(tripId: string, healthStart: string | null, actor: TripActor) {
  const trip = await loadEditableTrip(tripId, actor);
  const pkg = await loadPackage();
  if (!pkg || pkg.status !== "ACTIVE") throw conflict("The health check package is not available yet.");

  const days = healthDaysOf(pkg);
  const plan = planHealthDays({
    startDate: trip.startDate,
    endDate: trip.endDate,
    departureTime: trip.departureTime,
    chosenStart: healthStart ? parseDateInput(healthStart) : null,
    days,
  });
  if (!plan.ok) throw validation(plan.problems[0], { healthStart: plan.problems });

  const names = [...new Set(plan.blocks.map((b) => b.component).filter((n): n is string => Boolean(n)))];
  const components = await prisma.component.findMany({
    where: {
      name: { in: names },
      kind: "HEALTH_CHECK",
      status: "ACTIVE",
      ...(pkg.clinicalPartnerVendorId ? { vendorId: pkg.clinicalPartnerVendorId } : {}),
    },
    select: { id: true, name: true, price: true, currency: true, vendorId: true, vendor: { select: { branches: { where: { status: "ACTIVE" }, select: { id: true } } } } },
  });
  const byName = new Map(components.map((c) => [c.name, c]));
  const missing = names.filter((n) => !byName.has(n));
  if (missing.length > 0) throw conflict("The health day appointments are not set up yet. Please contact Aal Care.");
  await assertVendorsVetted(components.map((c) => ({ vendorId: c.vendorId, name: c.name })));

  await prisma.$transaction(async (tx) => {
    await tx.itineraryItem.deleteMany({ where: { itineraryId: trip.itinerary.id, source: "PACKAGE" } });
    for (const block of plan.blocks) {
      const component = byName.get(block.component!)!;
      const branches = component.vendor.branches;
      await tx.itineraryItem.create({
        data: {
          itineraryId: trip.itinerary.id,
          componentId: component.id,
          branchId: branches.length === 1 ? branches[0].id : null,
          startsAt: block.startsAt,
          // TEAM: the traveller sees these as arranged for them, never editable.
          addedBy: "TEAM",
          source: "PACKAGE",
          clientFacingNotes: block.fasting ? `${block.place}. Nothing to eat beforehand; water is fine.` : block.place,
          price: component.price,
          currency: component.currency,
        },
      });
    }
    await tx.trip.update({ where: { id: trip.id }, data: { healthStartDate: plan.healthStart } });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.HEALTH_DAYS_PLACED,
        entityType: "Trip",
        entityId: trip.id,
        ...audit(actor),
        metadata: { blocks: plan.blocks.length },
      },
      tx,
    );
  });
  return { tripId: trip.id, healthStart: plan.healthStart };
}

// ------------------------------------------------------------------ variants, suppliers, price

export async function setPackageVariants(tripId: string, variants: PackageVariant[], actor: TripActor) {
  const trip = await loadEditableTrip(tripId, actor);
  if (variants.length !== trip.travellers) throw validation("Choose a package for each traveller.", { variants: ["One per traveller."] });
  await prisma.trip.update({ where: { id: trip.id }, data: { packageVariants: variants } });
}

export type SupplierLineInput = { day: string; time: string | null; name: string; description: string | null; costGbp: number };

export async function addSupplierLine(tripId: string, input: SupplierLineInput, user: CurrentAgencyUser) {
  const trip = await loadEditableTrip(tripId, { kind: "agency", user });
  const day = parseDateInput(input.day);
  if (day < trip.startDate || day > trip.endDate) throw validation("Choose a day within the trip.", { day: ["Outside the trip dates."] });
  return prisma.agencySupplierLine.create({
    data: { tripId: trip.id, day, time: input.time, name: input.name, description: input.description, costGbp: new Prisma.Decimal(input.costGbp) },
    select: { id: true },
  });
}

export async function removeSupplierLine(lineId: string, user: CurrentAgencyUser) {
  const line = await prisma.agencySupplierLine.findFirst({
    where: { id: lineId, trip: { agencyId: user.agency.id } },
    select: { id: true, tripId: true },
  });
  if (!line) throw notFound("That line");
  await loadEditableTrip(line.tripId, { kind: "agency", user });
  await prisma.agencySupplierLine.delete({ where: { id: line.id } });
  return line;
}

export async function setAgencyPrice(tripId: string, input: { sellPriceGbp: number; showOnProposal: boolean }, user: CurrentAgencyUser) {
  const trip = await loadEditableTrip(tripId, { kind: "agency", user });
  const data = { sellPriceGbp: new Prisma.Decimal(input.sellPriceGbp), showOnProposal: input.showOnProposal };
  await prisma.agencyPrice.upsert({
    where: { tripId: trip.id },
    create: { tripId: trip.id, agencyId: user.agency.id, ...data },
    update: data,
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.AGENCY_PRICE_SET,
    entityType: "Trip",
    entityId: trip.id,
    ...audit({ kind: "agency", user }),
    metadata: { agencyUserId: user.id },
  });
}

// ------------------------------------------------------------------ live quote

/**
 * The live price of a trip, computed from today's package prices, fee and
 * exchange rates. Agency and staff only: never sent to a traveller page.
 */
export async function liveQuote(
  tripId: string,
  actor: TripActor,
): Promise<Quote & { variants: PackageVariant[]; assumed: boolean; direct: boolean; rates: Record<string, Prisma.Decimal> }> {
  const trip = await loadTrip(tripId, actor);
  const [pkg, fee, fx, items, lines, price] = await Promise.all([
    loadPackage(),
    feeInForce(trip.agencyId ? "AGENCY" : "DIRECT", trip.agencyId),
    currentFxRates(),
    prisma.itineraryItem.findMany({ where: { itineraryId: trip.itinerary.id, source: "CATALOGUE" }, select: { id: true, price: true, currency: true }, orderBy: { startsAt: "asc" } }),
    prisma.agencySupplierLine.findMany({ where: { tripId: trip.id }, select: { costGbp: true } }),
    prisma.agencyPrice.findUnique({ where: { tripId: trip.id }, select: { sellPriceGbp: true } }),
  ]);

  const variants = defaultVariants(trip.travellers, trip.client.sex, trip.packageVariants);
  const partnerCostGbp: Partial<Record<PackageVariant, Prisma.Decimal>> = {};
  let assumed = fee ? !isPublishable(fee.status) : false;
  for (const v of ["CORE", "MALE", "FEMALE"] as const) {
    const row = pkg ? priceInForce(pkg.prices, v) : null;
    if (!row) continue;
    partnerCostGbp[v] = row.partnerCostGbp;
    if (variants.includes(v) && !isPublishable(row.status)) assumed = true;
  }
  const quote = computeQuote({
    variants,
    partnerCostGbp,
    feePerTravellerGbp: fee?.amountGbp ?? 0,
    addOns: items,
    supplierLines: lines,
    rates: fx.rates,
    sellPriceGbp: price?.sellPriceGbp ?? null,
  });
  if (!fee) quote.problems.push("Aal Care's fee is not set yet. Please contact Aal Care.");
  return { ...quote, variants, assumed, direct: trip.agencyId === null, rates: fx.rates };
}

// ------------------------------------------------------------------ proposals

export type SharedProposal = { proposalId: string; link: string };

/**
 * Freezes today's price into a new quote version and shares it by a token
 * link the agency sends itself (we contact nobody). Any open proposal is
 * withdrawn so only one link works at a time.
 */
export async function shareProposal(tripId: string, actor: TripActor): Promise<SharedProposal> {
  const trip = await loadEditableTrip(tripId, actor);
  const [healthBlocks, suggestions, quote, price] = await Promise.all([
    prisma.itineraryItem.count({ where: { itineraryId: trip.itinerary.id, source: "PACKAGE" } }),
    prisma.itineraryItem.count({ where: { itineraryId: trip.itinerary.id, addedBy: "AI" } }),
    liveQuote(trip.id, actor),
    prisma.agencyPrice.findUnique({ where: { tripId: trip.id }, select: { sellPriceGbp: true } }),
  ]);
  if (healthBlocks === 0) throw conflict("Place the health days before sharing the proposal.");
  // AI output is a draft: a person keeps or removes every suggestion first.
  if (suggestions > 0) throw conflict("Keep or remove the suggested items before sharing the proposal.");
  if (quote.problems.length > 0) throw conflict(quote.problems[0]);
  if (trip.agencyId && !price) throw conflict("Set your selling price before sharing the proposal.");
  // A direct traveller's proposal shows our price, so it must be a confirmed one.
  if (!trip.agencyId && quote.assumed) throw conflict("The package price or fee is still a planning figure. Confirm it before sharing a proposal.");

  const breakdown: FrozenBreakdown = {
    travellers: quote.travellers.map((t) => ({ variant: t.variant, partnerCostGbp: t.partnerCostGbp.toFixed(2), feeGbp: t.feeGbp.toFixed(2) })),
    addOns: quote.addOnLines.map((a) => ({ itemId: a.id!, gbp: a.gbp.toFixed(2) })),
    rates: Object.fromEntries(Object.entries(quote.rates).map(([k, v]) => [k, v.toString()])),
  };
  const { token, hash, expiresAt } = newAccessToken(PROPOSAL_TTL_HOURS);
  const proposal = await prisma.$transaction(async (tx) => {
    const last = await tx.tripQuote.findFirst({ where: { tripId: trip.id }, orderBy: { version: "desc" }, select: { version: true } });
    await tx.tripQuote.updateMany({ where: { tripId: trip.id, supersededAt: null }, data: { supersededAt: new Date() } });
    await tx.proposal.updateMany({ where: { tripId: trip.id, status: { in: ["SENT", "CONFIRMED"] } }, data: { status: "WITHDRAWN" } });
    const frozen = await tx.tripQuote.create({
      data: {
        tripId: trip.id,
        version: (last?.version ?? 0) + 1,
        travellers: quote.variants.length,
        variants: quote.variants,
        partnerCostGbp: quote.partnerCostGbp,
        feeGbp: quote.feeGbp,
        addOnsCostGbp: quote.addOnsCostGbp,
        supplierCostGbp: quote.supplierCostGbp,
        totalCostGbp: quote.totalCostGbp,
        sellPriceGbp: quote.sellPriceGbp,
        inrPerGbp: quote.rates.INR ?? null,
        breakdown,
      },
      select: { id: true, version: true },
    });
    const created = await tx.proposal.create({
      data: { tripId: trip.id, quoteId: frozen.id, shareTokenHash: hash, expiresAt },
      select: { id: true },
    });
    await logActivity(
      { action: ACTIVITY_ACTIONS.QUOTE_FROZEN, entityType: "Trip", entityId: trip.id, ...audit(actor), metadata: { version: frozen.version } },
      tx,
    );
    await logActivity(
      { action: ACTIVITY_ACTIONS.PROPOSAL_SHARED, entityType: "Proposal", entityId: created.id, ...audit(actor), metadata: { tripId: trip.id } },
      tx,
    );
    return created;
  });
  return { proposalId: proposal.id, link: `${env().APP_URL}/proposal/${token}` };
}

export async function withdrawProposal(proposalId: string, actor: TripActor) {
  const proposal = await prisma.proposal.findFirst({
    where: { id: proposalId, trip: scopeWhere(actor) },
    select: { id: true, status: true },
  });
  if (!proposal) throw notFound("That proposal");
  if (!proposalMayMove(proposal.status, "WITHDRAWN")) throw conflict("This proposal can no longer be withdrawn.");
  await prisma.proposal.update({ where: { id: proposal.id }, data: { status: "WITHDRAWN" } });
}

async function findOpenProposal(token: string) {
  if (!looksLikeAccessToken(token)) return null;
  const proposal = await prisma.proposal.findUnique({
    where: { shareTokenHash: hashAccessToken(token) },
    select: { id: true, status: true, expiresAt: true, viewedAt: true, tripId: true },
  });
  if (!proposal || proposal.status === "WITHDRAWN" || proposal.expiresAt < new Date()) return null;
  return proposal;
}

/** The agency behind an open proposal link, so its logo can be shown there. */
export async function proposalAgencyId(token: string): Promise<string | null> {
  const proposal = await findOpenProposal(token);
  if (!proposal) return null;
  const trip = await prisma.trip.findUnique({ where: { id: proposal.tripId }, select: { agencyId: true } });
  return trip?.agencyId ?? null;
}

/**
 * What a traveller sees on the proposal: the plan, the health days and only
 * the selling price (or none). Selections are explicit: no vendor cost, fee,
 * margin, staff note or internal id beyond what the page needs.
 */
export async function loadProposalView(token: string) {
  const proposal = await findOpenProposal(token);
  if (!proposal) return null;

  const [trip, pkg] = await Promise.all([
    prisma.trip.findUniqueOrThrow({
      where: { id: proposal.tripId },
      select: {
        name: true,
        startDate: true,
        endDate: true,
        travellers: true,
        arrivalTime: true,
        departureTime: true,
        stayNotes: true,
        client: { select: { name: true } },
        agency: { select: { id: true, clientFacingName: true, brandingMode: true, brandColour: true, logoKey: true } },
        agencyPrice: { select: { showOnProposal: true } },
        itinerary: {
          select: {
            items: {
              orderBy: { startsAt: "asc" },
              select: {
                id: true,
                startsAt: true,
                source: true,
                customTitle: true,
                clientFacingNotes: true,
                component: { select: { name: true, durationMinutes: true, clientFacingDescription: true } },
              },
            },
          },
        },
        supplierLines: { orderBy: [{ day: "asc" }, { time: "asc" }], select: { id: true, day: true, time: true, name: true, description: true } },
      },
    }),
    loadPackage(),
  ]);
  const quote = await prisma.proposal.findUniqueOrThrow({
    where: { id: proposal.id },
    select: { quote: { select: { sellPriceGbp: true, totalCostGbp: true } } },
  });

  if (!proposal.viewedAt) {
    await prisma.proposal.update({ where: { id: proposal.id }, data: { viewedAt: new Date() } });
    await logActivity({ action: ACTIVITY_ACTIONS.PROPOSAL_VIEWED, entityType: "Proposal", entityId: proposal.id, actorLabel: "Traveller" });
  }

  // Agency trips show the agency's price (if it chose to); direct trips show what the traveller pays us.
  const price = trip.agency
    ? trip.agencyPrice?.showOnProposal
      ? quote.quote.sellPriceGbp
      : null
    : quote.quote.totalCostGbp;

  return {
    status: proposal.status,
    expiresAt: proposal.expiresAt,
    termsVersion: PROPOSAL_TERMS_VERSION,
    trip: {
      name: trip.name,
      travellerName: trip.client.name,
      startDate: trip.startDate,
      endDate: trip.endDate,
      travellers: trip.travellers,
      arrivalTime: trip.arrivalTime,
      departureTime: trip.departureTime,
      stayNotes: trip.stayNotes,
    },
    agency: trip.agency,
    healthDays: (pkg?.healthDayPlans ?? []).map((d) => ({ dayNumber: d.dayNumber, title: d.title, description: d.description })),
    items: (trip.itinerary?.items ?? []).map((i) => ({
      id: i.id,
      startsAt: i.startsAt,
      health: i.source === "PACKAGE",
      title: i.customTitle?.trim() || i.component.name,
      durationMinutes: i.component.durationMinutes,
      description: i.component.clientFacingDescription,
      note: i.clientFacingNotes,
    })),
    supplierLines: trip.supplierLines,
    priceGbp: price?.toString() ?? null,
  };
}

export async function confirmProposal(token: string) {
  const proposal = await findOpenProposal(token);
  if (!proposal) throw notFound("That proposal");
  if (!proposalMayMove(proposal.status, "CONFIRMED")) throw conflict("This proposal has already been confirmed.");

  // Guarded on status so a double submit confirms once.
  const done = await prisma.proposal.updateMany({
    where: { id: proposal.id, status: "SENT" },
    data: { status: "CONFIRMED", clientConfirmedAt: new Date(), termsVersion: PROPOSAL_TERMS_VERSION },
  });
  if (done.count === 0) throw conflict("This proposal has already been confirmed.");
  await logActivity({ action: ACTIVITY_ACTIONS.PROPOSAL_CONFIRMED, entityType: "Proposal", entityId: proposal.id, actorLabel: "Traveller", metadata: { tripId: proposal.tripId } });

  const trip = await prisma.trip.findUniqueOrThrow({
    where: { id: proposal.tripId },
    select: {
      id: true,
      name: true,
      client: { select: { name: true } },
      agency: { select: { name: true, replyToEmail: true, users: { where: { role: "OWNER", status: "ACTIVE" }, select: { email: true }, take: 1 } } },
    },
  });
  const to = trip.agency ? (trip.agency.replyToEmail ?? trip.agency.users[0]?.email ?? null) : null;
  {
    await sendProposalConfirmedNotice({
      to,
      clientName: trip.client.name,
      tripName: trip.name,
      link: trip.agency ? `${env().APP_URL}/agency/trips/${trip.id}` : `${env().APP_URL}/admin/trips/${trip.id}`,
    });
  }
}

/**
 * The agency (or staff, for a direct traveller) approves what the traveller
 * confirmed: the itinerary locks and the trip waits for payment (AC6).
 */
export async function approveProposal(proposalId: string, actor: TripActor) {
  const proposal = await prisma.proposal.findFirst({
    where: { id: proposalId, trip: scopeWhere(actor) },
    select: { id: true, status: true, tripId: true, trip: { select: { agencyId: true } } },
  });
  if (!proposal) throw notFound("That proposal");
  if (actor.kind === "staff" && proposal.trip.agencyId) throw forbidden("The agency approves its own travellers' proposals.");
  if (!proposalMayMove(proposal.status, "APPROVED")) throw conflict("Only a proposal the traveller has confirmed can be approved.");

  // shortcut: compares prices only, so a swap between two items of equal cost
  // goes unnoticed; store an itinerary fingerprint on the quote if that matters.
  const [frozen, live] = await Promise.all([
    prisma.tripQuote.findFirstOrThrow({ where: { proposals: { some: { id: proposal.id } } }, select: { totalCostGbp: true, supplierCostGbp: true, sellPriceGbp: true } }),
    liveQuote(proposal.tripId, actor),
  ]);
  const same = (a: Prisma.Decimal | null, b: Prisma.Decimal | null) => (a === null || b === null ? a === b : a.equals(b));
  if (!same(frozen.totalCostGbp, live.totalCostGbp) || !same(frozen.supplierCostGbp, live.supplierCostGbp) || !same(frozen.sellPriceGbp, live.sellPriceGbp)) {
    throw conflict("The trip changed after the proposal was shared. Share a new proposal for the traveller to confirm.");
  }

  const scope = actor.kind === "agency" ? ({ kind: "agency", agencyId: actor.user.agency.id } as const) : ({ kind: "staff" } as const);
  await confirmItinerary(proposal.tripId, scope);
  await prisma.proposal.update({
    where: { id: proposal.id },
    data: {
      status: "APPROVED",
      approvedAt: new Date(),
      approvedByAgencyUserId: actor.kind === "agency" ? actor.user.id : null,
      approvedByUserId: actor.kind === "staff" ? actor.user.id : null,
    },
  });
  await logActivity({ action: ACTIVITY_ACTIONS.PROPOSAL_APPROVED, entityType: "Proposal", entityId: proposal.id, ...audit(actor), metadata: { tripId: proposal.tripId } });
  await logActivity({
    action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED,
    entityType: "Trip",
    entityId: proposal.tripId,
    ...audit(actor),
    metadata: { from: "PLANNING", to: "AWAITING_PAYMENT" },
  });
}
