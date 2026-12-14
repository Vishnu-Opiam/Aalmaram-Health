/**
 * Two fictional partner agencies (AC3), each with travellers and trips:
 * - Harbour & Hill Travel (demo): active, co-branded, an owner and an agent
 *   who can sign in (development only), a trip being planned, a trip being
 *   booked (AC5: case manager, bookings, an overdue one, timeline; AC6: its
 *   invoice paid), one approved and waiting for its invoice, and one past.
 * - Northlight Journeys (demo): onboarding, own brand, its owner invited but
 *   not yet signed up, one traveller with no trip yet.
 * Everything is FICTIONAL and suffixed "(demo)".
 */
import { randomBytes } from "node:crypto";
import { Prisma, type PackageVariant, type PrismaClient } from "@prisma/client";
import { buildInvoiceLines, invoiceNumber, paymentSchedule, type FrozenBreakdown } from "../src/domain/billing/invoice";
import { PROPOSAL_TERMS_VERSION } from "../src/domain/quotes/proposal";
import { AGREEMENT_VERSION } from "../src/domain/agencies/agreement";
import { planHealthDays, type HealthDayInput } from "../src/domain/health-check/schedule";

type Ctx = { adminId: string; passwordHash: string | null; daysFromToday: (offset: number) => Date };

