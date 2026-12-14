import type { IncidentKind, IncidentResolution, TripStatus } from "@prisma/client";
import { findMedicalClaims } from "@/domain/ai/safety";

/**
 * During and after the trip (AC8): status by date, logistics incidents,
 * feedback consent and testimonials. Framework-free; the services in
 * src/lib/services/after-trip.ts apply these to the database.
 */

const DAY = 24 * 60 * 60 * 1000;

// --- AC8.1: the calendar moves the trip ---------------------------------------

/**
 * Where the calendar alone takes a trip (the daily run): a ready trip is under
 * way from its first day; a trip under way is completed the day after its last.
 * A ready trip whose dates are already past goes both steps. Staff milestones
 * (arrived, left Kerala) can do the same earlier; this only catches up.
 */
export function dateTransitions(trip: { status: TripStatus; startDate: Date; endDate: Date }, today: Date): TripStatus[] {
  const steps: TripStatus[] = [];
  let status = trip.status;
  if (status === "READY" && today.getTime() >= trip.startDate.getTime()) steps.push((status = "IN_PROGRESS"));
  if (status === "IN_PROGRESS" && today.getTime() > trip.endDate.getTime()) steps.push("COMPLETED");
  return steps;
}

/** Day number of a date within a trip (1-based), or null outside it. */
export function tripDayNumber(startDate: Date, date: Date): number | null {
  const n = Math.round((date.getTime() - startDate.getTime()) / DAY) + 1;
  return n >= 1 ? n : null;
}

// --- AC8.3: incidents, logistics only -----------------------------------------

export const INCIDENT_KIND_LABELS: Record<IncidentKind, string> = {
  LATE_TRANSFER: "Late transfer",
  ROOM_CHANGE: "Room change",
  ITEM_RESCHEDULED: "Item moved to another time",
  ITEM_MISSED: "Item missed",
  VENDOR_ISSUE: "Problem with a provider",
  LOST_PROPERTY: "Lost property",
  TRAVEL_DISRUPTION: "Travel disruption",
  REFERRED_TO_MEDIVISION: "Referred to MediVision",
  OTHER_LOGISTICS: "Other logistics",
};

export const INCIDENT_RESOLUTION_LABELS: Record<IncidentResolution, string> = {
  RESOLVED: "Resolved",
  REPLACED: "Replaced with an alternative",
  REFUNDED: "Refunded",
  NO_ACTION_NEEDED: "No action needed",
  REFERRED: "Handed to MediVision",
};

/**
 * Checks a staff note before it is kept. A referral keeps no note at all (what
 * happened is the clinic's to know); any other note must be logistics, so
 * health wording is refused rather than stored.
 */
export function incidentNoteProblem(kind: IncidentKind, note: string | null): string | null {
  if (!note) return null;
  if (kind === "REFERRED_TO_MEDIVISION") return "A referral to MediVision keeps no note. Record only that it happened.";
  if (findMedicalClaims(note).length > 0 || HEALTH_WORDS.test(note))
    return "Keep the note to logistics. Anything about health goes to MediVision, not here.";
  return null;
}

// Words that turn a logistics note into a health record. Deliberately broad.
const HEALTH_WORDS =
  /\b(sick|ill(ness)?|unwell|pain|fever|vomit\w*|diarrh\w*|injur\w*|faint\w*|symptom\w*|diagnos\w*|blood|medic\w*|doctor|hospital|allerg\w*|prescri\w*|pregnan\w*|chest|heart|bleed\w*|infection|wound)\b/i;

/** A referral is always handed over; other kinds take any resolution but REFERRED. */
export function resolutionProblem(kind: IncidentKind, resolution: IncidentResolution): string | null {
  if (kind === "REFERRED_TO_MEDIVISION" && resolution !== "REFERRED") return "A referral is closed as handed to MediVision.";
  if (kind !== "REFERRED_TO_MEDIVISION" && resolution === "REFERRED") return "Only a referral is handed to MediVision.";
  return null;
}

/** The one line an agency sees for an incident: fixed wording, no note. */
export function incidentSummaryLine(i: { kind: IncidentKind; resolution: IncidentResolution | null; day: number | null }): string {
  const when = i.day ? ` on day ${i.day}` : "";
  // A referral is its own outcome: the agency learns nothing beyond the handover.
  if (i.kind === "REFERRED_TO_MEDIVISION") return `${INCIDENT_KIND_LABELS[i.kind]}${when}`;
  const outcome = i.resolution ? INCIDENT_RESOLUTION_LABELS[i.resolution].toLowerCase() : "being handled";
  return `${INCIDENT_KIND_LABELS[i.kind]}${when}: ${outcome}`;
}

// --- AC8.5: feedback, consent and testimonials ----------------------------------

/**
 * The wording travellers consent under. Bump it when the consent text in
 * src/content/portal/feedback.ts changes: consents given under an older version
 * stay recorded with that version.
 */
export const FEEDBACK_CONSENT_VERSION = "2026-12-holding";

/** Feedback opens on the last day of the trip and stays open afterwards. */
export function feedbackOpen(trip: { status: TripStatus; endDate: Date }, today: Date): boolean {
  if (trip.status === "COMPLETED") return true;
  return trip.status === "IN_PROGRESS" && today.getTime() >= trip.endDate.getTime();
}

export type Consents = { quote: boolean; photos: boolean; gp: boolean };

/**
 * The consent timestamps to store after a traveller's answer: a consent kept
 * keeps its original time (and version); a new one is stamped now; a withdrawn
 * one is cleared. Approval falls away when quote consent goes.
 */
export function nextConsents(
  current: { quoteConsentAt: Date | null; photoConsentAt: Date | null; gpConsentAt: Date | null; consentVersion: string | null; approvedAt: Date | null },
  wanted: Consents,
  now: Date,
) {
  const keep = (at: Date | null, yes: boolean) => (yes ? (at ?? now) : null);
  const quoteConsentAt = keep(current.quoteConsentAt, wanted.quote);
  const photoConsentAt = keep(current.photoConsentAt, wanted.photos);
  const gpConsentAt = keep(current.gpConsentAt, wanted.gp);
  const fresh =
    (wanted.quote && !current.quoteConsentAt) || (wanted.photos && !current.photoConsentAt) || (wanted.gp && !current.gpConsentAt);
  const any = quoteConsentAt || photoConsentAt || gpConsentAt;
  return {
    quoteConsentAt,
    photoConsentAt,
    gpConsentAt,
    consentVersion: !any ? null : fresh ? FEEDBACK_CONSENT_VERSION : current.consentVersion,
    approvedAt: quoteConsentAt ? current.approvedAt : null,
    withdrawn: Boolean((current.quoteConsentAt && !wanted.quote) || (current.photoConsentAt && !wanted.photos) || (current.gpConsentAt && !wanted.gp)),
  };
}

/** Why staff cannot publish this feedback as a testimonial, or null. */
export function approvalProblem(f: { quoteConsentAt: Date | null; comment: string | null }, attribution: string): string | null {
  if (!f.quoteConsentAt) return "The traveller has not agreed to be quoted.";
  if (!f.comment?.trim()) return "There are no words to quote.";
  if (!attribution.trim()) return "Add how to credit the quote, for example a first name and town.";
  if (findMedicalClaims(f.comment).length > 0) return "This quote makes a health claim, so the site cannot show it.";
  return null;
}
