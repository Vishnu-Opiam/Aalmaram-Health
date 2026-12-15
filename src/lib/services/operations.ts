import "server-only";
import type { BookingStatus, Prisma, TripEventType, TripStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { conflict, notFound } from "@/lib/errors";
import { generateStructured } from "@/lib/ai";
import * as bookingPrompt from "@/lib/ai/prompts/booking-request";
import { findMedicalClaims } from "@/domain/ai/safety";
import { assertBookingTransition } from "@/domain/bookings/status";
import {
  allBooked,
  bookingBlocker,
  bookingDueBy,
  bookingProgressLabel,
  isOpenBooking,
  isOverdue,
  LIVE_STAGES,
  milestoneStatus,
  tripEventTitle,
  type Milestone,
} from "@/domain/bookings/ops";
import { assertTransition } from "@/domain/trips/status";
import { blockDay, formatTime } from "@/domain/trips/blocks";
import { formatLongDate, keralaDay, toDateInputValue } from "@/domain/shared/dates";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { depositState } from "@/lib/services/billing";
import { sendItemReplacingNotice, sendTripReadyNotice, sendVendorBookingRequest } from "@/lib/services/notifications";
import { listTravelDocuments } from "./files";

/**
 * Booking and operations (AC5): from an approved, paid trip to every vendor
 * confirmed, and the live timeline an agency follows. Staff only, except the
 * agency projection at the bottom (`loadAgencyTripOps`), which selects
 * explicitly and never returns internal fields.
 */

export type Staff = { id: string; name: string };

/** Trip stages in which bookings may still change. */
const BOOKABLE: TripStatus[] = ["BOOKING", "READY", "IN_PROGRESS"];

const HOUR = 60 * 60 * 1000;

function audit(actor: Staff) {
  return { actorUserId: actor.id, actorLabel: actor.name };
}

function itemTitle(item: { customTitle: string | null; component: { name: string } }) {
  return item.customTitle ?? item.component.name;
}

async function event(
  db: Prisma.TransactionClient | typeof prisma,
  tripId: string,
  type: TripEventType,
  title: string,
  actor: Staff | null,
  opts: { traveller?: boolean } = {},
) {
  await db.tripEvent.create({ data: { tripId, type, title, actorUserId: actor?.id ?? null, visibleToTraveller: opts.traveller ?? false } });
}

/** Where an agency hears about its trips: its reply-to address, else its first active owner. */
export async function agencyInbox(agencyId: string): Promise<string | null> {
  const agency = await prisma.agency.findUnique({
    where: { id: agencyId },
    select: { replyToEmail: true, users: { where: { role: "OWNER", status: "ACTIVE" }, orderBy: { createdAt: "asc" }, take: 1, select: { email: true } } },
  });
  return agency?.replyToEmail ?? agency?.users[0]?.email ?? null;
}

// ---------------------------------------------------------------------------
// Case manager (AC5.6) and questionnaire (AC5.9)
// ---------------------------------------------------------------------------

export async function assignCaseManager(tripId: string, input: { caseManagerId: string; assistantIds: string[] }, actor: Staff) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true, caseManagerId: true } });
  if (!trip) throw notFound("That trip");
  if (trip.status === "COMPLETED" || trip.status === "CANCELLED") throw conflict("This trip is closed.");

  const assistantIds = [...new Set(input.assistantIds)].filter((id) => id !== input.caseManagerId);
  const ids = [input.caseManagerId, ...assistantIds];
  const staff = await prisma.user.findMany({ where: { id: { in: ids }, status: "ACTIVE" }, select: { id: true, name: true } });
  if (staff.length !== ids.length) throw conflict("Choose active team members.");
  const manager = staff.find((s) => s.id === input.caseManagerId)!;

  await prisma.$transaction(async (tx) => {
    await tx.trip.update({
      where: { id: tripId },
      data: { caseManagerId: manager.id, assistants: { set: assistantIds.map((id) => ({ id })) } },
    });
    if (trip.caseManagerId !== manager.id) {
      await event(tx, tripId, "CASE_MANAGER_ASSIGNED", tripEventTitle.CASE_MANAGER_ASSIGNED(manager.name), actor, { traveller: true });
    }
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.CASE_MANAGER_ASSIGNED,
    entityType: "Trip",
    entityId: tripId,
    ...audit(actor),
    metadata: { caseManagerId: manager.id, assistants: assistantIds.length },
  });
}

