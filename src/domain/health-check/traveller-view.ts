import { blockDay, blockEndsAt, formatTime } from "@/domain/trips/blocks";

/**
 * What a traveller reads about their own health days (AC7.2, AC7.3), from the
 * package's placed blocks on their trip. Plain objects in and out; no test
 * prices, no internal notes.
 */

export type HealthItemInput = {
  startsAt: Date;
  durationMinutes: number;
  /** The clinical partner's component, e.g. "Health day 1: samples at your hotel". */
  component: string;
  text: string;
  /** The centre's name and address, or null when the item happens at the hotel. */
  address: string | null;
};

/** From the package's health-day plan: which day a component belongs to and whether it needs fasting. */
export type PlanEntry = { dayNumber: number; title: string; place: string; fasting: boolean };

export type TravellerHealthDay = {
  dayNumber: number;
  title: string;
  date: string;
  items: { time: string; endTime: string; title: string; text: string; place: string; fasting: boolean }[];
};

export function travellerHealthDays(items: HealthItemInput[], plan: Map<string, PlanEntry>): TravellerHealthDay[] {
  const days = new Map<number, TravellerHealthDay>();
  const sorted = [...items].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  for (const item of sorted) {
    const entry = plan.get(item.component);
    // An item the plan doesn't know (renamed since) still shows, on its own day.
    const dayNumber = entry?.dayNumber ?? Number(/Health day (\d+)/i.exec(item.component)?.[1] ?? 0);
    const day = days.get(dayNumber) ?? { dayNumber, title: entry?.title ?? `Health day ${dayNumber}`, date: blockDay(item.startsAt), items: [] };
    day.items.push({
      time: formatTime(item.startsAt),
      endTime: formatTime(blockEndsAt(item.startsAt, item.durationMinutes)),
      title: item.component.replace(/^Health day \d+:\s*(\w)/i, (_, c: string) => c.toUpperCase()),
      text: item.text,
      place: entry?.place === "Your hotel room" || !item.address ? (entry?.place ?? "Your hotel") : item.address,
      fasting: entry?.fasting ?? false,
    });
    days.set(dayNumber, day);
  }
  return [...days.values()].sort((a, b) => a.dayNumber - b.dayNumber);
}

/** Each preparation note once, in the order the tests come. */
export function preparationNotes(tests: { preparation: string | null }[]): string[] {
  return [...new Set(tests.map((t) => t.preparation?.trim()).filter((p): p is string => Boolean(p)))];
}

/**
 * The age range of a stored age band: the agency form's labels ("50–59",
 * "Under 30", "70 and over") or the eligibility keys ("50_64"). Null when unknown.
 */
export function ageRangeOf(band: string | null): [number, number] | null {
  if (!band) return null;
  const pair = /^(\d+)\s*[–_-]\s*(\d+)$/.exec(band);
  if (pair) return [Number(pair[1]), Number(pair[2])];
  const under = /^(?:under\s*|UNDER_)(\d+)$/i.exec(band);
  if (under) return [18, Number(under[1]) - 1];
  const over = /^(\d+)(?:\s*and over|_PLUS)$/i.exec(band);
  if (over) return [Number(over[1]), 120];
  return null;
}
