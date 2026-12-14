import type { RuleSex, TestTier } from "@prisma/client";

/**
 * Which tests a traveller can expect, from an age and a sex only.
 *
 * This is an INDICATIVE list: a MediVision doctor approves each traveller's
 * final list from the questionnaire MediVision collects. History-dependent
 * tests (smoking, higher risk) are never decided here, because we never hold
 * that history: they read "if your doctor advises".
 */

export type EligibilityRule = {
  sex: RuleSex;
  minAge: number | null;
  maxAge: number | null;
  historyFlag: string | null;
  note: string | null;
};

export type EligibilityTest = {
  name: string;
  plainName: string;
  whatItTellsYou: string;
  tier: TestTier;
  doctorAdvisedOnly: boolean;
  sortOrder?: number;
  rules: EligibilityRule[];
};

export type TravellerSex = "MALE" | "FEMALE";

export type IndicativeList<T extends EligibilityTest = EligibilityTest> = {
  essential: T[];
  forYou: { test: T; note: string | null }[];
  ifDoctorAdvises: { test: T; note: string | null }[];
  supporting: T[];
};

/** Age bands the agency form offers; we store a band, never a birth date. */
export const AGE_BANDS = [
  { value: "UNDER_40", label: "Under 40", age: 35 },
  { value: "40_49", label: "40 to 49", age: 45 },
  { value: "50_64", label: "50 to 64", age: 57 },
  { value: "65_71", label: "65 to 71", age: 68 },
  { value: "72_PLUS", label: "72 and over", age: 75 },
] as const;

export type AgeBand = (typeof AGE_BANDS)[number]["value"];

/**
 * A band cannot answer "is 64 within HPV's range" exactly, so a band applies a
 * test only when the whole band is inside the rule; a band that straddles a
 * boundary (none of ours do) would fall to "if your doctor advises".
 */
export const AGE_BAND_RANGE: Record<AgeBand, [number, number]> = {
  UNDER_40: [18, 39],
  "40_49": [40, 49],
  "50_64": [50, 64],
  "65_71": [65, 71],
  "72_PLUS": [72, 120],
};

function sexMatches(rule: EligibilityRule, sex: TravellerSex) {
  return rule.sex === "ANY" || rule.sex === sex;
}

function ageWithin(rule: EligibilityRule, [low, high]: [number, number]) {
  return (rule.minAge === null || low >= rule.minAge) && (rule.maxAge === null || high <= rule.maxAge);
}

function ageOverlaps(rule: EligibilityRule, [low, high]: [number, number]) {
  return (rule.minAge === null || high >= rule.minAge) && (rule.maxAge === null || low <= rule.maxAge);
}

/** `age` is an exact age or an age band's range. */
export function indicativeTests<T extends EligibilityTest>(
  tests: T[],
  traveller: { sex: TravellerSex; age: number | [number, number] },
): IndicativeList<T> {
  const range: [number, number] = Array.isArray(traveller.age) ? traveller.age : [traveller.age, traveller.age];
  const sorted = [...tests].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const out: IndicativeList<T> = { essential: [], forYou: [], ifDoctorAdvises: [], supporting: [] };

  for (const test of sorted) {
    if (test.tier === "ESSENTIAL") {
      out.essential.push(test);
      continue;
    }
    if (test.tier === "SUPPORTING") {
      if (test.doctorAdvisedOnly) out.ifDoctorAdvises.push({ test, note: null });
      else out.supporting.push(test);
      continue;
    }
    // BY_AGE_SEX_HISTORY: any matching rule decides.
    const plain = test.rules.find((r) => !r.historyFlag && sexMatches(r, traveller.sex) && ageWithin(r, range));
    if (plain) {
      out.forYou.push({ test, note: plain.note });
      continue;
    }
    const byHistory = test.rules.find((r) => r.historyFlag && sexMatches(r, traveller.sex) && ageOverlaps(r, range));
    const straddles = test.rules.find((r) => !r.historyFlag && sexMatches(r, traveller.sex) && ageOverlaps(r, range));
    if (byHistory || straddles) out.ifDoctorAdvises.push({ test, note: (byHistory ?? straddles)!.note });
  }
  return out;
}

const HISTORY_LABELS: Record<string, string> = {
  HEAVY_SMOKER: "current or former heavy smokers",
  HIGHER_RISK: "at higher risk",
};

/** "Women aged 50 to 71", "Men aged 65 and over", "Current or former heavy smokers". */
export function describeRule(rule: Pick<EligibilityRule, "sex" | "minAge" | "maxAge" | "historyFlag">): string {
  const who = rule.sex === "MALE" ? "Men" : rule.sex === "FEMALE" ? "Women" : "Everyone";
  const age =
    rule.minAge !== null && rule.maxAge !== null
      ? ` aged ${rule.minAge} to ${rule.maxAge}`
      : rule.minAge !== null
        ? ` aged ${rule.minAge} and over`
        : rule.maxAge !== null
          ? ` up to ${rule.maxAge}`
          : "";
  const history = rule.historyFlag ? `${who === "Everyone" && !age ? "" : ", "}${HISTORY_LABELS[rule.historyFlag] ?? rule.historyFlag.toLowerCase()}` : "";
  const text = who === "Everyone" && !age && history ? history.replace(/^, /, "") : `${who}${age}${history}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
