import "server-only";
import type { AgencyRole, AgencyStatus, BrandingMode } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { conflict, forbidden, notFound, validation } from "@/lib/errors";
import { AGREEMENT_VERSION, type CurrentAgencyUser } from "@/lib/auth/guards";
import { hashAccessToken, INVITE_TTL_HOURS, looksLikeAccessToken, newAccessToken } from "@/lib/auth/access-token";
import { hashPassword, verifyPasswordSafely } from "@/lib/auth/password";
import { agencyMaySignIn, staffMayMoveAgency } from "@/domain/agencies/status";
import { contrastOnWhite, MIN_TEXT_CONTRAST } from "@/domain/agencies/brand";
import { uniqueSlug } from "@/domain/vendors/slug";
import { ACTIVITY_ACTIONS, logActivity } from "@/lib/services/activity-log";
import { sendAgencyInvite } from "@/lib/services/notifications";

/**
 * Agencies as tenants (AC3): staff create and manage them; agency owners
 * manage their own team and brand. Agency users are not staff, so audit rows
 * carry their name in `actorLabel` and their id in metadata, never actorUserId.
 */

type Staff = { id: string; name: string };
type Actor = { kind: "staff"; user: Staff } | { kind: "agency"; user: CurrentAgencyUser };

function audit(actor: Actor) {
  return actor.kind === "staff"
    ? { actorUserId: actor.user.id, actorLabel: actor.user.name }
    : { actorUserId: null, actorLabel: `${actor.user.name} (${actor.user.agency.name})` };
}

function agencyMeta(actor: Actor) {
  return actor.kind === "agency" ? { agencyUserId: actor.user.id } : {};
}

// ------------------------------------------------------------------ staff side

export type AgencyInput = {
  name: string;
  tradingName: string | null;
  clientFacingName: string | null;
  abtaNumber: string | null;
  website: string | null;
  country: string;
  replyToEmail: string | null;
  notes: string | null;
};

export async function createAgency(input: AgencyInput & { enquiryId?: string | null }, staff: Staff) {
  if (input.enquiryId) {
    const enquiry = await prisma.agencyEnquiry.findUnique({ where: { id: input.enquiryId }, select: { id: true, agency: { select: { id: true } } } });
    if (!enquiry) throw notFound("That partner request");
    if (enquiry.agency) throw conflict("An agency already exists for this request.");
  }
  return prisma.$transaction(async (tx) => {
    const slug = await uniqueSlug(input.name, async (s) => (await tx.agency.count({ where: { slug: s } })) > 0);
    const agency = await tx.agency.create({
      data: {
        name: input.name,
        tradingName: input.tradingName,
        clientFacingName: input.clientFacingName ?? input.tradingName ?? input.name,
        abtaNumber: input.abtaNumber,
        website: input.website,
        country: input.country,
        replyToEmail: input.replyToEmail,
        notes: input.notes,
        slug,
        status: "ONBOARDING",
        enquiryId: input.enquiryId ?? null,
      },
    });
    if (input.enquiryId) await tx.agencyEnquiry.update({ where: { id: input.enquiryId }, data: { status: "CONVERTED" } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.AGENCY_CREATED, entityType: "Agency", entityId: agency.id, actorUserId: staff.id, actorLabel: staff.name, metadata: { enquiryId: input.enquiryId ?? null } },
      tx,
    );
    return agency;
  });
}

/** The fields a "Create agency" form starts from, taken from a partner request. */
export async function agencyDraftFromEnquiry(enquiryId: string) {
  const e = await prisma.agencyEnquiry.findUnique({ where: { id: enquiryId } });
  if (!e) return null;
  return {
    enquiryId: e.id,
    name: e.agencyName,
    abtaNumber: e.abtaNumber,
    website: e.website,
    owner: { name: e.contactName, email: e.email },
  };
}

export async function updateAgency(id: string, input: AgencyInput, staff: Staff) {
  await requireAgency(id);
  await prisma.$transaction(async (tx) => {
    await tx.agency.update({
      where: { id },
      data: { ...input, clientFacingName: input.clientFacingName ?? input.tradingName ?? input.name },
    });
    await logActivity({ action: ACTIVITY_ACTIONS.AGENCY_UPDATED, entityType: "Agency", entityId: id, actorUserId: staff.id, actorLabel: staff.name }, tx);
  });
}

export async function setAgencyStatus(id: string, to: AgencyStatus, staff: Staff) {
  const agency = await requireAgency(id);
  if (agency.status === to) return;
  if (!staffMayMoveAgency(agency.status, to)) {
    throw validation(`An agency cannot go from ${agency.status.toLowerCase()} to ${to.toLowerCase()}.`, { status: ["Choose another status."] });
  }
  await prisma.$transaction(async (tx) => {
    await tx.agency.update({ where: { id }, data: { status: to } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.AGENCY_STATUS_CHANGED, entityType: "Agency", entityId: id, actorUserId: staff.id, actorLabel: staff.name, metadata: { from: agency.status, to } },
      tx,
    );
  });
}

