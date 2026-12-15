"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/guards";
import { validation } from "@/lib/errors";
import { refreshUrl } from "@/lib/refresh-url";
import { removeTravelDocument, storeFile } from "@/lib/services/files";
import {
  assignCaseManager,
  completeTask,
  draftBookingRequest,
  recordBookingOutcome,
  recordMilestone,
  sendBookingRequest,
  setQuestionnaireComplete,
  startBooking,
} from "@/lib/services/operations";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { bookingReplySchema, bookingRequestSendSchema, caseManagerSchema, incidentResolutionSchema, incidentSchema, milestoneSchema } from "@/lib/validation/schemas";
import { logIncident, resolveIncident } from "@/lib/services/after-trip";
import { parseDateInput } from "@/domain/shared/dates";

/**
 * Booking and operations actions (AC5), staff only. Ids are bound on the
 * server page; the services re-load and check every one.
 */

const opsUrl = (tripId: string) => refreshUrl(`/admin/trips/${tripId}#operations`);

export async function assignCaseManagerAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.case_manager", formData, async () => {
    const user = await requireUser();
    const parsed = caseManagerSchema.safeParse({
      caseManagerId: formData.get("caseManagerId") ?? "",
      assistantIds: formData.getAll("assistantIds").map(String),
    });
    if (!parsed.success) throw validation("Choose a case manager.");
    await assignCaseManager(tripId, parsed.data, user);
    return successState("Team saved.", opsUrl(tripId));
  });
}

export async function startBookingAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.start_booking", formData, async () => {
    const user = await requireUser();
    const { created } = await startBooking(tripId, user);
    return successState(`Booking started: ${created} booking${created === 1 ? "" : "s"} to request.`, opsUrl(tripId));
  });
}

export async function draftRequestAction(bookingId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("booking.draft", formData, async () => {
    const user = await requireUser();
    await draftBookingRequest(bookingId, user);
    return successState("Request drafted. Review it, then send.", opsUrl(tripId));
  });
}

export async function sendRequestAction(bookingId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("booking.send", formData, async () => {
    const user = await requireUser();
    const input = parseForm(bookingRequestSendSchema, formData);
    await sendBookingRequest(bookingId, input, user);
    return successState("Request sent.", opsUrl(tripId));
  });
}

export async function recordReplyAction(bookingId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("booking.reply", formData, async () => {
    const user = await requireUser();
    const input = parseForm(bookingReplySchema, formData);
    const file = formData.get("file");
    // The file is stored first, so a rejected file leaves the booking unchanged.
    if (file instanceof File && file.size > 0) {
      await storeFile({ owner: { type: "Booking", id: bookingId }, purpose: "VENDOR_CONFIRMATION", file, actor: user });
    }
    const { ready } = await recordBookingOutcome(bookingId, input, user);
    return successState(ready ? "Recorded. Everything is booked: the trip is ready." : "Recorded.", opsUrl(tripId));
  });
}

export async function setQuestionnaireAction(tripId: string, done: boolean, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.questionnaire", formData, async () => {
    const user = await requireUser();
    await setQuestionnaireComplete(tripId, done, user);
    return successState(done ? "Questionnaire marked complete." : "Questionnaire marked not done.", opsUrl(tripId));
  });
}

export async function recordMilestoneAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.milestone", formData, async () => {
    const user = await requireUser();
    const input = parseForm(milestoneSchema, formData);
    await recordMilestone(tripId, input.milestone, input.healthDay ?? null, user);
    return successState("Recorded on the timeline.", opsUrl(tripId));
  });
}

export async function completeTaskAction(taskId: string, back: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("task.done", formData, async () => {
    const user = await requireUser();
    await completeTask(taskId, user);
    // `back` is bound by our own pages; only local paths are followed.
    return successState("Task done.", refreshUrl(back.startsWith("/admin/") ? back : "/admin/ops"));
  });
}

/** A voucher or travel document for the traveller's Documents page (AC7.6). Never medical. */
export async function uploadTravelDocumentAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.document.upload", formData, async () => {
    const user = await requireUser();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) throw validation("Choose a file.", { file: ["Choose a PDF or image."] });
    if (!(await prisma.trip.count({ where: { id: tripId } }))) throw validation("That trip no longer exists.");
    await storeFile({ owner: { type: "Trip", id: tripId }, purpose: "TRAVEL_DOCUMENT", file, actor: user });
    return successState("Uploaded. The traveller sees it under Documents.", opsUrl(tripId));
  });
}

export async function removeTravelDocumentAction(fileId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.document.remove", formData, async () => {
    const user = await requireUser();
    await removeTravelDocument(fileId, tripId, user);
    return successState("Removed.", opsUrl(tripId));
  });
}

// --- AC8.3: incidents ----------------------------------------------------------

export async function logIncidentAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.incident.log", formData, async () => {
    const user = await requireUser();
    const input = parseForm(incidentSchema, formData);
    await logIncident(tripId, { kind: input.kind, occurredOn: parseDateInput(input.occurredOn), note: input.note }, user);
    return successState("Incident logged. The agency sees one line about it.", refreshUrl(`/admin/trips/${tripId}#incidents`));
  });
}

export async function resolveIncidentAction(incidentId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.incident.resolve", formData, async () => {
    const user = await requireUser();
    const input = parseForm(incidentResolutionSchema, formData);
    await resolveIncident(incidentId, tripId, input.resolution, user);
    return successState("Incident closed.", refreshUrl(`/admin/trips/${tripId}#incidents`));
  });
}
