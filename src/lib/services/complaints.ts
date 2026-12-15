import "server-only";
import type { ComplaintSource, ComplaintStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { conflict, notFound, validation } from "@/lib/errors";
import { keralaDay } from "@/domain/shared/dates";
import { canMoveComplaint, complaintTextProblem, seriousFindingsComplete } from "@/domain/trips/complaints";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import type { Staff } from "@/lib/services/operations";

/**
 * Complaints (AC9.5) and the serious-findings checklist (AC9.4). Complaint text
 * is never logged: the audit trail keeps ids and status names. The checklist
 * has no text at all and stays in admin.
 */

// ---------------------------------------------------------------------------
// AC9.5: complaints
// ---------------------------------------------------------------------------

export async function openComplaint(
  tripId: string,
  input: { raisedBy: ComplaintSource; summary: string; ownerId: string; responseDueOn: Date },
  actor: Staff,
  now = new Date(),
) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { id: true } });
  if (!trip) throw notFound("That trip");
  const problem = complaintTextProblem(input.summary);
  if (problem) throw conflict(problem);
  if (input.responseDueOn.getTime() < keralaDay(now).getTime()) throw validation("The response date cannot be in the past.", { responseDueOn: ["Choose today or later."] });
  const owner = await prisma.user.findFirst({ where: { id: input.ownerId, status: "ACTIVE" }, select: { id: true } });
  if (!owner) throw validation("Choose who owns this complaint.", { ownerId: ["Choose a member of staff."] });

  const complaint = await prisma.complaint.create({
    data: { tripId, ...input, createdById: actor.id },
    select: { id: true },
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.COMPLAINT_OPENED,
    entityType: "Trip",
    entityId: tripId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { complaintId: complaint.id, raisedBy: input.raisedBy, ownerId: input.ownerId },
  });
  return complaint;
}

/** Moves a complaint on. Leaving OPEN needs a response; closing a responded one may add to it. */
export async function updateComplaint(
  complaintId: string,
  tripId: string,
  input: { status: ComplaintStatus; response: string | null },
  actor: Staff,
  now = new Date(),
) {
  const c = await prisma.complaint.findFirst({ where: { id: complaintId, tripId }, select: { status: true, response: true } });
  if (!c) throw notFound("That complaint");
  if (!canMoveComplaint(c.status, input.status)) throw conflict("This complaint has already moved on. Reload the page.");
  const response = input.response ?? c.response;
  if (!response) throw validation("Write the response the agency will read.", { response: ["Write what we did or said."] });
  const problem = complaintTextProblem(response);
  if (problem) throw conflict(problem);

  const r = await prisma.complaint.updateMany({
    where: { id: complaintId, status: c.status },
    data: {
      status: input.status,
      response,
      ...(c.status === "OPEN" ? { respondedAt: now } : {}),
      ...(input.status === "CLOSED" ? { closedAt: now } : {}),
    },
  });
  if (r.count === 0) throw conflict("This complaint changed meanwhile. Reload and try again.");
  await logActivity({
    action: ACTIVITY_ACTIONS.COMPLAINT_UPDATED,
    entityType: "Trip",
    entityId: tripId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { complaintId, from: c.status, to: input.status },
  });
}

const complaintSelect = {
  id: true,
  raisedBy: true,
  summary: true,
  status: true,
  responseDueOn: true,
  response: true,
  respondedAt: true,
  closedAt: true,
  createdAt: true,
  owner: { select: { name: true } },
} as const;

/** The admin trip page's complaints. */
export function listTripComplaints(tripId: string) {
  return prisma.complaint.findMany({ where: { tripId }, orderBy: { createdAt: "desc" }, select: complaintSelect });
}

/** The ops board: complaints still waiting for a response, the earliest deadline first. */
export function listOpenComplaints() {
  return prisma.complaint.findMany({
    where: { status: "OPEN" },
    orderBy: { responseDueOn: "asc" },
    select: { id: true, tripId: true, raisedBy: true, responseDueOn: true, status: true, ownerId: true, owner: { select: { name: true } }, trip: { select: { name: true, client: { select: { name: true } } } } },
  });
}

/** What an agency sees of complaints on its own trip. Same fields as staff: both are written for the agency. */
export async function agencyTripComplaints(tripId: string, agencyId: string) {
  const rows = await prisma.complaint.findMany({
    where: { tripId, trip: { agencyId } },
    orderBy: { createdAt: "desc" },
    select: { id: true, raisedBy: true, summary: true, status: true, responseDueOn: true, response: true, createdAt: true, owner: { select: { name: true } } },
  });
  return rows.map(({ owner, ...c }) => ({ ...c, ownerName: owner.name }));
}

// ---------------------------------------------------------------------------
// AC9.4: serious findings
// ---------------------------------------------------------------------------

const FINDINGS_STAGES = ["IN_PROGRESS", "COMPLETED"] as const;

export function loadSeriousFindings(tripId: string) {
  return prisma.seriousFindingCheck.findUnique({ where: { tripId } });
}

export async function saveSeriousFindings(
  tripId: string,
  input: { referralLetterGiven: boolean; agencyInformed: boolean },
  actor: Staff,
  now = new Date(),
) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { status: true, agencyId: true } });
  if (!trip) throw notFound("That trip");
  if (!(FINDINGS_STAGES as readonly string[]).includes(trip.status)) throw conflict("The checklist opens once the trip is under way.");
  const data = { ...input, agencyInformed: trip.agencyId ? input.agencyInformed : false };
  const completedAt = seriousFindingsComplete(data, trip.agencyId !== null) ? now : null;
  const existing = await prisma.seriousFindingCheck.findUnique({ where: { tripId }, select: { completedAt: true } });
  await prisma.seriousFindingCheck.upsert({
    where: { tripId },
    create: { tripId, ...data, openedById: actor.id, completedAt },
    update: { ...data, completedAt: completedAt ? (existing?.completedAt ?? completedAt) : null },
  });
  await logActivity({
    action: ACTIVITY_ACTIONS.SERIOUS_FINDINGS_CHECKLIST,
    entityType: "Trip",
    entityId: tripId,
    actorUserId: actor.id,
    actorLabel: actor.name,
    metadata: { ...data, complete: completedAt !== null },
  });
}
