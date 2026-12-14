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
    create: { name: "Priya Shah (demo traveller)", email: "priya.shah@example.com", phone: "+44 20 0000 0001", country: "United Kingdom", status: "PLANNING", ...agencyClient(harbour.id) },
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
  await prisma.trip.create({
    data: {
      clientId: priya.id,
      agencyId: harbour.id,
      name: "Health check week in Kochi",
      startDate: ctx.daysFromToday(60),
      endDate: ctx.daysFromToday(66),
      travellers: 1,
      itinerary: { create: {} },
      requirements: { create: { summary: "A health check, then history and food in Fort Kochi.", pace: "RELAXED", interests: ["history", "food"] } },
    },
  });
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
