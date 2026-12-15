import type { ComplaintSource, ComplaintStatus } from "@prisma/client";
import { findMedicalClaims } from "@/domain/ai/safety";
import { addDays } from "@/domain/shared/dates";

/**
 * Complaints (AC9.5) and the serious-findings checklist (AC9.4).
 * Framework-free; src/lib/services/complaints.ts applies these.
 */

// --- AC9.5: complaints ----------------------------------------------------------

export const COMPLAINT_SOURCE_LABELS: Record<ComplaintSource, string> = {
  TRAVELLER: "The traveller",
  AGENCY: "The agency",
  VENDOR: "A provider",
  OTHER: "Someone else",
};

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  OPEN: "Open",
  RESPONDED: "Responded",
  CLOSED: "Closed",
};

/** Every move a complaint can make. A response comes with the first move out of OPEN. */
export const COMPLAINT_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  OPEN: ["RESPONDED", "CLOSED"],
  RESPONDED: ["CLOSED"],
  CLOSED: [],
};

export function canMoveComplaint(from: ComplaintStatus, to: ComplaintStatus): boolean {
  return COMPLAINT_TRANSITIONS[from].includes(to);
}

/** shortcut: a holding deadline until the complaints SOP sets one (Blockers). */
export const DEFAULT_RESPONSE_DAYS = 5;

export function defaultResponseDue(today: Date): Date {
  return addDays(today, DEFAULT_RESPONSE_DAYS);
}

export function isComplaintOverdue(c: { status: ComplaintStatus; responseDueOn: Date }, today: Date): boolean {
  return c.status === "OPEN" && c.responseDueOn.getTime() < today.getTime();
}

// Clinical wording: a complaint may mention the clinic or a doctor, but never what
// is wrong with someone. Narrower than the incident guard on purpose.
const CLINICAL_WORDS =
  /\b(sick|ill(ness)?|unwell|pain|fever|vomit\w*|diarrh\w*|injur\w*|faint\w*|symptom\w*|diagnos\w*|blood (test|pressure|sugar)|allerg\w*|prescri\w*|pregnan\w*|bleed\w*|infection|wound|tumou?r|cancer|diabet\w*)\b/i;

/** The agency reads the summary and the response: they hold no health details. */
export function complaintTextProblem(text: string | null): string | null {
  if (!text) return null;
  if (findMedicalClaims(text).length > 0 || CLINICAL_WORDS.test(text))
    return "Leave out health details: the agency can read this. Write what went wrong with the arrangements.";
  return null;
}

// --- AC9.4: serious findings ------------------------------------------------------

/** Done once MediVision's referral letter is given and, for an agency trip, the agency is told. */
export function seriousFindingsComplete(check: { referralLetterGiven: boolean; agencyInformed: boolean }, hasAgency: boolean): boolean {
  return check.referralLetterGiven && (!hasAgency || check.agencyInformed);
}