async function requireAgency(id: string) {
  const agency = await prisma.agency.findUnique({ where: { id }, select: { id: true, name: true, status: true } });
  if (!agency) throw notFound("That agency");
  return agency;
}

// ------------------------------------------------------------------ invites and team

/**
 * Invites a new agency user, or re-sends a link to an existing one of the same
 * agency (which also serves as a password reset). Staff may invite owners and
 * agents; an agency owner may invite agents to their own agency only.
 */
export async function inviteAgencyUser(input: { agencyId: string; name: string; email: string; role: AgencyRole }, actor: Actor) {
  if (actor.kind === "agency") {
    if (actor.user.role !== "OWNER") throw forbidden("Only the agency's owner can invite people.");
    if (input.agencyId !== actor.user.agency.id) throw notFound("That agency");
    if (input.role !== "AGENT") throw forbidden("Owners can invite agents. Ask Aal Care to add another owner.");
  }
  const agency = await requireAgency(input.agencyId);
  if (agency.status === "ENDED" || agency.status === "PAUSED") throw conflict("This agency is not active, so no one can be invited.");

  const email = input.email.trim().toLowerCase();
  const existing = await prisma.agencyUser.findUnique({ where: { email }, select: { id: true, agencyId: true, passwordHash: true } });
  // The same message whether the address belongs to another agency or not: no
  // agency learns who works with Aal Care elsewhere.
  if (existing && existing.agencyId !== agency.id) throw conflict("That email address cannot be invited. Please use another, or contact Aal Care.");

  const { token, hash, expiresAt } = newAccessToken();
  const user = await prisma.$transaction(async (tx) => {
    const row = existing
      ? await tx.agencyUser.update({ where: { id: existing.id }, data: { inviteTokenHash: hash, inviteExpiresAt: expiresAt, status: "ACTIVE" } })
      : await tx.agencyUser.create({
          data: {
            agencyId: agency.id,
            name: input.name,
            email,
            role: input.role,
            inviteTokenHash: hash,
            inviteExpiresAt: expiresAt,
            invitedById: actor.kind === "staff" ? actor.user.id : null,
          },
        });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.AGENCY_USER_INVITED,
        entityType: "AgencyUser",
        entityId: row.id,
        ...audit(actor),
        metadata: { agencyId: agency.id, role: row.role, resend: Boolean(existing), ...agencyMeta(actor) },
      },
      tx,
    );
    return row;
  });

  await sendAgencyInvite({
    to: user.email,
    name: user.name,
    agencyName: agency.name,
    link: `${env().APP_URL}/agency/invite/${token}`,
    reset: Boolean(existing?.passwordHash),
    expiresHours: INVITE_TTL_HOURS,
  });
  return user;
}

export async function setAgencyUserStatus(input: { agencyUserId: string; active: boolean }, actor: Actor) {
  const target = await prisma.agencyUser.findUnique({
    where: { id: input.agencyUserId },
    select: { id: true, agencyId: true, role: true, status: true },
  });
  if (!target) throw notFound("That person");
  if (actor.kind === "agency") {
    if (actor.user.role !== "OWNER") throw forbidden("Only the agency's owner can change the team.");
    if (target.agencyId !== actor.user.agency.id) throw notFound("That person");
    if (target.id === actor.user.id) throw conflict("You cannot deactivate yourself.");
  }
  if (!input.active && target.role === "OWNER") {
    const owners = await prisma.agencyUser.count({ where: { agencyId: target.agencyId, role: "OWNER", status: "ACTIVE" } });
    if (owners <= 1) throw conflict("An agency needs at least one active owner.");
  }
  const status = input.active ? "ACTIVE" : "INACTIVE";
  if (target.status === status) return;
  await prisma.$transaction(async (tx) => {
    await tx.agencyUser.update({
      where: { id: target.id },
      // Deactivating also voids any open invite link.
      data: input.active ? { status } : { status, inviteTokenHash: null, inviteExpiresAt: null },
    });
    await logActivity(
      {
        action: input.active ? ACTIVITY_ACTIONS.AGENCY_USER_REACTIVATED : ACTIVITY_ACTIONS.AGENCY_USER_DEACTIVATED,
        entityType: "AgencyUser",
        entityId: target.id,
        ...audit(actor),
        metadata: { agencyId: target.agencyId, ...agencyMeta(actor) },
      },
      tx,
    );
  });
}

// ------------------------------------------------------------------ agency sign-in

