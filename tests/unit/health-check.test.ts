import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { AGE_BAND_RANGE, indicativeTests, type EligibilityTest } from "@/domain/health-check/eligibility";
import {
  DOCUMENT_TOTALS,
  HEALTH_DAY_TEMPLATES,
  PACKAGE_DOCUMENT,
  PACKAGE_TESTS,
  PACKAGE_VARIANTS,
} from "@/domain/health-check/package-document";
import {
  assumedInternationalGbp,
  formatGbp,
  priceInForce,
  testSexOnly,
  toGbp,
  variantTotals,
  type PricedTest,
} from "@/domain/health-check/pricing";
import { departureLeavesRoom, healthStartWindow, planHealthDays } from "@/domain/health-check/schedule";

const tests: EligibilityTest[] = PACKAGE_TESTS.map((t, i) => ({
  name: t.name,
  plainName: t.plainName,
  whatItTellsYou: t.whatItTellsYou,
  tier: t.tier,
  doctorAdvisedOnly: t.doctorAdvisedOnly ?? false,
  sortOrder: i,
  rules: (t.rules ?? []).map((r) => ({
    sex: r.sex ?? "ANY",
    minAge: r.minAge ?? null,
    maxAge: r.maxAge ?? null,
    historyFlag: r.historyFlag ?? null,
    note: r.note ?? null,
  })),
}));

const names = (list: { test: EligibilityTest }[] | EligibilityTest[]) =>
  list.map((x) => ("test" in x ? x.test.name : x.name)).sort();

describe("indicative test list", () => {
  it("gives every traveller the essential and supporting tests", () => {
    const list = indicativeTests(tests, { sex: "FEMALE", age: 30 });
    expect(list.essential).toHaveLength(9);
    expect(list.supporting.map((t) => t.name)).toContain("Full blood count");
    expect(list.supporting.map((t) => t.name)).not.toContain("Treadmill test (TMT)");
    expect(names(list.ifDoctorAdvises)).toContain("Treadmill test (TMT)");
  });

  it.each([
    // [sex, age, expected "for you"]
    ["MALE", 49, []],
    ["MALE", 50, ["PSA"]],
    ["MALE", 64, ["PSA"]],
    ["MALE", 65, ["Abdominal aortic ultrasound", "PSA"]],
    ["FEMALE", 49, ["HPV test or Pap smear"]],
    ["FEMALE", 50, ["HPV test or Pap smear", "Mammogram"]],
    ["FEMALE", 64, ["HPV test or Pap smear", "Mammogram"]],
    ["FEMALE", 65, ["Bone density scan (DEXA)", "Mammogram"]],
    ["FEMALE", 71, ["Bone density scan (DEXA)", "Mammogram"]],
    ["FEMALE", 72, ["Bone density scan (DEXA)"]],
  ] as const)("%s aged %i gets %j by age and sex", (sex, age, expected) => {
    expect(names(indicativeTests(tests, { sex, age }).forYou)).toEqual([...expected].sort());
  });

  it("never decides history-dependent tests: they read 'if your doctor advises'", () => {
    const man = indicativeTests(tests, { sex: "MALE", age: 55 });
    expect(names(man.ifDoctorAdvises)).toContain("Low-dose CT chest");
    expect(names(man.forYou)).not.toContain("Low-dose CT chest");
    const youngerWoman = indicativeTests(tests, { sex: "FEMALE", age: 55 });
    expect(names(youngerWoman.ifDoctorAdvises)).toContain("Bone density scan (DEXA)");
    expect(names(indicativeTests(tests, { sex: "MALE", age: 55 }).ifDoctorAdvises)).not.toContain("Bone density scan (DEXA)");
  });

  it("works from age bands, which never straddle a rule boundary", () => {
    const band = indicativeTests(tests, { sex: "FEMALE", age: AGE_BAND_RANGE["50_64"] });
    expect(names(band.forYou)).toEqual(["HPV test or Pap smear", "Mammogram"]);
    const older = indicativeTests(tests, { sex: "MALE", age: AGE_BAND_RANGE["65_71"] });
    expect(names(older.forYou)).toEqual(["Abdominal aortic ultrasound", "PSA"]);
  });
});

const priced: PricedTest[] = PACKAGE_TESTS.map((t) => ({
  sexOnly: testSexOnly((t.rules ?? []).map((r) => ({ sex: r.sex ?? "ANY", historyFlag: r.historyFlag ?? null }))),
  inComparison: t.price?.inComparison ?? false,
  ukPrivatePriceGbp: t.price?.ukGbp !== undefined ? new Prisma.Decimal(t.price.ukGbp) : null,
  partnerPriceInr: t.price?.inr !== undefined ? new Prisma.Decimal(t.price.inr) : null,
}));

