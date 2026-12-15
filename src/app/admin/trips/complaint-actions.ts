"use server";

import { requireUser } from "@/lib/auth/guards";
import { refreshUrl } from "@/lib/refresh-url";
import { openComplaint, saveSeriousFindings, updateComplaint } from "@/lib/services/complaints";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { complaintSchema, complaintUpdateSchema, seriousFindingsSchema } from "@/lib/validation/schemas";
import { parseDateInput } from "@/domain/shared/dates";

export async function openComplaintAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.complaint.open", formData, async () => {
    const user = await requireUser();
    const input = parseForm(complaintSchema, formData);
    await openComplaint(tripId, { ...input, responseDueOn: parseDateInput(input.responseDueOn) }, user);
    return successState("Complaint logged.", refreshUrl(`/admin/trips/${tripId}#complaints`));
  });
}

export async function updateComplaintAction(complaintId: string, tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.complaint.update", formData, async () => {
    const user = await requireUser();
    const input = parseForm(complaintUpdateSchema, formData);
    await updateComplaint(complaintId, tripId, input, user);
    return successState(input.status === "CLOSED" ? "Complaint closed." : "Response recorded.", refreshUrl(`/admin/trips/${tripId}#complaints`));
  });
}

export async function saveSeriousFindingsAction(tripId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("trip.serious_findings", formData, async () => {
    const user = await requireUser();
    const input = parseForm(seriousFindingsSchema, formData);
    await saveSeriousFindings(tripId, input, user);
    return successState("Checklist saved.", refreshUrl(`/admin/trips/${tripId}#serious-findings`));
  });
}
