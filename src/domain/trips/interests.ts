/**
 * What a traveller would like the non-health days to hold (AC2.10). Replaces
 * the 40/30/30 module mix: the health days are fixed by the package, so only
 * the rest of the week is planned, and it is planned from interests.
 */
export const INTERESTS = [
  { key: "history", label: "History" },
  { key: "culture", label: "Arts and culture" },
  { key: "ayurveda", label: "Ayurveda" },
  { key: "backwaters", label: "Backwaters" },
  { key: "hills", label: "Tea hills" },
  { key: "coast", label: "The coast" },
  { key: "food", label: "Food" },
] as const;

export type InterestKey = (typeof INTERESTS)[number]["key"];

const KEYS = new Set<string>(INTERESTS.map((i) => i.key));

/** Known interest keys only, each once, in the list's order. */
export function cleanInterests(values: unknown[]): InterestKey[] {
  const chosen = new Set(values.filter((v): v is string => typeof v === "string" && KEYS.has(v)));
  return INTERESTS.map((i) => i.key).filter((k) => chosen.has(k));
}

export function interestLabel(key: string): string {
  return INTERESTS.find((i) => i.key === key)?.label ?? key;
}
