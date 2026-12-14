import "server-only";
import { AGREEMENT_VERSION } from "@/domain/agencies/agreement";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import type { AgencyRole, AgencyStatus, BrandingMode, StaffRole } from "@prisma/client";
import { forbidden, unauthenticated } from "@/lib/errors";
import { clientSessionIsCurrent, readAdminSession, readAgencySession, readClientSession } from "@/lib/auth/session";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  roles: StaffRole[];
};

/**
 * The single place that answers "who is making this request?".
 *
 * Server Components and Server Actions must call one of these guards; nothing
 * downstream is allowed to take an actor id from client input.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readAdminSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, roles: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return { id: user.id, name: user.name, email: user.email, roles: user.roles };
});

/** For Server Actions and API routes: throws instead of redirecting. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw unauthenticated();
  return user;
}

/** For pages: sends the visitor to the login screen. */
export async function requireUserPage(returnTo?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(
      returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login",
    );
  }
  return user;
}

export type CurrentClient = {
  id: string;
  name: string;
  email: string;
};

export const getCurrentClient = cache(
  async (): Promise<CurrentClient | null> => {
    const session = await readClientSession();
    if (!session) return null;
    const client = await prisma.client.findUnique({
      where: { id: session.clientId },
      select: { id: true, name: true, email: true, status: true, passwordSetAt: true },
    });
    if (!client || client.status === "ARCHIVED") return null;
    if (!clientSessionIsCurrent(session.issuedAt, client.passwordSetAt)) return null;
    return { id: client.id, name: client.name, email: client.email };
  },
);

export async function requireClient(): Promise<CurrentClient> {
  const client = await getCurrentClient();
  if (!client) throw unauthenticated();
  return client;
}

export async function requireClientPage(): Promise<CurrentClient> {
  const client = await getCurrentClient();
  if (!client) redirect("/trip/sign-in");
  return client;
}

// --- agency portal -----------------------------------------------------------

export type CurrentAgencyUser = {
  id: string;
  name: string;
  email: string;
  role: AgencyRole;
  agency: { id: string; name: string; clientFacingName: string; status: AgencyStatus; brandingMode: BrandingMode };
  /** Whether the agency has accepted the current agreement version. */
  agreementAccepted: boolean;
};

export { AGREEMENT_VERSION };

/**
 * An agency user is good while the user and the agency are active (or the
 * agency is still onboarding) and the session postdates the password: a reset
 * or deactivation signs them out everywhere. A paused or ended agency cannot
 * sign in at all.
 */
export const getCurrentAgencyUser = cache(async (): Promise<CurrentAgencyUser | null> => {
  const session = await readAgencySession();
  if (!session) return null;
  const user = await prisma.agencyUser.findUnique({
    where: { id: session.agencyUserId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      passwordSetAt: true,
      agency: {
        select: {
          id: true,
          name: true,
          clientFacingName: true,
          status: true,
          brandingMode: true,
          agreements: { where: { version: AGREEMENT_VERSION }, select: { id: true } },
        },
      },
    },
  });
  if (!user || user.status !== "ACTIVE") return null;
  if (user.agency.status !== "ACTIVE" && user.agency.status !== "ONBOARDING") return null;
  if (!clientSessionIsCurrent(session.issuedAt, user.passwordSetAt)) return null;
  const { agreements, ...agency } = user.agency;
  return { id: user.id, name: user.name, email: user.email, role: user.role, agency, agreementAccepted: agreements.length > 0 };
});

/** For agency Server Actions: the signed-in agency user, with the agreement accepted. */
export async function requireAgencyUser(opts: { allowBeforeAgreement?: boolean } = {}): Promise<CurrentAgencyUser> {
  const user = await getCurrentAgencyUser();
  if (!user) throw unauthenticated();
  if (!opts.allowBeforeAgreement && !user.agreementAccepted) throw forbidden("Please accept the agency agreement first.");
  return user;
}

export async function requireAgencyOwner(): Promise<CurrentAgencyUser> {
  const user = await requireAgencyUser();
  if (user.role !== "OWNER") throw forbidden("Only the agency's owner can do that.");
  return user;
}

/** For agency pages: sign-in first, then the agreement before anything else. */
export async function requireAgencyPage(opts: { allowBeforeAgreement?: boolean } = {}): Promise<CurrentAgencyUser> {
  const user = await getCurrentAgencyUser();
  if (!user) redirect("/agency/sign-in");
  if (!opts.allowBeforeAgreement && !user.agreementAccepted) redirect("/agency/agreement");
  return user;
}