export async function seedAgencies(prisma: PrismaClient, ctx: Ctx) {
  const login = ctx.passwordHash ? { passwordHash: ctx.passwordHash, passwordSetAt: new Date() } : {};

  const harbour = await prisma.agency.upsert({
    where: { slug: "harbour-and-hill-travel-demo" },
    update: {},
    create: {
      slug: "harbour-and-hill-travel-demo",
      name: "Harbour & Hill Travel (demo)",
      clientFacingName: "Harbour & Hill Travel (demo)",
      abtaNumber: "DEMO1",
      country: "GB",
      status: "ACTIVE",
      brandingMode: "CO_BRANDED",
      brandColour: "#1F4E5A",
      replyToEmail: "hello@harbourhill.example",
    },
  });
  const owner = await prisma.agencyUser.upsert({
    where: { email: "owner@harbourhill.test" },
    update: login,
    create: { agencyId: harbour.id, name: "Hannah Lewis (demo owner)", email: "owner@harbourhill.test", role: "OWNER", ...login },
  });
  await prisma.agencyUser.upsert({
    where: { email: "agent@harbourhill.test" },
    update: login,
    create: { agencyId: harbour.id, name: "Tom Okafor (demo agent)", email: "agent@harbourhill.test", role: "AGENT", ...login },
  });
  await prisma.agencyAgreement.upsert({
    where: { agencyId_version: { agencyId: harbour.id, version: AGREEMENT_VERSION } },
    update: {},
    create: { agencyId: harbour.id, version: AGREEMENT_VERSION, acceptedByAgencyUserId: owner.id },
  });

  const northlight = await prisma.agency.upsert({
    where: { slug: "northlight-journeys-demo" },
    update: {},
    create: {
      slug: "northlight-journeys-demo",
      name: "Northlight Journeys (demo)",
      clientFacingName: "Northlight Journeys (demo)",
      country: "GB",
      status: "ONBOARDING",
      brandingMode: "OWN_BRAND",
      brandColour: "#5B2A86",
    },
  });
  await prisma.agencyUser.upsert({
    where: { email: "owner@northlight.test" },
    update: {},
    // Invited, never signed up: the link in the seed is not usable (no token is stored).
    create: { agencyId: northlight.id, name: "Iona Reid (demo owner)", email: "owner@northlight.test", role: "OWNER" },
  });

  const agencyClient = (agencyId: string) => ({ ownerChannel: "AGENCY" as const, agencyId, marketingOptIn: false, relationshipManagerId: ctx.adminId });

  const priya = await prisma.client.upsert({
    where: { email: "priya.shah@example.com" },
    update: {},
    create: {
      name: "Priya Shah (demo traveller)",
      email: "priya.shah@example.com",
      phone: "+44 20 0000 0001",
      country: "United Kingdom",
      status: "PLANNING",
      sex: "FEMALE",
      ageBand: "50–59",
      ...agencyClient(harbour.id),
    },
  });
  const george = await prisma.client.upsert({
    where: { email: "george.hall@example.com" },
    update: {},
    create: { name: "George Hall (demo traveller)", email: "george.hall@example.com", phone: "+44 20 0000 0002", country: "United Kingdom", status: "CONFIRMED", ...agencyClient(harbour.id) },
  });
  const sam = await prisma.client.upsert({
    where: { email: "sam.okafor@example.com" },
    // Portal sign-in with the demo password, so an agency's traveller can be seen in /trip (AC7).
    update: { ...login },
    create: { name: "Sam Okafor (demo traveller)", email: "sam.okafor@example.com", country: "United Kingdom", status: "CONFIRMED", sex: "MALE", ageBand: "50–59", ...login, ...agencyClient(harbour.id) },
  });
  const maya = await prisma.client.upsert({
    where: { email: "maya.brooks@example.com" },
    // Portal sign-in with the demo password, so an agency's traveller can be seen in /trip (AC7).
    update: { ...login },
    create: { name: "Maya Brooks (demo traveller)", email: "maya.brooks@example.com", country: "United Kingdom", status: "CONFIRMED", sex: "FEMALE", ageBand: "40–49", ...login, ...agencyClient(harbour.id) },
  });
  await prisma.client.upsert({
    where: { email: "fiona.grant@example.com" },
    // An own-brand agency's traveller with no trip yet: the portal's empty state under another brand.
    update: { ...login },
    create: { name: "Fiona Grant (demo traveller)", email: "fiona.grant@example.com", country: "United Kingdom", status: "LEAD", ...login, ...agencyClient(northlight.id) },
  });

  if (await prisma.trip.findFirst({ where: { agencyId: harbour.id }, select: { id: true } })) {
    console.log("  agencies: trips already seeded, skipping");
    return;
  }
  const priyaTrip = await prisma.trip.create({
    data: {
      clientId: priya.id,
      agencyId: harbour.id,
      name: "Health check week in Kochi",
      startDate: ctx.daysFromToday(60),
      endDate: ctx.daysFromToday(66),
      travellers: 1,
      arrivalTime: "07:30",
      departureTime: "22:30",
      packageVariants: ["FEMALE"],
      itinerary: { create: {} },
      requirements: { create: { summary: "A health check, then history and food in Fort Kochi.", pace: "RELAXED", interests: ["history", "food"] } },
    },
    include: { itinerary: true },
  });
  await seedAgencyPlan(prisma, priyaTrip, harbour.id);
  // Finished trip: George's contact details are held by the agency again.
  await prisma.trip.create({
    data: {
      clientId: george.id,
      agencyId: harbour.id,
      name: "Backwaters and a health check",
      startDate: ctx.daysFromToday(-40),
      endDate: ctx.daysFromToday(-34),
      travellers: 2,
      status: "COMPLETED",
      itinerary: { create: { confirmedAt: ctx.daysFromToday(-60) } },
    },
  });
  await seedBilling(prisma);
  await seedBookingTrip(prisma, ctx, maya.id, harbour.id);
  await seedAwaitingInvoiceTrip(prisma, ctx, sam.id);
  console.log("  agencies: 2 (Harbour & Hill active, Northlight onboarding), 5 travellers, 4 trips (one being booked, one awaiting its invoice)");
}

/**
 * Maya's trip, approved and being booked (AC5): the admin is case manager,
 * two health-day bookings confirmed, one requested and overdue (with its
 * follow-up task), one not requested yet, and the timeline so far.
 */