export async function setQuestionnaireComplete(tripId: string, done: boolean, actor: Staff) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { questionnaireCompletedAt: true, status: true } });
  if (!trip) throw notFound("That trip");
  if (trip.status === "CANCELLED") throw conflict("This trip is cancelled.");
  if (done === (trip.questionnaireCompletedAt !== null)) return;
  await prisma.$transaction(async (tx) => {
    await tx.trip.update({ where: { id: tripId }, data: { questionnaireCompletedAt: done ? new Date() : null } });
    if (done) await event(tx, tripId, "QUESTIONNAIRE_COMPLETE", tripEventTitle.QUESTIONNAIRE_COMPLETE(), actor, { traveller: true });
  });
  await logActivity({ action: ACTIVITY_ACTIONS.QUESTIONNAIRE_SET, entityType: "Trip", entityId: tripId, ...audit(actor), metadata: { done } });
}

// ---------------------------------------------------------------------------
// Booking creation (AC5.2)
// ---------------------------------------------------------------------------

/**
 * Moves an approved trip into BOOKING and creates one booking per item in the
 * plan. The agency's own suppliers live in their own table and are never
 * booked by us.
 *
 * Runs by itself when the deposit is recorded (billing), or when staff press
 * the button after an admin waived the deposit.
 */
export async function startBooking(tripId: string, actor: Staff, now = new Date()) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: {
      status: true,
      caseManagerId: true,
      itinerary: {
        select: {
          confirmedAt: true,
          items: {
            select: {
              id: true,
              startsAt: true,
              booking: { select: { id: true } },
              component: { select: { vendor: { select: { id: true, cancellationTerms: true, freeCancellationHours: true, lateCancellationChargePercent: true } } } },
            },
          },
        },
      },
    },
  });
  if (!trip) throw notFound("That trip");
  const items = trip.itinerary?.items ?? [];
  const blocker = bookingBlocker({
    status: trip.status,
    caseManagerId: trip.caseManagerId,
    confirmed: trip.itinerary?.confirmedAt != null,
    items: items.length,
    deposit: await depositState(tripId),
  });
  if (blocker) throw conflict(blocker);
  assertTransition(trip.status, "BOOKING");

  const created = await prisma.$transaction(async (tx) => {
    const moved = await tx.trip.updateMany({ where: { id: tripId, status: "AWAITING_PAYMENT" }, data: { status: "BOOKING" } });
    if (moved.count === 0) throw conflict("This trip changed meanwhile. Reload and try again.");
    let count = 0;
    for (const item of items) {
      // Rows recorded before AC5 (by hand on the block) are kept as they are.
      if (item.booking) continue;
      const vendor = item.component.vendor;
      await tx.booking.create({
        data: {
          itineraryItemId: item.id,
          dueBy: bookingDueBy(item.startsAt, now),
          cancellationTermsSnapshot: {
            vendorId: vendor.id,
            terms: vendor.cancellationTerms,
            freeCancellationHours: vendor.freeCancellationHours,
            lateCancellationChargePercent: vendor.lateCancellationChargePercent,
            copiedAt: now.toISOString(),
          },
          events: { create: { type: "CREATED", actorUserId: actor.id } },
        },
      });
      count += 1;
    }
    await event(tx, tripId, "BOOKING_STARTED", tripEventTitle.BOOKING_STARTED(), actor, { traveller: true });
    return count;
  });

  await logActivity({ action: ACTIVITY_ACTIONS.BOOKINGS_CREATED, entityType: "Trip", entityId: tripId, ...audit(actor), metadata: { bookings: created } });
  await logActivity({
    action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED,
    entityType: "Trip",
    entityId: tripId,
    ...audit(actor),
    metadata: { from: "AWAITING_PAYMENT", to: "BOOKING" },
  });
  return { created };
}

// ---------------------------------------------------------------------------
// Vendor requests (AC5.3)
// ---------------------------------------------------------------------------

