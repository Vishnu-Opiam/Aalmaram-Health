import "server-only";
import type { IncidentKind, IncidentResolution, TripStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { conflict, notFound } from "@/lib/errors";
import { tripEventTitle } from "@/domain/bookings/ops";
import {
  dateTransitions,
  incidentNoteProblem,
  incidentSummaryLine,
  resolutionProblem,
  tripDayNumber,
} from "@/domain/trips/after-trip";
import { tripSummary } from "@/domain/trips/summary";
import { isWithinRange, keralaDay } from "@/domain/shared/dates";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { sendNextTripRequest } from "@/lib/services/notifications";
import { agencyInbox, type Staff } from "@/lib/services/operations";

/**
 * During and after the trip (AC8): the calendar's own status moves, logistics
 * incidents, "plan another trip" and the agency's summary. Feedback lives in
 * ./feedback.ts and the business report in ./business-report.ts.
 */

const DAY = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// AC8.1: the daily run moves trips by date
// ---------------------------------------------------------------------------

/** READY → IN_PROGRESS from the first day, IN_PROGRESS → COMPLETED after the last. Sends nothing. */
export async function advanceTripsByDate(now = new Date()) {
  const today = keralaDay(now);
  const trips = await prisma.trip.findMany({
    where: { status: { in: ["READY", "IN_PROGRESS"] }, startDate: { lte: today } },
    select: { id: true, status: true, startDate: true, endDate: true },
  });
  let started = 0;
  let completed = 0;
  for (const trip of trips) {
    let from: TripStatus = trip.status;
    for (const to of dateTransitions(trip, today)) {
      const moved = await prisma.$transaction(async (tx) => {
        const r = await tx.trip.updateMany({ where: { id: trip.id, status: from }, data: { status: to } });
        if (r.count === 0) return false;
        const type = to === "IN_PROGRESS" ? "TRIP_STARTED" : "TRIP_COMPLETED";
        await tx.tripEvent.create({ data: { tripId: trip.id, type, title: tripEventTitle[type](), visibleToTraveller: true } });
        return true;
      });
      // Someone moved it meanwhile (a milestone): leave it to them.
      if (!moved) break;
      await logActivity({ action: ACTIVITY_ACTIONS.TRIP_STATUS_CHANGED, entityType: "Trip", entityId: trip.id, actorLabel: "Daily run", metadata: { from, to, by: "date" } });
      if (to === "IN_PROGRESS") started += 1;
      else completed += 1;
      from = to;
    }
  }
  return { started, completed };
}

// ---------------------------------------------------------------------------
// AC8.3: incidents (logistics only)
// ---------------------------------------------------------------------------

const INCIDENT_STAGES: TripStatus[] = ["READY", "IN_PROGRESS", "COMPLETED"];

export async function logIncident(
  tripId: string,
  input: { kind: IncidentKind; occurredOn: Date; note: string | null },
  actor: Staff,
) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true, startDate: true, endDate: true } });
  if (!trip) throw notFound("That trip");
  if (!INCIDENT_STAGES.includes(trip.status)) throw conflict("Incidents are logged once everything is booked.");
  if (!isWithinRange(input.occurredOn, trip.startDate, trip.endDate)) throw conflict("Choose a day within the trip.");
  const note = input.note?.trim() || null;
  const problem = incidentNoteProblem(input.kind, note);
  if (problem) throw conflict(problem);

  const incident = await prisma.$transaction(async (tx) => {
    const created = await tx.incident.create({
      data: { tripId, kind: input.kind, occurredOn: input.occurredOn, note, loggedById: actor.id },
      select: { id: true },
    });
    const summary = incidentSummaryLine({ kind: input.kind, resolution: null, day: tripDayNumber(trip.startDate, input.occurredOn) });
    await tx.tripEvent.create({ data: { tripId, type: "INCIDENT_LOGGED", title: tripEventTitle.INCIDENT_LOGGED(summary), actorUserId: actor.id } });
    return created;
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.INCIDENT_LOGGED,
    entityType: "Trip",
    entityId: tripId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { incidentId: incident.id, kind: input.kind },
  });
  return incident;
}

