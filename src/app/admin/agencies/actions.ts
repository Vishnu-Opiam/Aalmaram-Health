"use server";

import { requireUser } from "@/lib/auth/guards";
import { parseDateInput } from "@/domain/shared/dates";
import { prisma } from "@/lib/db";
import { notFound } from "@/lib/errors";
import { refreshUrl } from "@/lib/refresh-url";
import {
  agencyDraftFromEnquiry,
  createAgency,
  inviteAgencyUser,
  setAgencyStatus,
  setAgencyUserStatus,
  updateAgency,
} from "@/lib/services/agencies";
import { addFee } from "@/lib/services/health-check-package";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import {
  agencyInviteSchema,
  agencySchema,
  agencyStatusSchema,
  agencyUserStatusSchema,
  feeSchema,
} from "@/lib/validation/schemas";

const staff = (u: { id: string; name: string }) => ({ id: u.id, name: u.name });

export async function createAgencyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.create", formData, async () => {
    const user = await requireUser();
    const input = parseForm(agencySchema, formData);
    const agency = await createAgency(input, staff(user));
    return successState("Agency created. Invite its owner next.", `/admin/agencies/${agency.id}`);
  });
}

/** One click from a qualified partner request: the agency, plus an invite to the person who asked. */
export async function createAgencyFromEnquiryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.create_from_enquiry", formData, async () => {
    const user = await requireUser();
    const draft = await agencyDraftFromEnquiry(String(formData.get("enquiryId") ?? ""));
    if (!draft) throw notFound("That partner request");
    const agency = await createAgency(
      {
        enquiryId: draft.enquiryId,
        name: draft.name,
        tradingName: null,
        clientFacingName: null,
        abtaNumber: draft.abtaNumber,
        website: draft.website,
        country: "GB",
        replyToEmail: null,
        notes: null,
      },
      staff(user),
    );
    await inviteAgencyUser({ agencyId: agency.id, name: draft.owner.name, email: draft.owner.email, role: "OWNER" }, { kind: "staff", user: staff(user) });
    return successState("Agency created and its owner invited.", `/admin/agencies/${agency.id}`);
  });
}

export async function updateAgencyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.update", formData, async () => {
    const user = await requireUser();
    const id = String(formData.get("agencyId") ?? "");
    const { enquiryId: _ignored, ...input } = parseForm(agencySchema, formData);
    await updateAgency(id, input, staff(user));
    return successState("Agency saved.", refreshUrl(`/admin/agencies/${id}`));
  });
}

export async function setAgencyStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.status", formData, async () => {
    const user = await requireUser();
    const input = parseForm(agencyStatusSchema, formData);
    await setAgencyStatus(input.agencyId, input.status, staff(user));
    return successState("Status changed.", refreshUrl(`/admin/agencies/${input.agencyId}`));
  });
}

export async function inviteAgencyUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.invite", formData, async () => {
    const user = await requireUser();
    const input = parseForm(agencyInviteSchema, formData);
    await inviteAgencyUser(input, { kind: "staff", user: staff(user) });
    return successState("Invitation sent.", refreshUrl(`/admin/agencies/${input.agencyId}`));
  });
}

/** Re-sends a link to someone already invited: a new invite, or a password reset. */
export async function resendAgencyInviteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.reinvite", formData, async () => {
    const user = await requireUser();
    const person = await prisma.agencyUser.findUnique({
      where: { id: String(formData.get("agencyUserId") ?? "") },
      select: { agencyId: true, name: true, email: true, role: true },
    });
    if (!person) throw notFound("That person");
    await inviteAgencyUser(person, { kind: "staff", user: staff(user) });
    return successState("New link sent.", refreshUrl(`/admin/agencies/${person.agencyId}`));
  });
}

export async function setAgencyUserStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.user_status", formData, async () => {
    const user = await requireUser();
    const input = parseForm(agencyUserStatusSchema, formData);
    const person = await prisma.agencyUser.findUnique({ where: { id: input.agencyUserId }, select: { agencyId: true } });
    if (!person) throw notFound("That person");
    await setAgencyUserStatus(input, { kind: "staff", user: staff(user) });
    return successState(input.active ? "Reactivated." : "Deactivated.", refreshUrl(`/admin/agencies/${person.agencyId}`));
  });
}

/** A per-agency fee (AC3.8): the agency rate that wins over the general one from its date. */
export async function addAgencyFeeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.fee", formData, async () => {
    const user = await requireUser();
    formData.set("channel", "AGENCY");
    const input = parseForm(feeSchema, formData);
    if (!input.agencyId || !(await prisma.agency.findUnique({ where: { id: input.agencyId }, select: { id: true } }))) throw notFound("That agency");
    await addFee({ ...input, effectiveFrom: parseDateInput(input.effectiveFrom) }, user);
    return successState("Fee added.", refreshUrl(`/admin/agencies/${input.agencyId}#fee`));
  });
}