const bookingSelect = {
  id: true,
  status: true,
  dueBy: true,
  itineraryItem: {
    select: {
      id: true,
      startsAt: true,
      customTitle: true,
      branch: { select: { name: true } },
      component: { select: { name: true, durationMinutes: true, vendor: { select: { id: true, name: true, email: true, bookingEmail: true } } } },
      itinerary: {
        select: {
          trip: {
            select: {
              id: true,
              name: true,
              status: true,
              travellers: true,
              agencyId: true,
              caseManagerId: true,
              client: { select: { name: true, email: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.BookingSelect;

async function loadBooking(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: bookingSelect });
  if (!booking) throw notFound("That booking");
  return booking;
}

function requestFacts(b: Awaited<ReturnType<typeof loadBooking>>): bookingPrompt.BookingRequestFacts {
  const item = b.itineraryItem;
  return {
    vendorName: item.component.vendor.name,
    place: item.branch?.name ?? null,
    item: itemTitle(item),
    date: formatLongDate(item.startsAt),
    time: formatTime(item.startsAt),
    durationMinutes: item.component.durationMinutes,
    guests: item.itinerary.trip.travellers,
  };
}

/** AI drafts the request; a person reviews and sends it. Nothing is sent here. */
export async function draftBookingRequest(bookingId: string, actor: Staff) {
  const b = await loadBooking(bookingId);
  if (!isOpenBooking(b.status)) throw conflict("This booking is already settled.");
  const facts = requestFacts(b);
  const fallback = bookingPrompt.templateDraft(facts);

  const { data } = await generateStructured({
    task: "BOOKING_REQUEST",
    schema: bookingPrompt.bookingRequestSchema,
    system: bookingPrompt.SYSTEM,
    prompt: bookingPrompt.buildPrompt(facts),
    promptVersion: bookingPrompt.PROMPT_VERSION,
    model: "fast",
    fake: () => fallback,
    logOutput: (d) => ({ subjectLength: d.subject.length, bodyLength: d.body.length }),
    entity: { type: "Booking", id: b.id },
    actorUserId: actor.id,
  });
  // A draft without the guest placeholder, or with health wording, is replaced by the template.
  const usable = data.body.includes(bookingPrompt.GUEST_PLACEHOLDER) && findMedicalClaims(`${data.subject}\n${data.body}`).length === 0;
  const draft = usable ? data : fallback;

  await prisma.booking.update({
    where: { id: b.id },
    data: { requestSubject: draft.subject, requestBody: draft.body, events: { create: { type: "DRAFTED", actorUserId: actor.id } } },
  });
  return draft;
}

/** Sends the reviewed request to the vendor's booking address and marks the booking requested. */
export async function sendBookingRequest(bookingId: string, input: { subject: string; body: string }, actor: Staff, now = new Date()) {
  const b = await loadBooking(bookingId);
  const trip = b.itineraryItem.itinerary.trip;
  if (!BOOKABLE.includes(trip.status)) throw conflict("Booking starts once the trip is paid.");
  assertBookingTransition(b.status, "REQUESTED");
  const vendor = b.itineraryItem.component.vendor;
  const to = vendor.bookingEmail ?? vendor.email;
  if (!to) throw conflict(`Add a booking email for ${vendor.name} first (on the vendor's page).`);

  const fill = (text: string) => text.replaceAll(bookingPrompt.GUEST_PLACEHOLDER, trip.client.name);
  const subject = fill(input.subject);
  const body = fill(input.body);
  if (findMedicalClaims(`${subject}\n${body}`).length > 0) throw conflict("Remove the medical wording before sending.");

  // Send first: if delivery fails nothing is recorded, so the booking never claims a request that did not go.
  const delivered = await sendVendorBookingRequest({ to, subject, body });
  if (!delivered) throw conflict("The email could not be sent. Nothing was recorded; please try again.");

  await prisma.booking.update({
    where: { id: b.id },
    data: {
      status: "REQUESTED",
      requestSubject: input.subject,
      requestBody: input.body,
      sentAt: now,
      bookedByUserId: actor.id,
      // A fresh request after a decline gets a fresh deadline.
      ...(b.status === "DECLINED" ? { dueBy: bookingDueBy(b.itineraryItem.startsAt, now), overdueFlaggedAt: null } : {}),
      events: { create: { type: "SENT", actorUserId: actor.id } },
    },
  });
  await logActivity({ action: ACTIVITY_ACTIONS.BOOKING_EVENT, entityType: "Booking", entityId: b.id, ...audit(actor), metadata: { type: "SENT", from: b.status } });
}

// ---------------------------------------------------------------------------
// Vendor replies (AC5.4) and READY (AC5.8)
// ---------------------------------------------------------------------------

export type ReplyInput = {
  outcome: "CONFIRMED" | "DECLINED" | "REQUESTED" | "CANCELLED" | "NOTE";
  reference?: string | null;
  note?: string | null;
};

const EVENT_FOR: Record<Exclude<ReplyInput["outcome"], "NOTE">, "CONFIRMED" | "DECLINED" | "SENT" | "CANCELLED"> = {
  CONFIRMED: "CONFIRMED",
  DECLINED: "DECLINED",
  REQUESTED: "SENT",
  CANCELLED: "CANCELLED",
};

/**
 * Records what a vendor said (or a change staff made by hand). A decline opens
 * a task for the case manager and tells the agency we are finding an
 * alternative; the last confirmation makes the trip READY.
 */
export async function recordBookingOutcome(bookingId: string, input: ReplyInput, actor: Staff, now = new Date()) {
  const b = await loadBooking(bookingId);
  const trip = b.itineraryItem.itinerary.trip;
  if (!BOOKABLE.includes(trip.status)) throw conflict("Booking starts once the trip is paid.");
  const title = itemTitle(b.itineraryItem);

  if (input.outcome === "NOTE") {
    if (!input.note) throw conflict("Write what the vendor said.");
    await prisma.bookingEvent.create({ data: { bookingId: b.id, type: "VENDOR_REPLIED", note: input.note, actorUserId: actor.id } });
    return { ready: false };
  }

  const to: BookingStatus = input.outcome;
  if (b.status === to) throw conflict(`This booking is already ${to.toLowerCase()}.`);
  assertBookingTransition(b.status, to);

  const ready = await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: b.id },
      data: {
        status: to,
        ...(to === "CONFIRMED" ? { vendorReference: input.reference || null } : {}),
        ...(to === "REQUESTED" ? { sentAt: now, bookedByUserId: actor.id, overdueFlaggedAt: null } : {}),
        events: { create: { type: EVENT_FOR[input.outcome as keyof typeof EVENT_FOR], note: input.note || null, actorUserId: actor.id } },
      },
    });
    if (to === "CONFIRMED" || to === "CANCELLED") {
      await tx.task.updateMany({ where: { bookingId: b.id, doneAt: null }, data: { doneAt: now } });
    }
    if (to === "CONFIRMED") await event(tx, trip.id, "ITEM_CONFIRMED", tripEventTitle.ITEM_CONFIRMED(title), actor);
    if (to === "DECLINED") {
      await tx.task.create({
        data: { tripId: trip.id, bookingId: b.id, assigneeId: trip.caseManagerId, kind: "REPLACE_ITEM", dueAt: new Date(now.getTime() + 24 * HOUR) },
      });
      await event(tx, trip.id, "ITEM_REPLACING", tripEventTitle.ITEM_REPLACING(title), actor);
    }

    if (trip.status !== "BOOKING" || (to !== "CONFIRMED" && to !== "CANCELLED")) return false;
    const statuses = await tx.booking.findMany({ where: { itineraryItem: { itinerary: { tripId: trip.id } } }, select: { status: true } });
    if (!allBooked(statuses.map((s) => s.status))) return false;
    const moved = await tx.trip.updateMany({ where: { id: trip.id, status: "BOOKING" }, data: { status: "READY" } });
    if (moved.count === 0) return false;
    await event(tx, trip.id, "TRIP_READY", tripEventTitle.TRIP_READY(), actor, { traveller: true });
    return true;
  });

  await logActivity({ action: ACTIVITY_ACTIONS.BOOKING_STATUS_CHANGED, entityType: "Booking", entityId: b.id, ...audit(actor), metadata: { from: b.status, to } });
  if (to === "DECLINED") {
    await logActivity({ action: ACTIVITY_ACTIONS.TASK_CREATED, entityType: "Trip", entityId: trip.id, ...audit(actor), metadata: { kind: "REPLACE_ITEM", bookingId: b.id } });
  }

  const appUrl = env().APP_URL;
  const inbox = trip.agencyId ? await agencyInbox(trip.agencyId) : null;
  if (to === "DECLINED" && inbox) {
    await sendItemReplacingNotice({ to: inbox, tripName: trip.name, itemTitle: title, link: `${appUrl}/agency/trips/${trip.id}` });
  }
  if (ready) {
    await logActivity({ action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED, entityType: "Trip", entityId: trip.id, ...audit(actor), metadata: { from: "BOOKING", to: "READY" } });
    // shortcut: an agency's traveller hears from the agency for now; branded traveller emails come with AC7.
    const notice = trip.agencyId
      ? inbox && { to: inbox, link: `${appUrl}/agency/trips/${trip.id}` }
      : { to: trip.client.email, link: `${appUrl}/trip` };
    if (notice) await sendTripReadyNotice({ ...notice, tripName: trip.name });
  }
  return { ready };
}

/** The booking control on a block (staff record an answer by hand). */
export async function setBookingStatusForItem(itemId: string, status: BookingStatus, actor: Staff) {
  const booking = await prisma.booking.findUnique({ where: { itineraryItemId: itemId }, select: { id: true } });
  if (!booking) throw conflict("Bookings are created when booking starts on the trip.");
  if (status === "PENDING") throw conflict("A booking cannot go back to not requested.");
  const result = await recordBookingOutcome(booking.id, { outcome: status }, actor);
  const trip = await prisma.itineraryItem.findUniqueOrThrow({ where: { id: itemId }, select: { itinerary: { select: { tripId: true } } } });
  return { tripId: trip.itinerary.tripId, ...result };
}

// ---------------------------------------------------------------------------
// In-trip milestones and tasks
// ---------------------------------------------------------------------------

export async function recordMilestone(tripId: string, milestone: Milestone, healthDay: number | null, actor: Staff) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true } });
  if (!trip) throw notFound("That trip");
  if (trip.status !== "READY" && trip.status !== "IN_PROGRESS") throw conflict("Milestones are recorded once everything is booked.");
  if (milestone === "HEALTH_DAY_DONE" && (healthDay === null || healthDay < 1 || healthDay > 3)) throw conflict("Choose health day 1, 2 or 3.");
  const next = milestoneStatus(milestone, trip.status);
  if (next) assertTransition(trip.status, next);
  const title = milestone === "HEALTH_DAY_DONE" ? tripEventTitle.HEALTH_DAY_DONE(healthDay!) : tripEventTitle[milestone]();

  await prisma.$transaction(async (tx) => {
    if (next) {
      const moved = await tx.trip.updateMany({ where: { id: tripId, status: trip.status }, data: { status: next } });
      if (moved.count === 0) throw conflict("This trip changed meanwhile. Reload and try again.");
    }
    await event(tx, tripId, milestone, title, actor, { traveller: true });
  });
  if (next) {
    await logActivity({ action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED, entityType: "Trip", entityId: tripId, ...audit(actor), metadata: { from: trip.status, to: next } });
  }
}