export async function resolveIncident(incidentId: string, tripId: string, resolution: IncidentResolution, actor: Staff, now = new Date()) {
  const incident = await prisma.incident.findFirst({
    where: { id: incidentId, tripId },
    select: { kind: true, occurredOn: true, resolution: true, trip: { select: { startDate: true } } },
  });
  if (!incident) throw notFound("That incident");
  if (incident.resolution) throw conflict("This incident is already closed.");
  const problem = resolutionProblem(incident.kind, resolution);
  if (problem) throw conflict(problem);

  await prisma.$transaction(async (tx) => {
    const r = await tx.incident.updateMany({ where: { id: incidentId, resolution: null }, data: { resolution, resolvedAt: now, resolvedById: actor.id } });
    if (r.count === 0) throw conflict("This incident changed meanwhile. Reload and try again.");
    const summary = incidentSummaryLine({ kind: incident.kind, resolution, day: tripDayNumber(incident.trip.startDate, incident.occurredOn) });
    await tx.tripEvent.create({ data: { tripId, type: "INCIDENT_RESOLVED", title: tripEventTitle.INCIDENT_RESOLVED(summary), actorUserId: actor.id } });
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.INCIDENT_RESOLVED,
    entityType: "Trip",
    entityId: tripId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { incidentId, resolution },
  });
}

/** The admin trip page's incident list. INTERNAL (includes the staff note). */
export function listIncidents(tripId: string) {
  return prisma.incident.findMany({
    where: { tripId },
    orderBy: [{ occurredOn: "asc" }, { createdAt: "asc" }],
    select: { id: true, kind: true, occurredOn: true, note: true, resolution: true, resolvedAt: true, createdAt: true },
  });
}

// ---------------------------------------------------------------------------
// AC8.6: plan another trip
// ---------------------------------------------------------------------------

/**
 * A traveller asks to travel again. An agency's traveller is the agency's
 * client: the agency hears, and we do nothing else. A direct traveller gets a
 * person: one open staff task, never an automated email.
 */
export async function requestNextTrip(client: { id: string; name: string }, tripId: string, now = new Date()) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, clientId: client.id },
    select: { id: true, name: true, agencyId: true, caseManagerId: true, client: { select: { relationshipManagerId: true } } },
  });
  if (!trip) throw notFound("That trip");

  if (trip.agencyId) {
    const to = await agencyInbox(trip.agencyId);
    if (!to) throw conflict("We couldn't reach your travel agency just now. Please contact them directly.");
    await sendNextTripRequest({ to, travellerName: client.name, tripName: trip.name, link: `${env().APP_URL.replace(/\/$/, "")}/agency/travellers/${client.id}` });
    await logActivity({ action: ACTIVITY_ACTIONS.TASK_CREATED, entityType: "Trip", entityId: trip.id, actorLabel: client.name, metadata: { kind: "PLAN_NEXT_TRIP", agencyId: trip.agencyId } });
    return { routedTo: "agency" as const };
  }

  const open = await prisma.task.count({ where: { kind: "PLAN_NEXT_TRIP", doneAt: null, trip: { clientId: client.id } } });
  if (open === 0) {
    const task = await prisma.task.create({
      data: {
        tripId: trip.id,
        kind: "PLAN_NEXT_TRIP",
        assigneeId: trip.client.relationshipManagerId ?? trip.caseManagerId,
        dueAt: new Date(now.getTime() + 2 * DAY),
      },
      select: { id: true },
    });
    await logActivity({ action: ACTIVITY_ACTIONS.TASK_CREATED, entityType: "Trip", entityId: trip.id, actorLabel: client.name, metadata: { kind: "PLAN_NEXT_TRIP", taskId: task.id } });
  }
  return { routedTo: "team" as const };
}

// ---------------------------------------------------------------------------
// AC8.4: the agency's trip summary
// ---------------------------------------------------------------------------

/** Explicit selects only: titles, statuses, enums and dates. Null for another agency's trip or one not finished. */
export async function loadAgencyTripSummary(tripId: string, agencyId: string) {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, agencyId, status: "COMPLETED" },
    select: {
      name: true,
      travellers: true,
      startDate: true,
      endDate: true,
      client: { select: { name: true } },
      supplierLines: { select: { name: true } },
      incidents: { select: { kind: true, resolution: true, occurredOn: true } },
      feedback: { select: { score: true } },
      events: {
        where: { visibleToAgency: true, type: { in: ["ARRIVED", "HEALTH_DAY_DONE", "CONSULTATION_DONE", "DEPARTED", "TRIP_STARTED", "TRIP_COMPLETED"] } },
        select: { title: true, at: true },
      },
      itinerary: { select: { items: { select: { startsAt: true, customTitle: true, component: { select: { name: true } }, booking: { select: { status: true } } } } } },
    },
  });
  if (!trip) return null;
  return tripSummary({
    tripName: trip.name,
    travellerName: trip.client.name,
    travellers: trip.travellers,
    startDate: trip.startDate,
    endDate: trip.endDate,
    items: (trip.itinerary?.items ?? []).map((i) => ({ title: i.customTitle?.trim() || i.component.name, startsAt: i.startsAt, booking: i.booking?.status ?? null })),
    agencyLines: trip.supplierLines.map((l) => l.name),
    incidents: trip.incidents,
    milestones: trip.events,
    feedbackScore: trip.feedback?.score ?? null,
  });
}
