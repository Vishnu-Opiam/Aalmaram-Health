import { describe, expect, it } from "vitest";
import {
  allBooked,
  bookingBlocker,
  bookingDueBy,
  bookingProgressLabel,
  isOverdue,
  milestoneStatus,
  tripEventTitle,
} from "@/domain/bookings/ops";
import { canTransition } from "@/domain/trips/status";
import { findMedicalClaims } from "@/domain/ai/safety";
import { GUEST_PLACEHOLDER, templateDraft } from "@/lib/ai/prompts/booking-request";

const now = new Date("2027-01-10T09:00:00.000Z");
const hours = (h: number) => new Date(now.getTime() + h * 3600_000);

describe("booking due dates", () => {
  it("gives a far-off item three days", () => {
    expect(bookingDueBy(hours(24 * 30), now)).toEqual(hours(72));
  });
  it("wants an answer two days before a near item", () => {
    expect(bookingDueBy(hours(24 * 4), now)).toEqual(hours(48));
  });
  it("never asks sooner than twelve hours, nor after the item starts", () => {
    expect(bookingDueBy(hours(30), now)).toEqual(hours(12));
    expect(bookingDueBy(hours(6), now)).toEqual(hours(6));
  });
});

describe("overdue and ready", () => {
  it("is overdue only while open and past due", () => {
    expect(isOverdue({ status: "REQUESTED", dueBy: hours(-1) }, now)).toBe(true);
    expect(isOverdue({ status: "DECLINED", dueBy: hours(-1) }, now)).toBe(true);
    expect(isOverdue({ status: "CONFIRMED", dueBy: hours(-1) }, now)).toBe(false);
    expect(isOverdue({ status: "PENDING", dueBy: hours(1) }, now)).toBe(false);
    expect(isOverdue({ status: "PENDING", dueBy: null }, now)).toBe(false);
  });
  it("is ready when every booking that counts is confirmed", () => {
    expect(allBooked(["CONFIRMED", "CONFIRMED"])).toBe(true);
    expect(allBooked(["CONFIRMED", "CANCELLED"])).toBe(true);
    expect(allBooked(["CONFIRMED", "REQUESTED"])).toBe(false);
    expect(allBooked(["CANCELLED"])).toBe(false);
    expect(allBooked([])).toBe(false);
  });
  it("lets BOOKING move to READY and milestones move the trip on", () => {
    expect(canTransition("BOOKING", "READY")).toBe(true);
    expect(canTransition("PLANNING", "READY")).toBe(false);
    expect(milestoneStatus("ARRIVED", "READY")).toBe("IN_PROGRESS");
    expect(milestoneStatus("ARRIVED", "IN_PROGRESS")).toBeNull();
    expect(milestoneStatus("DEPARTED", "IN_PROGRESS")).toBe("COMPLETED");
    expect(milestoneStatus("HEALTH_DAY_DONE", "IN_PROGRESS")).toBeNull();
  });
});

describe("starting to book", () => {
  const base = { status: "AWAITING_PAYMENT" as const, caseManagerId: "u1", confirmed: true, items: 3, deposit: "paid" as const };
  it("needs an approved plan, a case manager and something to book", () => {
    expect(bookingBlocker(base)).toBeNull();
    expect(bookingBlocker({ ...base, status: "PLANNING" })).toMatch(/approved/);
    expect(bookingBlocker({ ...base, caseManagerId: null })).toMatch(/case manager/);
    expect(bookingBlocker({ ...base, confirmed: false })).toMatch(/locked/);
    expect(bookingBlocker({ ...base, items: 0 })).toMatch(/nothing/);
  });
  it("waits for the deposit unless an admin waived it", () => {
    expect(bookingBlocker({ ...base, deposit: "no-invoice" })).toMatch(/invoice/);
    expect(bookingBlocker({ ...base, deposit: "due" })).toMatch(/deposit/);
    expect(bookingBlocker({ ...base, deposit: "waived" })).toBeNull();
  });
});

describe("what agencies see", () => {
  it("shows progress, never the vendor's details", () => {
    expect(bookingProgressLabel("PENDING")).toBe("Being booked");
    expect(bookingProgressLabel("REQUESTED")).toBe("Being booked");
    expect(bookingProgressLabel("CONFIRMED")).toBe("Booked");
    expect(bookingProgressLabel("DECLINED")).toBe("Finding an alternative");
  });
  it("writes timeline titles from fixed wording with no results or health content", () => {
    const titles = [
      tripEventTitle.CASE_MANAGER_ASSIGNED("Arjun"),
      tripEventTitle.BOOKING_STARTED(),
      tripEventTitle.ITEM_CONFIRMED("Kathakali evening"),
      tripEventTitle.TRIP_READY(),
      tripEventTitle.HEALTH_DAY_DONE(2),
      tripEventTitle.CONSULTATION_DONE(),
    ];
    for (const t of titles) {
      expect(findMedicalClaims(t)).toEqual([]);
      expect(t).not.toMatch(/result(s)? (show|are|were)|normal|abnormal|diagnos/i);
    }
    expect(tripEventTitle.HEALTH_DAY_DONE(2)).toBe("Health day 2 done");
  });
});

describe("booking request template", () => {
  const draft = templateDraft({
    vendorName: "MediVision (demo)",
    place: "Kochi referral centre (demo)",
    item: "Health day 1: scans and checks",
    date: "Saturday, 13 February 2027",
    time: "08:30",
    durationMinutes: 210,
    guests: 2,
  });
  it("leaves the guest's name for later and states only the booking facts", () => {
    expect(draft.body).toContain(GUEST_PLACEHOLDER);
    expect(draft.body).toContain("2 guests");
    expect(draft.subject).toContain("13 February 2027 at 08:30");
    expect(findMedicalClaims(`${draft.subject}\n${draft.body}`)).toEqual([]);
    expect(draft.body).not.toMatch(/£|price|result|condition/i);
  });
});

describe("relative times", async () => {
  const { formatRelative } = await import("@/domain/shared/dates");
  it("reads past and future times", () => {
    const t = now.getTime();
    expect(formatRelative(hours(-72), t)).toBe("3 d ago");
    expect(formatRelative(hours(72), t)).toBe("in 3 d");
    expect(formatRelative(hours(5), t)).toBe("in 5 h");
    expect(formatRelative(now, t)).toBe("just now");
  });
});
