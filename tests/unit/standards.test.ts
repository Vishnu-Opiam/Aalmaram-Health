import { describe, expect, it } from "vitest";
import { vettingClaim } from "@/content/claims";
import { orderStandards, standardTextProblem } from "@/domain/site/standards";
import {
  canMoveComplaint,
  complaintTextProblem,
  defaultResponseDue,
  isComplaintOverdue,
  seriousFindingsComplete,
} from "@/domain/trips/complaints";
import { defaultNextReview, isVettingCurrent, vettingProblem, vettingState } from "@/domain/vendors/vetting";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const today = day("2026-12-15");

describe("vendor vetting (AC9.1)", () => {
  it("counts a licence-checked record up to and including its review day", () => {
    expect(isVettingCurrent({ licenceChecked: true, nextReviewDue: day("2026-12-15") }, today)).toBe(true);
    expect(isVettingCurrent({ licenceChecked: true, nextReviewDue: day("2026-12-14") }, today)).toBe(false);
    expect(isVettingCurrent({ licenceChecked: false, nextReviewDue: day("2027-12-15") }, today)).toBe(false);
  });

  it("says where a vendor stands from all its records", () => {
    expect(vettingState([], today)).toBe("NONE");
    expect(vettingState([{ licenceChecked: false, nextReviewDue: day("2027-06-01") }], today)).toBe("NONE");
    expect(vettingState([{ licenceChecked: true, nextReviewDue: day("2026-11-01") }], today)).toBe("EXPIRED");
    expect(vettingState([{ licenceChecked: true, nextReviewDue: day("2027-01-05") }], today)).toBe("DUE_SOON");
    // An older lapsed record does not spoil a newer current one.
    expect(
      vettingState(
        [
          { licenceChecked: true, nextReviewDue: day("2026-01-01") },
          { licenceChecked: true, nextReviewDue: day("2027-12-01") },
        ],
        today,
      ),
    ).toBe("CURRENT");
  });

  it("reviews a year after the visit by default, and checks the dates", () => {
    expect(defaultNextReview(day("2026-03-10"))).toEqual(day("2027-03-10"));
    const visit = { visitedInPersonAt: day("2026-12-01"), licenceChecked: true, nextReviewDue: day("2027-12-01") };
    expect(vettingProblem(visit, today)).toBeNull();
    expect(vettingProblem({ ...visit, visitedInPersonAt: day("2026-12-20") }, today)).toMatch(/has happened/);
    expect(vettingProblem({ ...visit, nextReviewDue: day("2026-11-30") }, today)).toMatch(/after the visit/);
    expect(vettingProblem({ ...visit, nextReviewDue: day("2029-12-01") }, today)).toMatch(/two years/);
  });
});

describe("the trust strip's vetting line (AC9.2)", () => {
  it("shows only once every bookable provider is checked, while the claim is unapproved", () => {
    expect(vettingClaim(false)).toBeNull();
    expect(vettingClaim(true)).toBe("Licensed providers, checked in person");
  });
});

describe("SOP summaries (AC9.3)", () => {
  it("refuses medical and compliance claims", () => {
    expect(standardTextProblem("Someone from our team visits every provider in person.")).toBeNull();
    expect(standardTextProblem("Our partners diagnose problems early.")).toMatch(/medical claim/);
    expect(standardTextProblem("We are fully GDPR compliant.")).toMatch(/compliance/);
  });

  it("keeps the six procedures in a fixed order", () => {
    expect(orderStandards([{ key: "COMPLAINTS" }, { key: "PARTNER_ONBOARDING" }, { key: "DATA_HANDLING" }]).map((s) => s.key)).toEqual([
      "PARTNER_ONBOARDING",
      "DATA_HANDLING",
      "COMPLAINTS",
    ]);
  });
});

describe("complaints (AC9.5)", () => {
  it("moves only forward", () => {
    expect(canMoveComplaint("OPEN", "RESPONDED")).toBe(true);
    expect(canMoveComplaint("OPEN", "CLOSED")).toBe(true);
    expect(canMoveComplaint("RESPONDED", "CLOSED")).toBe(true);
    expect(canMoveComplaint("RESPONDED", "OPEN")).toBe(false);
    expect(canMoveComplaint("CLOSED", "RESPONDED")).toBe(false);
    expect(canMoveComplaint("RESPONDED", "RESPONDED")).toBe(false);
  });

  it("is overdue only while open and past its date", () => {
    expect(defaultResponseDue(today)).toEqual(day("2026-12-20"));
    expect(isComplaintOverdue({ status: "OPEN", responseDueOn: day("2026-12-14") }, today)).toBe(true);
    expect(isComplaintOverdue({ status: "OPEN", responseDueOn: day("2026-12-15") }, today)).toBe(false);
    expect(isComplaintOverdue({ status: "RESPONDED", responseDueOn: day("2026-12-01") }, today)).toBe(false);
  });

  it("keeps health details out of what the agency reads", () => {
    expect(complaintTextProblem("The doctor kept us waiting an hour at the clinic.")).toBeNull();
    expect(complaintTextProblem("Results arrived two days late.")).toBeNull();
    expect(complaintTextProblem("She was unwell and the driver did not wait.")).toMatch(/health details/);
    expect(complaintTextProblem("They diagnosed diabetes.")).toMatch(/health details/);
    expect(complaintTextProblem(null)).toBeNull();
  });
});

describe("serious findings (AC9.4)", () => {
  it("is complete with the referral letter, and the agency told when there is one", () => {
    expect(seriousFindingsComplete({ referralLetterGiven: true, agencyInformed: false }, false)).toBe(true);
    expect(seriousFindingsComplete({ referralLetterGiven: true, agencyInformed: false }, true)).toBe(false);
    expect(seriousFindingsComplete({ referralLetterGiven: true, agencyInformed: true }, true)).toBe(true);
    expect(seriousFindingsComplete({ referralLetterGiven: false, agencyInformed: true }, true)).toBe(false);
  });
});
