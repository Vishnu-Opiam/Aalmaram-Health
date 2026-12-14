/**
 * During and after the trip (AC8), all FICTIONAL and suffixed "(demo)":
 * - George's finished Harbour & Hill trip gets its plan, confirmed bookings,
 *   milestones, two incidents (a late transfer, a bare referral) and a score,
 *   so the agency's trip summary has something to show. As an agency's
 *   traveller he is never asked for publicity consent.
 * - Hannah, a direct traveller who can sign in, is in Kerala now (Today has a
 *   pickup and an afternoon walk), and her earlier trip has feedback she agreed
 *   to be quoted on, waiting for staff approval. Nothing is approved here: the
 *   website never shows a seeded quote.
 */
import type { PrismaClient } from "@prisma/client";
import { FEEDBACK_CONSENT_VERSION } from "../src/domain/trips/after-trip";
import { addDays, keralaDay } from "../src/domain/shared/dates";
import { placeSeedHealthDays } from "./seed-agencies";

type Ctx = { adminId: string; passwordHash: string | null; daysFromToday: (offset: number) => Date };

// Item times are Kerala wall-clock stored as UTC, like every other block (src/domain/trips/blocks.ts).
const at = (day: Date, hhmm: string) => new Date(`${day.toISOString().slice(0, 10)}T${hhmm}:00.000Z`);

async function confirmAll(prisma: PrismaClient, tripId: string, adminId: string, when: Date) {
  const items = await prisma.itineraryItem.findMany({ where: { itinerary: { tripId }, booking: null }, select: { id: true } });
  for (const item of items) {
    await prisma.booking.create({
      data: {
        itineraryItemId: item.id,
        status: "CONFIRMED",
        dueBy: when,
        sentAt: when,
        bookedByUserId: adminId,
        events: { create: [{ type: "CREATED", at: when }, { type: "SENT", at: when, actorUserId: adminId }, { type: "CONFIRMED", at: when, actorUserId: adminId }] },
      },
    });
  }
}

async function addItem(prisma: PrismaClient, itineraryId: string, name: string, startsAt: Date) {
  const c = await prisma.component.findFirst({ where: { name }, include: { vendor: { include: { branches: true } } } });
  if (!c) return;
  await prisma.itineraryItem.create({
    data: {
      itineraryId,
      componentId: c.id,
      branchId: c.vendor.branches.length === 1 ? c.vendor.branches[0].id : null,
      startsAt,
      addedBy: "TEAM",
      price: c.price,
      currency: c.currency,
    },
  });
}

