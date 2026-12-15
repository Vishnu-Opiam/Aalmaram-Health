import type { AgencyStatus } from "@prisma/client";

/**
 * Agency lifecycle. ONBOARDING becomes ACTIVE when the agency accepts the
 * agreement (not by staff hand); staff can pause and resume, and end.
 * ENDED is final: a returning agency is a new agreement and a new record.
 */
const TRANSITIONS: Record<AgencyStatus, AgencyStatus[]> = {
  PROSPECT: ["ONBOARDING", "ENDED"],
  ONBOARDING: ["PAUSED", "ENDED"],
  ACTIVE: ["PAUSED", "ENDED"],
  PAUSED: ["ACTIVE", "ENDED"],
  ENDED: [],
};

export function staffMayMoveAgency(from: AgencyStatus, to: AgencyStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function nextAgencyStatuses(from: AgencyStatus): AgencyStatus[] {
  return TRANSITIONS[from];
}

/** Agency users can sign in while the agency is onboarding (to accept the agreement) or active. */
export function agencyMaySignIn(status: AgencyStatus): boolean {
  return status === "ONBOARDING" || status === "ACTIVE";
}

export const AGENCY_STATUS_LABELS: Record<AgencyStatus, string> = {
  PROSPECT: "Prospect",
  ONBOARDING: "Onboarding",
  ACTIVE: "Active",
  PAUSED: "Paused",
  ENDED: "Ended",
};
