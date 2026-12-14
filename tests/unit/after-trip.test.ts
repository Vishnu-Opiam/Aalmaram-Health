import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { findMedicalClaims } from "@/domain/ai/safety";
import { tripEventTitle } from "@/domain/bookings/ops";
import { businessReport, feeTotal } from "@/domain/reports/business";
import {
  approvalProblem,
  dateTransitions,
  FEEDBACK_CONSENT_VERSION,
  feedbackOpen,
  incidentNoteProblem,
  incidentSummaryLine,
  nextConsents,
  resolutionProblem,
  tripDayNumber,
} from "@/domain/trips/after-trip";
import { SUMMARY_MEDICAL_LINE, summaryLayout, tripSummary } from "@/domain/trips/summary";
import { FEEDBACK_COPY, TODAY_COPY } from "@/content/portal/feedback";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const trip = { startDate: day("2027-03-01"), endDate: day("2027-03-08") };

describe("status by date (AC8.1)", () => {
  it("starts on day one and completes the day after the last", () => {
    expect(dateTransitions({ ...trip, status: "READY" }, day("2027-02-28"))).toEqual([]);
    expect(dateTransitions({ ...trip, status: "READY" }, day("2027-03-01"))).toEqual(["IN_PROGRESS"]);
    expect(dateTransitions({ ...trip, status: "IN_PROGRESS" }, day("2027-03-08"))).toEqual([]);
    expect(dateTransitions({ ...trip, status: "IN_PROGRESS" }, day("2027-03-09"))).toEqual(["COMPLETED"]);
    expect(dateTransitions({ ...trip, status: "READY" }, day("2027-03-20"))).toEqual(["IN_PROGRESS", "COMPLETED"]);
  });
  it("never moves a trip that is not ready or under way", () => {
    for (const status of ["PLANNING", "AWAITING_PAYMENT", "BOOKING", "COMPLETED", "CANCELLED"] as const) {
      expect(dateTransitions({ ...trip, status }, day("2027-03-20"))).toEqual([]);
    }
  });
  it("numbers trip days from 1", () => {
    expect(tripDayNumber(trip.startDate, day("2027-03-01"))).toBe(1);
    expect(tripDayNumber(trip.startDate, day("2027-03-03"))).toBe(3);
    expect(tripDayNumber(trip.startDate, day("2027-02-28"))).toBeNull();
  });
});

describe("incidents (AC8.3)", () => {
  it("keeps notes to logistics and a referral bare", () => {
    expect(incidentNoteProblem("LATE_TRANSFER", "Driver stuck at the ferry, 40 minutes late")).toBeNull();
    expect(incidentNoteProblem("ITEM_RESCHEDULED", "Results consultation moved to the afternoon at the clinic")).toBeNull();
    expect(incidentNoteProblem("OTHER_LOGISTICS", "Felt unwell after lunch")).toMatch(/logistics/);
    expect(incidentNoteProblem("OTHER_LOGISTICS", "Taken to hospital")).toMatch(/logistics/);
    expect(incidentNoteProblem("VENDOR_ISSUE", "They said the massage would cure her back")).toMatch(/logistics/);
    expect(incidentNoteProblem("REFERRED_TO_MEDIVISION", "anything at all")).toMatch(/no note/);
    expect(incidentNoteProblem("REFERRED_TO_MEDIVISION", null)).toBeNull();
  });
  it("closes a referral only as handed over", () => {
    expect(resolutionProblem("REFERRED_TO_MEDIVISION", "REFERRED")).toBeNull();
    expect(resolutionProblem("REFERRED_TO_MEDIVISION", "RESOLVED")).not.toBeNull();
    expect(resolutionProblem("ROOM_CHANGE", "REFERRED")).not.toBeNull();
  });
  it("words the agency's line from fixed labels", () => {
    expect(incidentSummaryLine({ kind: "LATE_TRANSFER", resolution: null, day: 3 })).toBe("Late transfer on day 3: being handled");
    expect(incidentSummaryLine({ kind: "ROOM_CHANGE", resolution: "RESOLVED", day: null })).toBe("Room change: resolved");
    expect(incidentSummaryLine({ kind: "REFERRED_TO_MEDIVISION", resolution: "REFERRED", day: 4 })).toBe("Referred to MediVision on day 4");
    expect(tripEventTitle.TRIP_STARTED()).toBe("The trip is under way");
  });
});

describe("feedback consent (AC8.5)", () => {
  const now = new Date("2027-03-10T10:00:00Z");
  const earlier = new Date("2027-03-09T10:00:00Z");
  const none = { quoteConsentAt: null, photoConsentAt: null, gpConsentAt: null, consentVersion: null, approvedAt: null };

  it("opens from the last day", () => {
    expect(feedbackOpen({ status: "IN_PROGRESS", endDate: trip.endDate }, day("2027-03-07"))).toBe(false);
    expect(feedbackOpen({ status: "IN_PROGRESS", endDate: trip.endDate }, day("2027-03-08"))).toBe(true);
    expect(feedbackOpen({ status: "COMPLETED", endDate: trip.endDate }, day("2027-03-01"))).toBe(true);
    expect(feedbackOpen({ status: "READY", endDate: trip.endDate }, day("2027-04-01"))).toBe(false);
  });

  it("stamps new consent with the current wording, keeps old consent as given", () => {
    const first = nextConsents(none, { quote: true, photos: false, gp: false }, now);
    expect(first).toMatchObject({ quoteConsentAt: now, photoConsentAt: null, consentVersion: FEEDBACK_CONSENT_VERSION, withdrawn: false });
    const kept = nextConsents({ ...none, quoteConsentAt: earlier, consentVersion: "2026-01-old", approvedAt: earlier }, { quote: true, photos: false, gp: false }, now);
    expect(kept).toMatchObject({ quoteConsentAt: earlier, consentVersion: "2026-01-old", approvedAt: earlier });
  });

  it("clears approval when quote consent is withdrawn, and the version when nothing is left", () => {
    const out = nextConsents({ ...none, quoteConsentAt: earlier, consentVersion: "v1", approvedAt: earlier }, { quote: false, photos: false, gp: false }, now);
    expect(out).toMatchObject({ quoteConsentAt: null, approvedAt: null, consentVersion: null, withdrawn: true });
  });

  it("approves only consented, non-empty words without health claims", () => {
    expect(approvalProblem({ quoteConsentAt: null, comment: "Lovely" }, "Ann, Leeds")).toMatch(/agreed/);
    expect(approvalProblem({ quoteConsentAt: now, comment: " " }, "Ann, Leeds")).toMatch(/no words/);
    expect(approvalProblem({ quoteConsentAt: now, comment: "Lovely" }, "")).toMatch(/credit/);
    expect(approvalProblem({ quoteConsentAt: now, comment: "It cured my back" }, "Ann, Leeds")).toMatch(/health claim/);
    expect(approvalProblem({ quoteConsentAt: now, comment: "Calm and well organised" }, "Ann, Leeds")).toBeNull();
  });
});

