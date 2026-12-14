import type { AgencyStatus } from "@prisma/client";

export const AGENCY_STATUS_TONE: Record<AgencyStatus, "neutral" | "info" | "success" | "warning" | "accent"> = {
  PROSPECT: "neutral",
  ONBOARDING: "info",
  ACTIVE: "success",
  PAUSED: "warning",
  ENDED: "neutral",
};
