/**
 * Two fictional partner agencies (AC3), each with travellers and trips:
 * - Harbour & Hill Travel (demo): active, co-branded, an owner and an agent
 *   who can sign in (development only), one upcoming trip and one past.
 * - Northlight Journeys (demo): onboarding, own brand, its owner invited but
 *   not yet signed up, one traveller with no trip yet.
 * Everything is FICTIONAL and suffixed "(demo)".
 */
import type { PrismaClient } from "@prisma/client";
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
  await prisma.client.upsert({
    where: { email: "fiona.grant@example.com" },
    update: {},
    create: { name: "Fiona Grant (demo traveller)", email: "fiona.grant@example.com", country: "United Kingdom", status: "LEAD", ...agencyClient(northlight.id) },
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
  console.log("  agencies: 2 (Harbour & Hill active, Northlight onboarding), 3 travellers, 2 trips");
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
  const pkg = await prisma.healthCheckPackage.findFirst({ include: { healthDayPlans: { orderBy: { dayNumber: "asc" } } } });
  if (!pkg || !trip.itinerary) return;
  const days: HealthDayInput[] = pkg.healthDayPlans.map((d) => ({ dayNumber: d.dayNumber, title: d.title, items: d.items as HealthDayInput["items"] }));
  const plan = planHealthDays({ startDate: trip.startDate, endDate: trip.endDate, departureTime: trip.departureTime, days });
  if (!plan.ok) return;
  const components = await prisma.component.findMany({ where: { kind: "HEALTH_CHECK" }, include: { vendor: { include: { branches: true } } } });
  for (const block of plan.blocks) {
    const c = components.find((x) => x.name === block.component);
    if (!c) continue;
    await prisma.itineraryItem.create({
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
  }
  await prisma.trip.update({ where: { id: trip.id }, data: { healthStartDate: plan.healthStart } });
  await prisma.agencySupplierLine.create({
    data: { tripId: trip.id, day: trip.startDate, time: "10:00", name: "Stay: Harbourside Heritage Rooms (demo), 6 nights", description: "Sea-view room, breakfast included.", costGbp: 690 },
  });
  await prisma.agencyPrice.create({ data: { tripId: trip.id, agencyId, sellPriceGbp: 2950 } });
}