describe("agency trip summary (AC8.4)", () => {
  const summary = tripSummary({
    tripName: "Kerala week (demo)",
    travellerName: "Rhea Moss (demo)",
    travellers: 1,
    ...trip,
    items: [
      { title: "Fort Kochi heritage walk", startsAt: new Date("2027-03-06T03:30:00Z"), booking: "CONFIRMED" },
      { title: "Health day 1: samples at your hotel", startsAt: new Date("2027-03-02T01:30:00Z"), booking: "CONFIRMED" },
      { title: "Backwater cruise", startsAt: new Date("2027-03-05T04:00:00Z"), booking: "CANCELLED" },
    ],
    agencyLines: ["Stay (demo)"],
    incidents: [{ kind: "LATE_TRANSFER", resolution: "RESOLVED", occurredOn: day("2027-03-02") }],
    milestones: [{ title: "Arrived in Kerala", at: new Date("2027-03-01T08:00:00Z") }],
    feedbackScore: 5,
  });

  it("lists only what was delivered, by day, with fixed incident lines", () => {
    expect(summary.days.map((d) => [d.dayNumber, d.items])).toEqual([
      [2, ["Health day 1: samples at your hotel"]],
      [6, ["Fort Kochi heritage walk"]],
    ]);
    expect(summary.bookings).toEqual({ booked: 2, cancelled: 1, byAgency: 1 });
    expect(summary.incidents).toEqual(["Late transfer on day 2: resolved"]);
  });

  it("lays out a PDF with the medical line and no claims", () => {
    const pages = summaryLayout(summary, { name: "Aal Care" });
    const text = pages.flat().flatMap((s) => (s.op === "text" ? [s.text] : [])).join("\n");
    expect(text).toContain("Late transfer on day 2: resolved");
    expect(text).toContain("5 out of 5");
    expect(text).toContain(SUMMARY_MEDICAL_LINE.slice(0, 40));
    expect(findMedicalClaims(text)).toEqual([]);
    expect(pages).toMatchSnapshot();
  });
});

describe("business report (AC8.7)", () => {
  const D = (v: string) => new Prisma.Decimal(v);
  it("counts fee revenue less credit notes, ignoring void documents", () => {
    expect(
      feeTotal([
        { amountGbp: D("500"), invoiceKind: "INVOICE", invoiceStatus: "PAID", channel: "Direct" },
        { amountGbp: D("500"), invoiceKind: "INVOICE", invoiceStatus: "VOID", channel: "Direct" },
        { amountGbp: D("120.50"), invoiceKind: "CREDIT_NOTE", invoiceStatus: "ISSUED", channel: "Direct" },
      ]).toString(),
    ).toBe("379.5");
  });

  it("groups by channel with conversion and on-time bookings", () => {
    const r = businessReport({
      trips: [
        { id: "a", status: "COMPLETED", channel: "Harbour" },
        { id: "b", status: "PLANNING", channel: "Harbour" },
        { id: "c", status: "BOOKING", channel: "Direct" },
      ],
      proposals: [
        { tripId: "a", status: "APPROVED" },
        { tripId: "b", status: "SENT" },
        { tripId: "b", status: "WITHDRAWN" },
      ],
      feeLines: [],
      bookings: [
        { dueBy: new Date("2027-01-02"), confirmedAt: new Date("2027-01-01") },
        { dueBy: new Date("2027-01-02"), confirmedAt: new Date("2027-01-03") },
      ],
      healthPlacements: [
        { tripId: "a", count: 1 },
        { tripId: "c", count: 3 },
      ],
    });
    expect(r.byChannel.map((c) => c.channel)).toEqual(["Direct", "Harbour"]);
    expect(r.byChannel[1]).toMatchObject({ trips: 2, completed: 1, planning: 1, proposed: 2, approved: 1, conversion: 50 });
    expect(r.byChannel[0]).toMatchObject({ live: 1, conversion: null });
    expect(r.bookings).toEqual({ confirmed: 2, onTime: 1, onTimeRate: 50 });
    expect(r.healthDays).toEqual({ placed: 2, rescheduled: 1 });
  });
});

describe("traveller wording (AC8.2, AC8.5)", () => {
  it("makes no medical claims", () => {
    const all = [...Object.values(FEEDBACK_COPY), ...Object.values(TODAY_COPY)].map((v) => (typeof v === "function" ? v("Harbour") : v));
    expect(findMedicalClaims(all.join("\n"))).toEqual([]);
  });
});