async function seedBookingTrip(prisma: PrismaClient, ctx: Ctx, clientId: string, agencyId: string) {
  await prisma.vendor.updateMany({
    where: { name: "MediVision (demo)" },
    data: {
      bookingEmail: "bookings@medivision.example",
      cancellationTerms: "Free to move or cancel up to 48 hours before the appointment (demo terms).",
      freeCancellationHours: 48,
      lateCancellationChargePercent: 100,
    },
  });
  const now = new Date();
  const trip = await prisma.trip.create({
    data: {
      clientId,
      agencyId,
      name: "Spring health check week",
      startDate: ctx.daysFromToday(9),
      endDate: ctx.daysFromToday(15),
      travellers: 1,
      arrivalTime: "09:00",
      departureTime: "21:00",
      packageVariants: ["FEMALE"],
      status: "BOOKING",
      caseManagerId: ctx.adminId,
      itinerary: { create: { confirmedAt: ctx.daysFromToday(-5) } },
      requirements: { create: { summary: "The health check, then food and the backwaters.", pace: "BALANCED", interests: ["food", "backwaters"] } },
    },
    include: { itinerary: true },
  });
  const items = await placeSeedHealthDays(prisma, trip);
  const states = ["CONFIRMED", "CONFIRMED", "REQUESTED", "PENDING"] as const;
  for (const [i, item] of items.entries()) {
    const status = states[i] ?? "PENDING";
    await prisma.booking.create({
      data: {
        itineraryItemId: item.id,
        status,
        // The requested one is two days late, so the ops board has something to chase.
        dueBy: status === "REQUESTED" ? ctx.daysFromToday(-2) : ctx.daysFromToday(3),
        sentAt: status === "PENDING" ? null : ctx.daysFromToday(-5),
        vendorReference: status === "CONFIRMED" ? `MV-DEMO-${1000 + i}` : null,
        bookedByUserId: status === "PENDING" ? null : ctx.adminId,
        cancellationTermsSnapshot: {
          terms: "Free to move or cancel up to 48 hours before the appointment (demo terms).",
          freeCancellationHours: 48,
          lateCancellationChargePercent: 100,
          copiedAt: now.toISOString(),
        },
        events: {
          create: [
            { type: "CREATED", at: ctx.daysFromToday(-5) },
            ...(status === "PENDING" ? [] : [{ type: "SENT" as const, at: ctx.daysFromToday(-5), actorUserId: ctx.adminId }]),
            ...(status === "CONFIRMED" ? [{ type: "CONFIRMED" as const, at: ctx.daysFromToday(-3), actorUserId: ctx.adminId }] : []),
          ],
        },
        ...(status === "REQUESTED"
          ? { overdueFlaggedAt: ctx.daysFromToday(-1), tasks: { create: { tripId: trip.id, assigneeId: ctx.adminId, kind: "FOLLOW_UP_BOOKING", dueAt: ctx.daysFromToday(-1) } } }
          : {}),
      },
    });
  }
  const admin = await prisma.user.findUniqueOrThrow({ where: { id: ctx.adminId }, select: { name: true } });
  await prisma.tripEvent.createMany({
    data: [
      { tripId: trip.id, type: "CASE_MANAGER_ASSIGNED", title: `${admin.name} is your contact at Aal Care`, at: ctx.daysFromToday(-6), visibleToTraveller: true },
      { tripId: trip.id, type: "BOOKING_STARTED", title: "Booking has started", at: ctx.daysFromToday(-5), visibleToTraveller: true },
      ...items.slice(0, 2).map((item) => ({ tripId: trip.id, type: "ITEM_CONFIRMED" as const, title: `Booked: ${item.title}`, at: ctx.daysFromToday(-3) })),
    ],
  });
  await prisma.agencyPrice.create({ data: { tripId: trip.id, agencyId, sellPriceGbp: 2450 } });
  const approved = await approveSeedTrip(prisma, trip.id, "FEMALE", ctx.daysFromToday(-6), 2450);
  await seedPaidInvoice(prisma, ctx, { tripId: trip.id, agencyId, clientId, startDate: trip.startDate }, approved);
}

/** Fictional company details and planning figures for invoices (AC6). */
async function seedBilling(prisma: PrismaClient) {
  await prisma.billingSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      depositPercent: 30,
      balanceWeeksBeforeTravel: 6,
      invoicePrefix: "AAL",
      companyName: "Aal Care (demo)",
      companyAddress: "1 Demo Street (demo)\nKochi, Kerala",
      companyEmail: "accounts@aalcare.example",
      bankDetails: "Demo Bank (demo), sort code 00-00-00, account 00000000",
      status: "ASSUMED",
    },
  });
}

/**
 * Freezes a seeded plan as an approved proposal, as an agency approval would
 * (AC4): the package and our fee for one traveller, no add-ons.
 */