export async function completeTask(taskId: string, actor: Staff) {
  const done = await prisma.task.updateMany({ where: { id: taskId, doneAt: null }, data: { doneAt: new Date() } });
  if (done.count === 0) throw notFound("That open task");
  await logActivity({ action: ACTIVITY_ACTIONS.TASK_DONE, entityType: "Task", entityId: taskId, ...audit(actor) });
}

// ---------------------------------------------------------------------------
// Daily run (AC5.5): flags only
// ---------------------------------------------------------------------------

/** Flags open bookings past their due time once, with a follow-up task for the case manager. Sends nothing. */
export async function flagOverdueBookings(now = new Date()) {
  const due = await prisma.booking.findMany({
    where: {
      status: { in: ["PENDING", "REQUESTED", "DECLINED"] },
      dueBy: { lt: now },
      overdueFlaggedAt: null,
      itineraryItem: { itinerary: { trip: { status: { in: BOOKABLE } } } },
    },
    select: { id: true, itineraryItem: { select: { itinerary: { select: { trip: { select: { id: true, caseManagerId: true } } } } } } },
  });
  for (const b of due) {
    const trip = b.itineraryItem.itinerary.trip;
    await prisma.$transaction([
      prisma.booking.update({ where: { id: b.id }, data: { overdueFlaggedAt: now, events: { create: { type: "OVERDUE" } } } }),
      prisma.task.create({ data: { tripId: trip.id, bookingId: b.id, assigneeId: trip.caseManagerId, kind: "FOLLOW_UP_BOOKING", dueAt: now } }),
    ]);
  }
  return { flagged: due.length };
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/** `/admin/ops` (AC5.5). */
export async function loadOpsBoard(now = new Date(), opts: { mine?: string } = {}) {
  const today = toDateInputValue(keralaDay(now));
  const dayStart = new Date(`${today}T00:00:00.000Z`);
  const dayEnd = new Date(dayStart.getTime() + 24 * HOUR);

  const [trips, openBookings, tasks, appointments] = await Promise.all([
    prisma.trip.findMany({
      where: { status: { in: LIVE_STAGES } },
      orderBy: { startDate: "asc" },
      take: 200,
      select: {
        id: true,
        name: true,
        status: true,
        startDate: true,
        endDate: true,
        questionnaireCompletedAt: true,
        client: { select: { name: true } },
        agency: { select: { name: true } },
        caseManager: { select: { name: true } },
      },
    }),
    prisma.booking.findMany({
      where: { status: { in: ["PENDING", "REQUESTED", "DECLINED"] }, dueBy: { lt: now }, itineraryItem: { itinerary: { trip: { status: { in: BOOKABLE } } } } },
      orderBy: { dueBy: "asc" },
      take: 100,
      select: {
        id: true,
        status: true,
        dueBy: true,
        itineraryItem: {
          select: {
            startsAt: true,
            customTitle: true,
            component: { select: { name: true, vendor: { select: { name: true } } } },
            itinerary: { select: { trip: { select: { id: true, name: true, caseManager: { select: { name: true } } } } } },
          },
        },
      },
    }),
    prisma.task.findMany({
      where: { doneAt: null },
      orderBy: { dueAt: "asc" },
      take: 200,
      select: {
        id: true,
        kind: true,
        dueAt: true,
        assignee: { select: { id: true, name: true } },
        trip: { select: { id: true, name: true } },
        booking: { select: { itineraryItem: { select: { customTitle: true, component: { select: { name: true } } } } } },
      },
    }),
    // AC8.2: everything happening today across travellers (health-day appointments marked).
    prisma.itineraryItem.findMany({
      where: {
        startsAt: { gte: dayStart, lt: dayEnd },
        itinerary: {
          trip: {
            status: { in: ["BOOKING", "READY", "IN_PROGRESS"] },
            ...(opts.mine ? { OR: [{ caseManagerId: opts.mine }, { assistants: { some: { id: opts.mine } } }] } : {}),
          },
        },
      },
      orderBy: { startsAt: "asc" },
      take: 300,
      select: {
        id: true,
        startsAt: true,
        customTitle: true,
        source: true,
        component: { select: { name: true, kind: true } },
        branch: { select: { name: true } },
        booking: { select: { status: true } },
        itinerary: {
          select: { trip: { select: { id: true, caseManager: { select: { name: true } }, client: { select: { name: true, phone: true } } } } },
        },
      },
    }),
  ]);

  return {
    date: today,
    stages: LIVE_STAGES.map((status) => ({ status, trips: trips.filter((t) => t.status === status) })),
    overdue: openBookings.filter((b) => isOverdue(b, now)).map((b) => ({
      id: b.id,
      status: b.status,
      dueBy: b.dueBy!,
      title: itemTitle(b.itineraryItem),
      vendor: b.itineraryItem.component.vendor.name,
      day: blockDay(b.itineraryItem.startsAt),
      trip: b.itineraryItem.itinerary.trip,
    })),
    tasks: tasks.map((t) => ({
      id: t.id,
      kind: t.kind,
      dueAt: t.dueAt,
      overdue: t.dueAt < now,
      assignee: t.assignee,
      trip: t.trip,
      item: t.booking ? itemTitle(t.booking.itineraryItem) : null,
    })),
    today: appointments.map((a) => ({
      id: a.id,
      time: formatTime(a.startsAt),
      title: itemTitle(a),
      place: a.branch?.name ?? null,
      health: a.source === "PACKAGE",
      pickup: a.component.kind === "TRANSFER",
      booking: a.booking?.status ?? null,
      trip: a.itinerary.trip,
    })),
  };
}

/** The operations panel on the admin trip page. INTERNAL. */
export async function loadStaffTripOps(tripId: string) {
  const [trip, staff, bookings, events, tasks] = await Promise.all([
    prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        status: true,
        caseManagerId: true,
        questionnaireCompletedAt: true,
        assistants: { select: { id: true } },
        itinerary: { select: { confirmedAt: true, _count: { select: { items: true } } } },
      },
    }),
    prisma.user.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.booking.findMany({
      where: { itineraryItem: { itinerary: { tripId } } },
      orderBy: { itineraryItem: { startsAt: "asc" } },
      select: {
        id: true,
        status: true,
        dueBy: true,
        sentAt: true,
        vendorReference: true,
        requestSubject: true,
        requestBody: true,
        itineraryItem: {
          select: {
            startsAt: true,
            customTitle: true,
            component: { select: { name: true, vendor: { select: { id: true, name: true, email: true, bookingEmail: true } } } },
          },
        },
        events: { orderBy: { at: "desc" }, take: 5, select: { id: true, type: true, note: true, at: true } },
      },
    }),
    prisma.tripEvent.findMany({ where: { tripId }, orderBy: { at: "desc" }, take: 50, select: { id: true, title: true, at: true } }),
    prisma.task.findMany({
      where: { tripId, doneAt: null },
      orderBy: { dueAt: "asc" },
      select: { id: true, kind: true, dueAt: true, assignee: { select: { name: true } } },
    }),
  ]);
  if (!trip) return null;
  const files = bookings.length
    ? await prisma.storedFile.findMany({
        where: { ownerType: "Booking", ownerId: { in: bookings.map((b) => b.id) } },
        orderBy: { createdAt: "desc" },
        select: { id: true, ownerId: true, fileName: true },
      })
    : [];
  return {
    ...trip,
    blocker: bookingBlocker({
      status: trip.status,
      caseManagerId: trip.caseManagerId,
      confirmed: trip.itinerary?.confirmedAt != null,
      items: trip.itinerary?._count.items ?? 0,
      deposit: await depositState(tripId),
    }),
    staff,
    bookings: bookings.map((b) => ({
      ...b,
      title: itemTitle(b.itineraryItem),
      day: blockDay(b.itineraryItem.startsAt),
      time: formatTime(b.itineraryItem.startsAt),
      vendor: b.itineraryItem.component.vendor,
      files: files.filter((f) => f.ownerId === b.id),
    })),
    events,
    tasks,
    documents: await listTravelDocuments(tripId),
  };
}