/** Checks an invite link without using it: for the "choose a password" page. */
export async function findInvite(token: string) {
  if (!looksLikeAccessToken(token)) return null;
  const user = await prisma.agencyUser.findUnique({
    where: { inviteTokenHash: hashAccessToken(token) },
    select: { id: true, name: true, email: true, status: true, inviteExpiresAt: true, agency: { select: { name: true, status: true } } },
  });
  if (!user || user.status !== "ACTIVE" || !user.inviteExpiresAt || user.inviteExpiresAt < new Date()) return null;
  if (!agencyMaySignIn(user.agency.status)) return null;
  return { id: user.id, name: user.name, email: user.email, agencyName: user.agency.name };
}

/** Uses an invite link: sets the password, clears the token and returns the user to sign in. */
export async function acceptInvite(token: string, password: string) {
  const invite = await findInvite(token);
  if (!invite) throw validation("This link has expired or has already been used. Ask for a new one.");
  const passwordHash = await hashPassword(password);
  // Clear the token in the same write that checks it, so a link works once even under a race.
  const { count } = await prisma.agencyUser.updateMany({
    where: { id: invite.id, inviteTokenHash: hashAccessToken(token) },
    data: { passwordHash, passwordSetAt: new Date(), inviteTokenHash: null, inviteExpiresAt: null },
  });
  if (count !== 1) throw validation("This link has expired or has already been used. Ask for a new one.");
  await logActivity({ action: ACTIVITY_ACTIONS.AGENCY_USER_ACTIVATED, entityType: "AgencyUser", entityId: invite.id, actorLabel: `${invite.name} (agency)` });
  return invite;
}

/** Email and password check for the agency sign-in form. One generic failure for every reason. */
export async function verifyAgencySignIn(email: string, password: string) {
  const user = await prisma.agencyUser.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, name: true, passwordHash: true, status: true, agency: { select: { status: true } } },
  });
  const ok = await verifyPasswordSafely(password, user?.passwordHash);
  if (!user || !ok || user.status !== "ACTIVE" || !agencyMaySignIn(user.agency.status)) return null;
  await prisma.agencyUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await logActivity({ action: ACTIVITY_ACTIONS.AGENCY_USER_SIGNED_IN, entityType: "AgencyUser", entityId: user.id, actorLabel: `${user.name} (agency)` });
  return { id: user.id };
}

/** First sign-in: the agency accepts the agreement, which makes an onboarding agency active. */
export async function acceptAgreement(user: CurrentAgencyUser) {
  if (user.role !== "OWNER") throw forbidden("The agency's owner accepts the agreement.");
  await prisma.$transaction(async (tx) => {
    await tx.agencyAgreement.upsert({
      where: { agencyId_version: { agencyId: user.agency.id, version: AGREEMENT_VERSION } },
      update: {},
      create: { agencyId: user.agency.id, version: AGREEMENT_VERSION, acceptedByAgencyUserId: user.id },
    });
    await tx.agency.updateMany({ where: { id: user.agency.id, status: "ONBOARDING" }, data: { status: "ACTIVE" } });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.AGENCY_AGREEMENT_ACCEPTED,
        entityType: "Agency",
        entityId: user.agency.id,
        actorLabel: `${user.name} (${user.agency.name})`,
        metadata: { version: AGREEMENT_VERSION, agencyUserId: user.id },
      },
      tx,
    );
  });
}

// ------------------------------------------------------------------ branding

export async function updateBranding(
  input: { brandingMode: BrandingMode; clientFacingName: string; brandColour: string | null; replyToEmail: string | null },
  actor: Actor & { kind: "agency" },
) {
  if (actor.user.role !== "OWNER") throw forbidden("Only the agency's owner can change the brand.");
  if (input.brandColour && contrastOnWhite(input.brandColour) < MIN_TEXT_CONTRAST) {
    throw validation("That colour is too light to read on white.", {
      brandColour: [`Choose a darker colour: it needs a contrast of at least ${MIN_TEXT_CONTRAST}:1 (this one is ${contrastOnWhite(input.brandColour).toFixed(1)}:1).`],
    });
  }
  await prisma.$transaction(async (tx) => {
    await tx.agency.update({ where: { id: actor.user.agency.id }, data: input });
    await logActivity(
      {
        action: ACTIVITY_ACTIONS.AGENCY_BRANDING_UPDATED,
        entityType: "Agency",
        entityId: actor.user.agency.id,
        ...audit(actor),
        metadata: { mode: input.brandingMode, ...agencyMeta(actor) },
      },
      tx,
    );
  });
}

export async function setAgencyLogo(key: string | null, actor: Actor & { kind: "agency" }) {
  if (actor.user.role !== "OWNER") throw forbidden("Only the agency's owner can change the brand.");
  await prisma.$transaction(async (tx) => {
    await tx.agency.update({ where: { id: actor.user.agency.id }, data: { logoKey: key } });
    await logActivity(
      { action: ACTIVITY_ACTIONS.AGENCY_BRANDING_UPDATED, entityType: "Agency", entityId: actor.user.agency.id, ...audit(actor), metadata: { logo: key ? "set" : "removed", ...agencyMeta(actor) } },
      tx,
    );
  });
}
