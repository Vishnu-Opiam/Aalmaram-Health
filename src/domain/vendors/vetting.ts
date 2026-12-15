/**
 * Vendor vetting (AC9.1, AC9.2): an in-person visit and a licence check, valid
 * until its review date. Only a vendor with a current record may be added to a
 * trip, and the site says "checked in person" only when every bookable vendor
 * has one. Framework-free; src/lib/services/standards.ts applies it.
 */

export type VettingRecord = {
  visitedInPersonAt: Date;
  licenceChecked: boolean;
  nextReviewDue: Date;
};

/** A review is good up to and including its due day. A visit without a licence check never counts. */
export function isVettingCurrent(r: Pick<VettingRecord, "licenceChecked" | "nextReviewDue">, today: Date): boolean {
  return r.licenceChecked && r.nextReviewDue.getTime() >= today.getTime();
}

/** The same rule as a database filter, for `vettings: { some: … }`. */
export function currentVettingWhere(today: Date) {
  return { licenceChecked: true, nextReviewDue: { gte: today } };
}

export type VettingState = "CURRENT" | "DUE_SOON" | "EXPIRED" | "NONE";

export const VETTING_STATE_LABELS: Record<VettingState, string> = {
  CURRENT: "Checked",
  DUE_SOON: "Review due soon",
  EXPIRED: "Review overdue",
  NONE: "Not checked",
};

const DUE_SOON_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

/** Where a vendor stands, from all its records: the best current one wins. */
export function vettingState(records: Pick<VettingRecord, "licenceChecked" | "nextReviewDue">[], today: Date): VettingState {
  const current = records.filter((r) => isVettingCurrent(r, today));
  if (current.length === 0) return records.some((r) => r.licenceChecked) ? "EXPIRED" : "NONE";
  const latestDue = Math.max(...current.map((r) => r.nextReviewDue.getTime()));
  return latestDue - today.getTime() <= DUE_SOON_DAYS * DAY ? "DUE_SOON" : "CURRENT";
}

/** Default review date: a year after the visit. */
export function defaultNextReview(visit: Date): Date {
  const next = new Date(visit);
  next.setUTCFullYear(next.getUTCFullYear() + 1);
  return next;
}

/** Checks a new record before it is kept. Returns the first problem, or null. */
export function vettingProblem(input: VettingRecord, today: Date): string | null {
  if (input.visitedInPersonAt.getTime() > today.getTime()) return "Record a visit once it has happened.";
  if (input.nextReviewDue.getTime() <= input.visitedInPersonAt.getTime()) return "The next review must be after the visit.";
  if (input.nextReviewDue.getTime() - input.visitedInPersonAt.getTime() > 2 * 366 * DAY) return "Review at least every two years.";
  return null;
}

/** The message when an unchecked vendor's item is added to a trip. */
export const NOT_VETTED_MESSAGE = "is not available yet: we have not checked this provider in person.";