/**
 * What an agency sees of operations on its trip (AC5.6, AC5.7): its contact,
 * booking progress per item, the timeline and the questionnaire flag. Explicit
 * selects only: no vendor references, notes, requests, tasks or files.
 */
export async function loadAgencyTripOps(tripId: string, agencyId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, agencyId },
    select: {
      status: true,
      questionnaireCompletedAt: true,
      caseManager: { select: { name: true, email: true } },
      invoices: { where: { agencyId, kind: "INVOICE", status: { not: "VOID" } }, orderBy: { issuedAt: "desc" }, take: 1, select: { id: true, number: true, status: true } },
      events: { where: { visibleToAgency: true }, orderBy: { at: "desc" }, take: 50, select: { id: true, title: true, at: true } },
      itinerary: {
        select: {
          items: {
            orderBy: { startsAt: "asc" },
            select: { id: true, startsAt: true, customTitle: true, component: { select: { name: true } }, booking: { select: { status: true } } },
          },
        },
      },
    },
  });
  if (!trip) return null;
  return {
    status: trip.status,
    questionnaireCompletedAt: trip.questionnaireCompletedAt,
    questionnaireUrl: env().MEDIVISION_QUESTIONNAIRE_URL ?? null,
    contact: trip.caseManager,
    invoice: trip.invoices[0] ?? null,
    timeline: trip.events,
    bookings: (trip.itinerary?.items ?? [])
      .filter((i) => i.booking)
      .map((i) => ({ id: i.id, title: itemTitle(i), day: blockDay(i.startsAt), progress: bookingProgressLabel(i.booking!.status) })),
  };
}