describe("package pricing", () => {
  it.each(PACKAGE_VARIANTS)("reproduces the document's %s totals", (variant) => {
    const totals = variantTotals(priced, variant);
    expect(totals.ukGbp.toNumber()).toBe(DOCUMENT_TOTALS.ukGbp[variant]);
    expect(totals.partnerInr.toNumber()).toBe(DOCUMENT_TOTALS.partnerInr[variant]);
    const intl = assumedInternationalGbp(totals.partnerInr, PACKAGE_DOCUMENT.assumedInternationalMultiplier, PACKAGE_DOCUMENT.fx.rate);
    expect(Math.round(intl.toNumber())).toBe(DOCUMENT_TOTALS.assumedInternationalGbp[variant]);
  });

  it("converts through a stored rate and passes pounds through", () => {
    expect(toGbp(1210, "INR", { INR: 121 }).toNumber()).toBe(10);
    expect(toGbp("12.50", "GBP", {}).toNumber()).toBe(12.5);
    expect(() => toGbp(1, "USD", { INR: 121 })).toThrow(/USD/);
  });

  it("picks the price in force, never a future one", () => {
    const rows = [
      { variant: "CORE" as const, effectiveFrom: new Date("2026-12-01"), v: 1 },
      { variant: "CORE" as const, effectiveFrom: new Date("2026-12-10"), v: 2 },
      { variant: "CORE" as const, effectiveFrom: new Date("2027-02-01"), v: 3 },
      { variant: "MALE" as const, effectiveFrom: new Date("2026-12-12"), v: 4 },
    ];
    expect(priceInForce(rows, "CORE", new Date("2026-12-14"))?.v).toBe(2);
    expect(priceInForce(rows, "FEMALE", new Date("2026-12-14"))).toBeNull();
  });

  it("formats pounds", () => {
    expect(formatGbp(2560)).toBe("£2,560");
    expect(formatGbp("454.10")).toBe("£454.10");
  });
});

describe("health days scheduler", () => {
  const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
  const days = HEALTH_DAY_TEMPLATES;

  it("never starts on arrival day", () => {
    const plan = planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-08"), days });
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.healthStart.toISOString().slice(0, 10)).toBe("2027-02-02");
    expect(plan.blocks[0].startsAt.toISOString()).toBe("2027-02-02T07:00:00.000Z");
    expect(plan.blocks[0].fasting).toBe(true);
    expect(plan.blocks.at(-1)?.startsAt.toISOString()).toBe("2027-02-04T10:00:00.000Z");
  });

  it("rejects a chosen start on arrival day", () => {
    const plan = planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-08"), chosenStart: utc("2027-02-01"), days });
    expect(plan.ok).toBe(false);
    if (plan.ok) return;
    expect(plan.problems[0]).toMatch(/arrival day/);
  });

  it("accepts a start anywhere in the week", () => {
    const plan = planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-08"), chosenStart: utc("2027-02-05"), days });
    expect(plan.ok).toBe(true);
  });

  it("rejects day 3 on departure day with an early flight, allows it with a late one", () => {
    const base = { startDate: utc("2027-02-01"), endDate: utc("2027-02-05"), chosenStart: utc("2027-02-03"), days };
    const early = planHealthDays({ ...base, departureTime: "09:00" });
    expect(early.ok).toBe(false);
    if (!early.ok) expect(early.problems[0]).toMatch(/departure day/);
    expect(departureLeavesRoom("15:59", days)).toBe(false);
    expect(planHealthDays({ ...base, departureTime: "16:00" }).ok).toBe(true);
  });

  it("rejects trips too short for three health days", () => {
    const plan = planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-03"), days });
    expect(plan.ok).toBe(false);
    expect(healthStartWindow({ startDate: utc("2027-02-01"), endDate: utc("2027-02-03"), days })).toBeNull();
    // Four days with a late flight just fits: arrive, then three health days ending on departure day.
    expect(planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-04"), departureTime: "22:00", days }).ok).toBe(true);
  });

  it("rejects a start whose last day falls after the trip", () => {
    const plan = planHealthDays({ startDate: utc("2027-02-01"), endDate: utc("2027-02-08"), chosenStart: utc("2027-02-07"), days });
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.problems[0]).toMatch(/after the trip ends/);
  });
});
