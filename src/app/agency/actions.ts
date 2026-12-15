"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAgencyOwner, requireAgencyUser } from "@/lib/auth/guards";
import { createAgencySession, destroyAgencySession } from "@/lib/auth/session";
import { AppError, validation } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { refreshUrl } from "@/lib/refresh-url";
import {
  acceptAgreement,
  acceptInvite,
  inviteAgencyUser,
  setAgencyLogo,
  setAgencyUserStatus,
  updateBranding,
  verifyAgencySignIn,
} from "@/lib/services/agencies";
import { deleteObject, newStorageKey, putObject, sniffImage } from "@/lib/storage";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import {
  agencyInviteSchema,
  agencyUserStatusSchema,
  brandingSchema,
  invitePasswordSchema,
  loginSchema,
} from "@/lib/validation/schemas";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/db";

async function ipKey(suffix: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return `${ip}:${suffix}`;
}

export async function agencySignInAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.sign_in", formData, async () => {
    const input = parseForm(loginSchema, formData);
    await enforceRateLimit(await ipKey("agency-login"), 10, 5 * 60_000);
    await enforceRateLimit(`agency-account:${input.email}`, 5, 5 * 60_000);
    const user = await verifyAgencySignIn(input.email, input.password);
    if (!user) {
      logger.warn("failed agency login attempt");
      throw new AppError("UNAUTHENTICATED", "That email and password combination is not recognised.");
    }
    await createAgencySession(user.id);
    return successState("Signed in.", "/agency");
  });
}

export async function agencySignOutAction() {
  await destroyAgencySession();
  redirect("/agency/sign-in");
}

export async function acceptInviteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.invite_accept", formData, async () => {
    await enforceRateLimit(await ipKey("agency-invite"), 10, 5 * 60_000);
    const input = parseForm(invitePasswordSchema, formData);
    const invite = await acceptInvite(input.token, input.password);
    await createAgencySession(invite.id);
    return successState("Password set.", "/agency");
  });
}

export async function acceptAgreementAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.agreement", formData, async () => {
    const user = await requireAgencyUser({ allowBeforeAgreement: true });
    if (formData.get("agree") !== "on") throw validation("Please tick the box to accept the agreement.", { agree: ["Required."] });
    await acceptAgreement(user);
    return successState("Agreement accepted. Welcome.", "/agency");
  });
}

export async function inviteAgentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.team_invite", formData, async () => {
    const user = await requireAgencyOwner();
    // The agency is always the signed-in owner's own, whatever the form says.
    formData.set("agencyId", user.agency.id);
    formData.set("role", "AGENT");
    const input = parseForm(agencyInviteSchema, formData);
    await inviteAgencyUser(input, { kind: "agency", user });
    return successState("Invitation sent.", refreshUrl("/agency/team"));
  });
}

export async function setAgentStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.team_status", formData, async () => {
    const user = await requireAgencyOwner();
    const input = parseForm(agencyUserStatusSchema, formData);
    await setAgencyUserStatus(input, { kind: "agency", user });
    return successState(input.active ? "Reactivated." : "Deactivated.", refreshUrl("/agency/team"));
  });
}

export async function updateBrandingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.branding", formData, async () => {
    const user = await requireAgencyOwner();
    const input = parseForm(brandingSchema, formData);
    await updateBranding(input, { kind: "agency", user });
    return successState("Brand saved.", refreshUrl("/agency/brand"));
  });
}

const MAX_LOGO_BYTES = 512 * 1024;

export async function uploadLogoAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.logo", formData, async () => {
    const user = await requireAgencyOwner();
    const file = formData.get("logo");
    if (!(file instanceof File) || file.size === 0) throw validation("Choose a logo file.", { logo: ["Choose a PNG, JPEG or WebP image."] });
    if (file.size > MAX_LOGO_BYTES) throw validation("That file is too large.", { logo: ["Logos can be up to 512 KB."] });
    const data = Buffer.from(await file.arrayBuffer());
    const kind = sniffImage(data);
    if (!kind) throw validation("That file is not an image we accept.", { logo: ["Choose a PNG, JPEG or WebP image."] });
    const before = await prisma.agency.findUniqueOrThrow({ where: { id: user.agency.id }, select: { logoKey: true } });
    const key = newStorageKey(`agency-logos/${user.agency.id.toLowerCase()}`, kind.ext);
    await putObject(key, data, kind.contentType);
    await setAgencyLogo(key, { kind: "agency", user });
    if (before.logoKey) await deleteObject(before.logoKey).catch(() => undefined);
    return successState("Logo uploaded.", refreshUrl("/agency/brand"));
  });
}

export async function removeLogoAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("agency.logo_remove", formData, async () => {
    const user = await requireAgencyOwner();
    const before = await prisma.agency.findUniqueOrThrow({ where: { id: user.agency.id }, select: { logoKey: true } });
    await setAgencyLogo(null, { kind: "agency", user });
    if (before.logoKey) await deleteObject(before.logoKey).catch(() => undefined);
    return successState("Logo removed.", refreshUrl("/agency/brand"));
  });
}
