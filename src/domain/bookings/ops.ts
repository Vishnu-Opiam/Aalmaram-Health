import type { BookingStatus, TripEventType, TripStatus } from "@prisma/client";

/**
 * Booking operations (AC5): when a vendor should have answered, what counts
 * as overdue, when a trip is fully booked, and the fixed wording of the live
 * timeline. Framework-free; the service in src/lib/services/operations.ts
 * applies these to the database.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/**
 * A vendor should confirm within three days, and at least two days before the
 * item itself; never sooner than twelve hours from now, and never after the
 * item starts.
 */
export function bookingDueBy(itemStartsAt: Date, now: Date): Date {
  let due = Math.min(now.getTime() + 3 * DAY, itemStartsAt.getTime() - 2 * DAY);
  due = Math.max(due, now.getTime() + 12 * HOUR);
  due = Math.min(due, itemStartsAt.getTime());
  return new Date(due);
}

const OPEN: BookingStatus[] = ["PENDING", "REQUESTED", "DECLINED"];

export function isOpenBooking(status: BookingStatus): boolean {
  return OPEN.includes(status);
}

export function isOverdue(booking: { status: BookingStatus; dueBy: Date | null }, now: Date): boolean {
  return isOpenBooking(booking.status) && booking.dueBy !== null && booking.dueBy.getTime() < now.getTime();
}

/** Every booking that still counts is confirmed (cancelled ones don't count; none at all is not ready). */
export function allBooked(statuses: BookingStatus[]): boolean {
  const live = statuses.filter((s) => s !== "CANCELLED");
  return live.length > 0 && live.every((s) => s === "CONFIRMED");
}

/** Why booking cannot start yet, or null when it can. */
export function bookingBlocker(trip: {
  status: TripStatus;
  caseManagerId: string | null;
  confirmed: boolean;
  items: number;
  /** AC6.3: booking starts only once the deposit is in, unless an admin waived it. */
  deposit: "no-invoice" | "due" | "paid" | "waived";
}): string | null {
  if (trip.status !== "AWAITING_PAYMENT") return "Booking starts once the plan is approved and waiting for payment.";
  if (!trip.confirmed) return "The plan must be confirmed and locked first.";
  if (!trip.caseManagerId) return "Assign a case manager before booking starts.";
  if (trip.items === 0) return "There is nothing in the plan to book.";
  if (trip.deposit === "no-invoice") return "Issue the invoice first.";
  if (trip.deposit === "due") return "Waiting for the deposit. Booking starts by itself once it is recorded.";
  return null;
}

/** Live trips the ops board follows, in stage order. */
export const LIVE_STAGES: TripStatus[] = ["AWAITING_PAYMENT", "BOOKING", "READY", "IN_PROGRESS"];

// --- The timeline ------------------------------------------------------------

/** Milestones staff record by hand during the trip (results are never part of them). */
export const MILESTONES = ["ARRIVED", "HEALTH_DAY_DONE", "CONSULTATION_DONE", "DEPARTED"] as const satisfies readonly TripEventType[];
export type Milestone = (typeof MILESTONES)[number];

export const MILESTONE_LABELS: Record<Milestone, string> = {
  ARRIVED: "Arrived in Kerala",
  HEALTH_DAY_DONE: "Health day done",
  CONSULTATION_DONE: "Results consultation done",
  DEPARTED: "Left Kerala",
};

/** The only titles a timeline event can carry. Inputs are names and numbers, never free text. */
export const tripEventTitle = {
  CASE_MANAGER_ASSIGNED: (name: string) => `${name} is your contact at Aal Care`,
  BOOKING_STARTED: () => "Booking has started",
  ITEM_CONFIRMED: (itemTitle: string) => `Booked: ${itemTitle}`,
  ITEM_REPLACING: (itemTitle: string) => `Finding an alternative for ${itemTitle}`,
  TRIP_READY: () => "Everything is booked",
  QUESTIONNAIRE_COMPLETE: () => "Health questionnaire completed",
  ARRIVED: () => MILESTONE_LABELS.ARRIVED,
  HEALTH_DAY_DONE: (day: number) => `Health day ${day} done`,
  CONSULTATION_DONE: () => MILESTONE_LABELS.CONSULTATION_DONE,
  DEPARTED: () => MILESTONE_LABELS.DEPARTED,
  TRIP_STARTED: () => "The trip is under way",
  TRIP_COMPLETED: () => "The trip is complete",
  // Incidents: the kind's label only (src/domain/trips/after-trip.ts), never the note.
  INCIDENT_LOGGED: (summary: string) => summary,
  INCIDENT_RESOLVED: (summary: string) => summary,
} satisfies Record<TripEventType, (...args: never[]) => string>;

/** The trip status a milestone moves the trip to, if any. */
export function milestoneStatus(milestone: Milestone, current: TripStatus): TripStatus | null {
  if (milestone === "ARRIVED" && current === "READY") return "IN_PROGRESS";
  if (milestone === "DEPARTED" && current === "IN_PROGRESS") return "COMPLETED";
  return null;
}

/** What an agency (or later, a traveller) sees of a booking: progress only. */
export function bookingProgressLabel(status: BookingStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "Booked";
    case "DECLINED":
      return "Finding an alternative";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Being booked";
  }
}
