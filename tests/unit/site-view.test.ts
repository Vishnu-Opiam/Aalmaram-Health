import { describe, expect, it } from "vitest";
import { HEALTH_DAY_TEMPLATES, PACKAGE_TESTS } from "@/domain/health-check/package-document";
import { siteHealthDays, siteTestTables, weekEntries, whoFor } from "@/domain/health-check/site-view";
import { cleanInterests } from "@/domain/trips/interests";

const tests = PACKAGE_TESTS.map((t) => ({
  ...t,
  doctorAdvisedOnly: t.doctorAdvisedOnly ?? false,
  rules: (t.rules ?? []).map((r) => ({ sex: r.sex ?? "ANY", minAge: r.minAge ?? null, maxAge: r.maxAge ?? null, historyFlag: r.historyFlag ?? null, note: r.note ?? null })),
}));

describe("site view of the package", () => {
  const tables = siteTestTables(tests);

  it("reproduces the site's essential table, merging tests that tell you the same thing", () => {
    expect(tables.essential).toHaveLength(8);
    expect(tables.essential[1]).toEqual(["Fasting blood sugar and HbA1c", "Whether you have, or are heading towards, diabetes"]);
  });

  it("words who each age, sex and history test is for", () => {
    expect(Object.fromEntries(tables.byAgeSex)).toEqual({
      "PSA blood test": "Men aged 50 and over, after a talk with the doctor",
      "HPV test or smear test": "Women up to 64",
      Mammogram: "Women aged 50 to 71",
      "Bone density scan (DEXA)": "Women aged 65 and over, or younger women at higher risk",
      "Abdominal aortic ultrasound": "Men aged 65 and over",
      "Low-dose CT scan of the chest": "Current or former heavy smokers",
    });
    expect(whoFor([])).toBe("");
  });

  it("groups supporting tests by area in sentence case", () => {
    const byArea = Object.fromEntries(tables.supporting);
    expect(byArea.Blood).toMatch(/^Full blood count, thyroid, vitamin D, vitamin B12/);
    expect(byArea.Heart).toBe("ECG (heart tracing), 2D echo (heart scan), carotid Doppler, treadmill test if the doctor advises");
    expect(byArea["Urine and gut"]).toContain("H. pylori stool test");
  });

  it("builds the timetable from the health-day templates", () => {
    const days = siteHealthDays(HEALTH_DAY_TEMPLATES);
    expect(days.map((d) => d.day)).toEqual(["Health day 1", "Health day 2", "Health day 3"]);
    expect(days[0].items[0]).toEqual({ time: "7:00", text: "Blood draw and samples", place: "Your hotel room" });
  });

  it("lists a sample week with the health days as one entry where they fall", () => {
    const entries = weekEntries({
      healthStartDay: 3,
      days: [
        { day: 7, title: "Backwaters", text: "", photo: null },
        { day: 1, title: "Arrive", text: "", photo: "nets" },
        { day: 4, title: "Ignored: a health day", text: "", photo: null },
      ],
    });
    expect(entries.map((e) => e.when)).toEqual(["Day 1", "Days 3 to 5", "Day 7"]);
    expect(weekEntries({ healthStartDay: 2, days: [{ day: 1, title: "Arrive", text: "", photo: null }] }).at(-1)!.health).toBe(true);
  });
});

describe("interests", () => {
  it("keeps known keys once, in list order", () => {
    expect(cleanInterests(["food", "history", "food", "skydiving", 3])).toEqual(["history", "food"]);
  });
});
