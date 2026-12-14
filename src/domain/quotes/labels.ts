import type { PackageVariant, ProposalStatus, TripStatus } from "@prisma/client";

/** What the agency reads for where a trip stands, proposal first. */
export function agencyTripStage(status: TripStatus, proposal: ProposalStatus | null, healthPlaced: boolean): string {
  if (status !== "PLANNING") return status === "AWAITING_PAYMENT" ? "Awaiting payment" : status[0] + status.slice(1).toLowerCase().replace("_", " ");
  if (proposal === "CONFIRMED") return "Confirmed by traveller: approve";
  if (proposal === "SENT") return "Proposal sent";
  return healthPlaced ? "Planning" : "Place the health days";
}

export const VARIANT_LABELS: Record<PackageVariant, string> = {
  CORE: "Core",
  MALE: "Male",
  FEMALE: "Female",
};

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  SENT: "Sent, waiting for the traveller",
  CONFIRMED: "Confirmed by the traveller",
  APPROVED: "Approved",
  WITHDRAWN: "Withdrawn",
};
