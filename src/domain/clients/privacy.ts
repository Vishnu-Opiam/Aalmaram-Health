import type { TripStatus } from "@prisma/client";

/**
 * Privacy rules (ACX.3): when a client's personal data can be erased, and how long
 * records we no longer need are kept. These are mechanics, not a legal position: the
 * periods are holding values until a lawyer sets them (PROGRESS.md → Blockers).
 */

/** Trips that are being paid for, booked or travelled: erasing mid-way would strand bookings and money. */
const LIVE: TripStatus[] = ["AWAITING_PAYMENT", "BOOKING", "READY", "IN_PROGRESS"];

export function erasureBlocker(trips: { status: TripStatus }[]): string | null {
  const live = trips.filter((t) => LIVE.includes(t.status)).length;
  return live === 0 ? null : `This client has ${live === 1 ? "a trip" : `${live} trips`} being paid for, booked or travelled. Finish or cancel ${live === 1 ? "it" : "them"} first.`;
}

/** shortcut: one holding period for leads and agency enquiries; replace with the lawyer's periods per record type. */
export const RETENTION_MONTHS = 24;

export function retentionCutoff(now: Date, months = RETENTION_MONTHS): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return cutoff;
}

export const ERASED_NAME = "Erased client";
export const ERASED_TEXT = "Erased.";
export const erasedEmail = (clientId: string) => `erased-${clientId}@erased.invalid`;
