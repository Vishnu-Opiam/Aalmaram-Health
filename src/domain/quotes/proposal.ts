import type { ProposalStatus } from "@prisma/client";

/**
 * Proposal lifecycle (AC4.7): the agency sends it (SENT), the traveller
 * confirms (CONFIRMED), the agency approves (APPROVED), which moves the trip
 * to awaiting payment. A newer proposal or the agency withdraws an open one.
 */
const TRANSITIONS: Record<ProposalStatus, ProposalStatus[]> = {
  SENT: ["CONFIRMED", "WITHDRAWN"],
  CONFIRMED: ["APPROVED", "WITHDRAWN"],
  APPROVED: [],
  WITHDRAWN: [],
};

export function proposalMayMove(from: ProposalStatus, to: ProposalStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Valid for 30 days: long enough to decide, short enough that prices stay fair. */
export const PROPOSAL_TTL_HOURS = 30 * 24;

/** The terms the traveller accepts when confirming. Bump when the text changes. */
export const PROPOSAL_TERMS_VERSION = "2026-12-holding";
