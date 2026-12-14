import type { TestArea, TestTier } from "@prisma/client";
import { describeRule, type EligibilityRule } from "./eligibility";

/**
 * The package as the public site shows it (AC2.9): plain-language test tables
 * and the health-day timetable, built from package data so staff edit them in
 * /admin/health-check. Pure, so the site's fallback (the package document) and
 * the database go through the same wording.
 */

export type SiteTest = {
  plainName: string;
  whatItTellsYou: string;
  tier: TestTier;
  area: TestArea;
  doctorAdvisedOnly: boolean;
  rules: Pick<EligibilityRule, "sex" | "minAge" | "maxAge" | "historyFlag" | "note">[];
};

export type SiteTables = {
  essential: [string, string][];
  byAgeSex: [string, string][];
  supporting: [string, string][];
};

const AREA_LABEL: Record<TestArea, string> = {
  MEASURE: "Measurements",
  BLOOD: "Blood",
  URINE_GUT: "Urine and gut",
  HEART: "Heart",
  LUNGS: "Lungs",
  SENSES: "Senses",
  SCANS: "Scans",
};

/** "Thyroid" reads "thyroid" mid-sentence; "ECG", "CRP" and "H. pylori" keep their capitals. */
function midSentence(name: string): string {
  return /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;
}

const bare = (name: string) => name.replace(/\s*\([^)]*\)$/, "");

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Who a test is for, from its rules: "Women aged 65 and over, or younger women at higher risk". */
export function whoFor(rules: SiteTest["rules"]): string {
  const parts = rules.map((r) => {
    // A history rule's note is the plain wording ("Current or former heavy smokers").
    if (r.historyFlag && r.note) return r.note;
    return r.note ? `${describeRule(r)}, ${lowerFirst(r.note)}` : describeRule(r);
  });
  return parts.map((p, i) => (i === 0 ? p : lowerFirst(p))).join(", or ");
}

export function siteTestTables(tests: SiteTest[]): SiteTables {
  // Neighbouring essential tests that tell you the same thing share a row
  // ("Fasting blood sugar and HbA1c").
  const essential: [string, string][] = [];
  for (const t of tests.filter((t) => t.tier === "ESSENTIAL")) {
    const last = essential.at(-1);
    // Merged names drop their explanations, which the shared row already gives.
    if (last && last[1] === t.whatItTellsYou) last[0] = `${bare(last[0])} and ${bare(t.plainName)}`;
    else essential.push([t.plainName, t.whatItTellsYou]);
  }

  const byAgeSex = tests
    .filter((t) => t.tier === "BY_AGE_SEX_HISTORY")
    .map((t): [string, string] => [t.plainName, t.rules.length ? whoFor(t.rules) : "If the doctor advises it"]);

  const areas = new Map<TestArea, string[]>();
  for (const t of tests.filter((t) => t.tier === "SUPPORTING")) {
    const list = areas.get(t.area) ?? [];
    list.push(t.doctorAdvisedOnly ? `${midSentence(t.plainName)} if the doctor advises` : midSentence(t.plainName));
    areas.set(t.area, list);
  }
  const supporting = [...areas].map(([area, names]): [string, string] => {
    const text = names.join(", ");
    return [AREA_LABEL[area], text.charAt(0).toUpperCase() + text.slice(1)];
  });

  return { essential, byAgeSex, supporting };
}

export type SiteHealthDay = { day: string; title: string; description: string; items: { time: string; text: string; place: string }[] };

/** "07:00" reads "7:00" on the site. */
function displayTime(time: string): string {
  return time.replace(/^0(\d):/, "$1:");
}

export function siteHealthDays(
  days: { dayNumber: number; title: string; description: string; items: { time: string; place: string; what: string }[] }[],
): SiteHealthDay[] {
  return [...days]
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((d) => ({
      day: `Health day ${d.dayNumber}`,
      title: d.title,
      description: d.description,
      items: d.items.map((i) => ({ time: displayTime(i.time), text: i.what, place: i.place })),
    }));
}

export type WeekEntry = { when: string; title: string; text: string; photo: string | null; health: boolean };

/**
 * A sample week as the site lists it: the planned days in order with the three
 * health days as one entry where they fall. Days with nothing planned are left
 * out rather than shown empty.
 */
export function weekEntries(week: {
  healthStartDay: number;
  days: { day: number; title: string; text: string; photo: string | null }[];
}): WeekEntry[] {
  const first = week.healthStartDay;
  const health: WeekEntry = {
    when: `Days ${first} to ${first + 2}`,
    title: "Your three health days",
    text: "Samples at your hotel, one visit to the MediVision centre, then your results with a doctor.",
    photo: null,
    health: true,
  };
  const days = week.days
    .filter((d) => d.day < first || d.day > first + 2)
    .sort((a, b) => a.day - b.day)
    .map((d): WeekEntry => ({ when: `Day ${d.day}`, title: d.title, text: d.text, photo: d.photo, health: false }));
  const at = days.findIndex((d) => Number(d.when.slice(4)) > first);
  return at < 0 ? [...days, health] : [...days.slice(0, at), health, ...days.slice(at)];
}
