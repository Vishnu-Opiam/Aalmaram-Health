import type { StandardKey } from "@prisma/client";
import { findMedicalClaims } from "@/domain/ai/safety";

/**
 * The six standard operating procedures (AC9.3), summarised for the public
 * trust pages and the agency portal. Staff write and publish each summary;
 * nothing shows until one is published.
 */

export const STANDARD_KEYS: StandardKey[] = [
  "PARTNER_ONBOARDING",
  "PROVIDER_VETTING",
  "CLIENT_JOURNEY",
  "SERIOUS_FINDINGS",
  "DATA_HANDLING",
  "COMPLAINTS",
];

export const STANDARD_LABELS: Record<StandardKey, string> = {
  PARTNER_ONBOARDING: "Partner onboarding",
  PROVIDER_VETTING: "Provider vetting",
  CLIENT_JOURNEY: "Client journey",
  SERIOUS_FINDINGS: "Serious findings",
  DATA_HANDLING: "Data handling",
  COMPLAINTS: "Complaints",
};

// We never claim legal or regulatory compliance (CLAUDE.md §4), however a summary is worded.
const COMPLIANCE_WORDS = /\b(GDPR|DPDP|HIPAA|complian(t|ce)|certified|accredited by law)\b/i;

/** Checks a summary before it is saved: no medical claims, no compliance claims. */
export function standardTextProblem(text: string): string | null {
  if (findMedicalClaims(text).length > 0) return "Take out the medical claim: we arrange, MediVision's doctors decide.";
  if (COMPLIANCE_WORDS.test(text)) return "Describe what we do without claiming legal or regulatory compliance.";
  return null;
}

/** Published summaries in the fixed order, for the site and the agency portal. */
export function orderStandards<T extends { key: StandardKey }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => STANDARD_KEYS.indexOf(a.key) - STANDARD_KEYS.indexOf(b.key));
}