async function approveSeedTrip(prisma: PrismaClient, tripId: string, variant: PackageVariant, approvedAt: Date, sellPriceGbp: number) {
  const [price, fee, inr] = await Promise.all([
    prisma.packagePrice.findFirst({ where: { variant }, orderBy: { effectiveFrom: "desc" } }),
    prisma.feeSchedule.findFirst({ where: { channel: "AGENCY", agencyId: null }, orderBy: { effectiveFrom: "desc" } }),
    prisma.fxRate.findFirst({ where: { quote: "INR" }, orderBy: { takenAt: "desc" } }),
  ]);
  if (!price || !fee) throw new Error("Seed the package before agencies.");
  const breakdown: FrozenBreakdown = {
    travellers: [{ variant, partnerCostGbp: price.partnerCostGbp.toFixed(2), feeGbp: fee.amountGbp.toFixed(2) }],
    addOns: [],
    rates: inr ? { INR: inr.rate.toString() } : {},
  };
  const total = price.partnerCostGbp.plus(fee.amountGbp);
  const quote = await prisma.tripQuote.create({
    data: {
      tripId,
      version: 1,
      travellers: 1,
      variants: [variant],
      partnerCostGbp: price.partnerCostGbp,
      feeGbp: fee.amountGbp,
      addOnsCostGbp: 0,
      supplierCostGbp: 0,
      totalCostGbp: total,
      sellPriceGbp,
      inrPerGbp: inr?.rate ?? null,
      breakdown,
    },
  });
  await prisma.proposal.create({
    data: {
      tripId,
      quoteId: quote.id,
      status: "APPROVED",
      // A hash of nothing anyone holds: the seeded link opens nothing.
      shareTokenHash: randomBytes(32).toString("hex"),
      expiresAt: new Date(approvedAt.getTime() + 30 * 86_400_000),
      sentAt: approvedAt,
      clientConfirmedAt: approvedAt,
      termsVersion: PROPOSAL_TERMS_VERSION,
      approvedAt,
    },
  });
  return { quoteId: quote.id, total, breakdown };
}

/** Maya's invoice: issued when she approved, paid in full since travel is close. */
async function seedPaidInvoice(
  prisma: PrismaClient,
  ctx: Ctx,
  trip: { tripId: string; agencyId: string; clientId: string; startDate: Date },
  approved: { quoteId: string; total: Prisma.Decimal; breakdown: FrozenBreakdown },
) {
  const [settings, partner] = await Promise.all([
    prisma.billingSettings.findUniqueOrThrow({ where: { id: "default" } }),
    prisma.vendor.findFirst({ where: { name: "MediVision (demo)" }, select: { id: true, name: true } }),
  ]);
  const built = buildInvoiceLines({
    breakdown: approved.breakdown,
    partner: partner ? { vendorId: partner.id, vendorName: partner.name } : null,
    items: [],
    expectedTotalGbp: approved.total,
  });
  const issuedAt = ctx.daysFromToday(-6);
  const schedule = paymentSchedule({ totalGbp: built.totalGbp, depositPercent: settings.depositPercent, balanceWeeksBeforeTravel: settings.balanceWeeksBeforeTravel, travelStart: trip.startDate, issuedAt });
  const year = issuedAt.getUTCFullYear();
  const [{ last }] = await prisma.$queryRaw<{ last: number }[]>`
    INSERT INTO "InvoiceCounter" ("year", "last") VALUES (${year}, 1)
    ON CONFLICT ("year") DO UPDATE SET "last" = "InvoiceCounter"."last" + 1
    RETURNING "last"`;
  await prisma.invoice.create({
    data: {
      number: invoiceNumber(settings.invoicePrefix, year, last),
      year,
      sequence: last,
      tripId: trip.tripId,
      quoteId: approved.quoteId,
      billTo: "AGENCY",
      agencyId: trip.agencyId,
      clientId: trip.clientId,
      billToSnapshot: { name: "Harbour & Hill Travel (demo)", lines: ["ABTA DEMO1", "GB"] },
      companySnapshot: { name: settings.companyName, address: settings.companyAddress, email: settings.companyEmail, bankDetails: settings.bankDetails },
      rates: approved.breakdown.rates,
      totalGbp: built.totalGbp,
      status: "PAID",
      issuedAt,
      dueAt: schedule[schedule.length - 1].dueAt,
      issuedById: ctx.adminId,
      lines: { create: built.lines.map((l, i) => ({ ...l, position: i + 1 })) },
      schedule: { create: schedule },
      payments: { create: { amountGbp: built.totalGbp, method: "BANK_TRANSFER", provider: "manual", providerReference: "DEMO-TRANSFER-1", receivedAt: ctx.daysFromToday(-5), recordedById: ctx.adminId } },
    },
  });
}