export async function seedAfterTrip(prisma: PrismaClient, ctx: Ctx) {
  const d = ctx.daysFromToday;

  // --- George: finished agency trip ------------------------------------------------
  const george = await prisma.trip.findFirst({
    where: { client: { email: "george.hall@example.com" }, status: "COMPLETED", incidents: { none: {} } },
    include: { itinerary: true },
  });
  if (george?.itinerary) {
    await prisma.trip.update({ where: { id: george.id }, data: { caseManagerId: ctx.adminId, departureTime: "22:00", packageVariants: ["MALE", "CORE"] } });
    await placeSeedHealthDays(prisma, { ...george, departureTime: "22:00" });
    await addItem(prisma, george.itinerary.id, "Airport transfer, Kochi", at(george.startDate, "07:30"));
    await confirmAll(prisma, george.id, ctx.adminId, d(-50));
    const day = (n: number) => d(-40 + n - 1);
    await prisma.incident.createMany({
      data: [
        { tripId: george.id, kind: "LATE_TRANSFER", occurredOn: day(1), note: "Flight landed early; the driver arrived 30 minutes after (demo).", resolution: "RESOLVED", resolvedAt: day(1), loggedById: ctx.adminId, resolvedById: ctx.adminId },
        // A health matter: recorded as a referral and nothing more.
        { tripId: george.id, kind: "REFERRED_TO_MEDIVISION", occurredOn: day(4), resolution: "REFERRED", resolvedAt: day(4), loggedById: ctx.adminId, resolvedById: ctx.adminId },
      ],
    });
    await prisma.tripEvent.createMany({
      data: [
        { tripId: george.id, type: "ARRIVED", title: "Arrived in Kerala", at: at(day(1), "09:00"), visibleToTraveller: true },
        { tripId: george.id, type: "INCIDENT_RESOLVED", title: "Late transfer on day 1: resolved", at: at(day(1), "10:00") },
        { tripId: george.id, type: "HEALTH_DAY_DONE", title: "Health day 1 done", at: at(day(2), "17:00"), visibleToTraveller: true },
        { tripId: george.id, type: "CONSULTATION_DONE", title: "Results consultation done", at: at(day(4), "16:00"), visibleToTraveller: true },
        { tripId: george.id, type: "INCIDENT_RESOLVED", title: "Referred to MediVision on day 4", at: at(day(4), "17:00") },
        { tripId: george.id, type: "DEPARTED", title: "Left Kerala", at: at(day(7), "21:00"), visibleToTraveller: true },
      ],
    });
    await prisma.tripFeedback.create({ data: { tripId: george.id, clientId: george.clientId, score: 5, comment: "Everything ran to time and the team were kind (demo)." } });
  }

  // --- Hannah: direct traveller, in Kerala now, with an earlier trip's feedback --------
  if (await prisma.client.findUnique({ where: { email: "hannah.lee@example.com" }, select: { id: true } })) return;
  // Kerala's calendar, not UTC's: late in the UTC evening it is already tomorrow in Kochi, and "today" must match the portal.
  const k = (offset: number) => addDays(keralaDay(new Date()), offset);
  const hannah = await prisma.client.create({
    data: {
      name: "Hannah Lee (demo traveller)",
      email: "hannah.lee@example.com",
      phone: "+44 20 0000 0042",
      country: "United Kingdom",
      city: "Bristol",
      status: "CONFIRMED",
      sex: "FEMALE",
      ageBand: "50–59",
      relationshipManagerId: ctx.adminId,
      ...(ctx.passwordHash ? { passwordHash: ctx.passwordHash, passwordSetAt: new Date() } : {}),
    },
  });

  const now = await prisma.trip.create({
    data: {
      clientId: hannah.id,
      name: "Kochi health check and the coast",
      startDate: k(-2),
      endDate: k(4),
      arrivalTime: "08:00",
      departureTime: "21:00",
      packageVariants: ["FEMALE"],
      status: "IN_PROGRESS",
      caseManagerId: ctx.adminId,
      questionnaireCompletedAt: d(-10),
      itinerary: { create: { confirmedAt: d(-30) } },
      requirements: { create: { summary: "The health check, then the coast and food.", pace: "RELAXED", interests: ["coast", "food"] } },
    },
    include: { itinerary: true },
  });
  await placeSeedHealthDays(prisma, now);
  // Today: a pickup in the morning and a walk in the afternoon.
  await addItem(prisma, now.itinerary!.id, "Day car with driver", at(k(0), "08:30"));
  await addItem(prisma, now.itinerary!.id, "Kerala Home Cooking Workshop", at(k(0), "16:00"));
  await confirmAll(prisma, now.id, ctx.adminId, d(-20));
  await prisma.tripEvent.createMany({
    data: [
      { tripId: now.id, type: "TRIP_READY", title: "Everything is booked", at: d(-20), visibleToTraveller: true },
      { tripId: now.id, type: "ARRIVED", title: "Arrived in Kerala", at: at(k(-2), "09:30"), visibleToTraveller: true },
    ],
  });

  const earlier = await prisma.trip.create({
    data: {
      clientId: hannah.id,
      name: "First week in Kerala",
      startDate: d(-200),
      endDate: d(-194),
      status: "COMPLETED",
      caseManagerId: ctx.adminId,
      itinerary: { create: { confirmedAt: d(-230) } },
    },
  });
  await prisma.tripFeedback.create({
    data: {
      tripId: earlier.id,
      clientId: hannah.id,
      score: 5,
      comment: "Calm, well organised, and I always knew who to ask (demo).",
      gpResponse: "My GP read the English reports and kept a copy (demo).",
      consentVersion: FEEDBACK_CONSENT_VERSION,
      quoteConsentAt: d(-190),
      gpConsentAt: d(-190),
    },
  });
  console.log("  after the trip: George's finished trip (incidents, score), Hannah in Kerala now with earlier feedback to approve");
}
