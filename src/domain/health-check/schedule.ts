import { addDays, isSameUtcDay, toUtcDay } from "@/domain/shared/dates";
import { toBlockStart } from "@/domain/trips/blocks";

/**
 * Places the three health days inside a trip.
 *
 * - Never on arrival day: tests are never done straight after a long flight,
 *   so day 1 is at the earliest the day after arrival.
 * - Days run back to back: day 1 samples and scans (fasting), day 2 further
 *   tests if advised, day 3 results and the consultation.
 * - Day 3 may fall on departure day only if the flight leaves late enough after
 *   the consultation; otherwise the plan is rejected.
 *
 * Dates are UTC calendar days and times are Kerala wall-clock (see blocks.ts).
 */

export type HealthDayItemInput = { time: string; place: string; what: string; durationMinutes: number; fasting?: boolean; component?: string };
export type HealthDayInput = { dayNumber: number; title: string; items: HealthDayItemInput[] };

export type HealthBlock = {
  dayNumber: number;
  title: string;
  startsAt: Date;
  durationMinutes: number;
  place: string;
  what: string;
  fasting: boolean;
  component: string | null;
};

export type HealthPlan =
  | { ok: true; healthStart: Date; blocks: HealthBlock[] }
  | { ok: false; problems: string[]; earliest: Date | null; latest: Date | null };

/** Hours between the end of the results consultation and a departure the same day. */
export const DEPARTURE_BUFFER_HOURS = 5;

const day = (d: Date) => d.toISOString().slice(0, 10);

function hhmm(date: Date) {
  return date.getUTCHours() * 60 + date.getUTCMinutes();
}

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** The last health day's latest finishing time (consultation end), in minutes after midnight. */
function lastDayEnd(days: HealthDayInput[]) {
  const last = [...days].sort((a, b) => b.dayNumber - a.dayNumber)[0];
  if (!last || last.items.length === 0) return 12 * 60;
  return Math.max(...last.items.map((i) => minutes(i.time) + i.durationMinutes));
}

/** True when a departure at `departureTime` ("HH:MM") leaves room after day 3's consultation. */
export function departureLeavesRoom(departureTime: string | null | undefined, days: HealthDayInput[]) {
  if (!departureTime) return false;
  return minutes(departureTime) >= lastDayEnd(days) + DEPARTURE_BUFFER_HOURS * 60;
}

/** Earliest and latest possible day 1 for a trip, or null if three health days cannot fit. */
export function healthStartWindow(input: {
  startDate: Date;
  endDate: Date;
  departureTime?: string | null;
  days: HealthDayInput[];
}): { earliest: Date; latest: Date } | null {
  const count = Math.max(1, input.days.length);
  const earliest = addDays(toUtcDay(input.startDate), 1);
  const lastAllowedDay3 = departureLeavesRoom(input.departureTime, input.days)
    ? toUtcDay(input.endDate)
    : addDays(toUtcDay(input.endDate), -1);
  const latest = addDays(lastAllowedDay3, -(count - 1));
  return latest < earliest ? null : { earliest, latest };
}

export function planHealthDays(input: {
  startDate: Date;
  endDate: Date;
  departureTime?: string | null;
  /** Day 1 the planner (or agency) chose; defaults to the earliest allowed. */
  chosenStart?: Date | null;
  days: HealthDayInput[];
}): HealthPlan {
  const window = healthStartWindow(input);
  if (!window) {
    return {
      ok: false,
      earliest: null,
      latest: null,
      problems: [
        `This trip is too short for the ${input.days.length} health days: travellers rest on arrival day, and the results consultation needs time before the flight home.`,
      ],
    };
  }
  const start = input.chosenStart ? toUtcDay(input.chosenStart) : window.earliest;
  const problems: string[] = [];
  if (isSameUtcDay(start, input.startDate) || start < input.startDate) {
    problems.push("Health day 1 cannot be on arrival day. Travellers arrive and rest first.");
  } else if (start < window.earliest) {
    problems.push("Health day 1 must be after arrival day.");
  }
  if (start > window.latest) {
    const day3 = addDays(start, input.days.length - 1);
    problems.push(
      day3 > input.endDate
        ? "The last health day would fall after the trip ends."
        : "The results consultation falls on departure day without enough time before the flight. Choose an earlier start or a later flight.",
    );
  }
  if (problems.length > 0) return { ok: false, problems, earliest: window.earliest, latest: window.latest };

  const blocks: HealthBlock[] = [];
  for (const d of [...input.days].sort((a, b) => a.dayNumber - b.dayNumber)) {
    const date = day(addDays(start, d.dayNumber - 1));
    for (const item of d.items) {
      blocks.push({
        dayNumber: d.dayNumber,
        title: d.title,
        startsAt: toBlockStart(date, item.time),
        durationMinutes: item.durationMinutes,
        place: item.place,
        what: item.what,
        fasting: item.fasting ?? false,
        component: item.component ?? null,
      });
    }
  }
  return { ok: true, healthStart: start, blocks };
}

/** "HH:MM" of a floating timestamp, for forms. */
export function timeOf(date: Date | null | undefined): string | null {
  if (!date) return null;
  const m = hhmm(date);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