/** Sam's trip: approved by the agency, waiting for staff to issue the invoice and take the deposit (AC6). */
async function seedAwaitingInvoiceTrip(prisma: PrismaClient, ctx: Ctx, clientId: string) {
  const trip = await prisma.trip.create({
    data: {
      clientId,
      agencyId: (await prisma.client.findUniqueOrThrow({ where: { id: clientId }, select: { agencyId: true } })).agencyId,
      name: "Autumn reset week",
      startDate: ctx.daysFromToday(70),
      endDate: ctx.daysFromToday(76),
      travellers: 1,
      arrivalTime: "08:00",
      departureTime: "20:00",
      packageVariants: ["MALE"],
      status: "AWAITING_PAYMENT",
      itinerary: { create: { confirmedAt: ctx.daysFromToday(-1) } },
      requirements: { create: { summary: "The health check and a quiet week.", pace: "RELAXED", interests: ["nature"] } },
    },
    include: { itinerary: true },
  });
  await placeSeedHealthDays(prisma, trip);
  await prisma.agencyPrice.create({ data: { tripId: trip.id, agencyId: trip.agencyId!, sellPriceGbp: 2600 } });
  await approveSeedTrip(prisma, trip.id, "MALE", ctx.daysFromToday(-1), 2600);
}

/**
 * Priya's week as an agency would build it (AC4): the health days placed by
 * the scheduler, an own-supplier stay and a selling price. No proposal is
 * seeded: its link exists only when an agency shares it.
 */
async function seedAgencyPlan(
  prisma: PrismaClient,
  trip: { id: string; startDate: Date; endDate: Date; departureTime: string | null; itinerary: { id: string } | null },
  agencyId: string,
) {
  if (!(await placeSeedHealthDays(prisma, trip)).length) return;
  await prisma.agencySupplierLine.create({
    data: { tripId: trip.id, day: trip.startDate, time: "10:00", name: "Stay: Harbourside Heritage Rooms (demo), 6 nights", description: "Sea-view room, breakfast included.", costGbp: 690 },
  });
  await prisma.agencyPrice.create({ data: { tripId: trip.id, agencyId, sellPriceGbp: 2950 } });
}

/** The package's health days placed by the scheduler, as PACKAGE items; returns them in time order. */
export async function placeSeedHealthDays(
  prisma: PrismaClient,
  trip: { id: string; startDate: Date; endDate: Date; departureTime: string | null; itinerary: { id: string } | null },
) {
  const pkg = await prisma.healthCheckPackage.findFirst({ include: { healthDayPlans: { orderBy: { dayNumber: "asc" } } } });
  if (!pkg || !trip.itinerary) return [];
  const days: HealthDayInput[] = pkg.healthDayPlans.map((d) => ({ dayNumber: d.dayNumber, title: d.title, items: d.items as HealthDayInput["items"] }));
  const plan = planHealthDays({ startDate: trip.startDate, endDate: trip.endDate, departureTime: trip.departureTime, days });
  if (!plan.ok) return [];
  const placed: { id: string; title: string }[] = [];
  const components = await prisma.component.findMany({ where: { kind: "HEALTH_CHECK" }, include: { vendor: { include: { branches: true } } } });
  for (const block of plan.blocks) {
    const c = components.find((x) => x.name === block.component);
    if (!c) continue;
    const item = await prisma.itineraryItem.create({
      data: {
        itineraryId: trip.itinerary.id,
        componentId: c.id,
        branchId: c.vendor.branches.length === 1 ? c.vendor.branches[0].id : null,
        startsAt: block.startsAt,
        addedBy: "TEAM",
        source: "PACKAGE",
        clientFacingNotes: block.fasting ? `${block.place}. Nothing to eat beforehand; water is fine.` : block.place,
        price: c.price,
        currency: c.currency,
      },
    });
    placed.push({ id: item.id, title: c.name });
  }
  await prisma.trip.update({ where: { id: trip.id }, data: { healthStartDate: plan.healthStart } });
  // The same audit row the real scheduler writes, so the business report counts seeded trips.
  await prisma.activityLog.create({
    data: { action: "trip.health_days_placed", entityType: "Trip", entityId: trip.id, actorLabel: "Seed", metadata: { blocks: plan.blocks.length } },
  });
  return placed;
}
