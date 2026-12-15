import type { BookingStatus, IncidentKind, IncidentResolution } from "@prisma/client";
import { PAGE, wrap, type Step } from "@/domain/billing/layout";
import { incidentSummaryLine, tripDayNumber } from "@/domain/trips/after-trip";
import { formatLongDate } from "@/domain/shared/dates";

/**
 * The agency's trip summary (AC8.4): what was delivered, how booking went,
 * incidents and how they ended, and the traveller's score. Built only from
 * titles, statuses, enums and dates, so no result, note or medical detail can
 * reach it. The same object feeds the portal view and the PDF.
 */

export type SummaryInput = {
  tripName: string;
  travellerName: string;
  travellers: number;
  startDate: Date;
  endDate: Date;
  items: { title: string; startsAt: Date; booking: BookingStatus | null }[];
  agencyLines: string[];
  incidents: { kind: IncidentKind; resolution: IncidentResolution | null; occurredOn: Date }[];
  milestones: { title: string; at: Date }[];
  feedbackScore: number | null;
};

export type TripSummary = {
  tripName: string;
  travellerName: string;
  travellers: number;
  dates: string;
  days: { dayNumber: number; date: string; items: string[] }[];
  bookings: { booked: number; cancelled: number; byAgency: number };
  incidents: string[];
  milestones: { title: string; date: string }[];
  feedbackScore: number | null;
};

export const SUMMARY_MEDICAL_LINE = "Health check results go from MediVision directly to the traveller. They are not part of this summary.";

export function tripSummary(input: SummaryInput): TripSummary {
  const delivered = input.items.filter((i) => i.booking === "CONFIRMED").sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const days = new Map<number, { dayNumber: number; date: string; items: string[] }>();
  for (const item of delivered) {
    const day = new Date(Date.UTC(item.startsAt.getUTCFullYear(), item.startsAt.getUTCMonth(), item.startsAt.getUTCDate()));
    const n = tripDayNumber(input.startDate, day) ?? 0;
    if (!days.has(n)) days.set(n, { dayNumber: n, date: formatLongDate(day), items: [] });
    days.get(n)!.items.push(item.title);
  }
  return {
    tripName: input.tripName,
    travellerName: input.travellerName,
    travellers: input.travellers,
    dates: `${formatLongDate(input.startDate)} to ${formatLongDate(input.endDate)}`,
    days: [...days.values()].sort((a, b) => a.dayNumber - b.dayNumber),
    bookings: {
      booked: delivered.length,
      cancelled: input.items.filter((i) => i.booking === "CANCELLED").length,
      byAgency: input.agencyLines.length,
    },
    incidents: input.incidents
      .slice()
      .sort((a, b) => a.occurredOn.getTime() - b.occurredOn.getTime())
      .map((i) => incidentSummaryLine({ kind: i.kind, resolution: i.resolution, day: tripDayNumber(input.startDate, i.occurredOn) })),
    milestones: input.milestones
      .slice()
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .map((m) => ({ title: m.title, date: formatLongDate(m.at) })),
    feedbackScore: input.feedbackScore,
  };
}

/** A4 pages of drawing steps for `drawPdf` (src/lib/pdf/draw.ts). Pure, so snapshot-tested. */
export function summaryLayout(s: TripSummary, brand: { name: string }): Step[][] {
  const pages: Step[][] = [[]];
  let page = pages[0];
  let y = PAGE.height - PAGE.margin;
  const x = PAGE.margin;
  const line = (text: string, size = 10, opts: { bold?: boolean; grey?: boolean } = {}) => {
    if (y < PAGE.margin + 24) {
      page = [];
      pages.push(page);
      y = PAGE.height - PAGE.margin;
    }
    page.push({ op: "text", x, y, size, text, ...opts });
    y -= size + 4;
  };
  const heading = (text: string) => {
    y -= 10;
    line(text.toUpperCase(), 9, { grey: true });
  };

  line(brand.name, 16, { bold: true });
  line("Trip summary", 12);
  y -= 8;
  line(s.tripName, 13, { bold: true });
  line(`${s.travellerName} · ${s.travellers} traveller${s.travellers === 1 ? "" : "s"}`);
  line(s.dates, 10, { grey: true });

  heading("What was delivered");
  if (s.days.length === 0) line("Nothing recorded as booked.", 10, { grey: true });
  for (const d of s.days) {
    line(`Day ${d.dayNumber} · ${d.date}`, 10, { bold: true });
    for (const item of d.items) for (const w of wrap(item, 80)) line(`  ${w}`);
  }

  heading("Bookings");
  line(`${s.bookings.booked} booked by Aal Care · ${s.bookings.cancelled} cancelled · ${s.bookings.byAgency} booked by your agency`);

  heading("Incidents");
  if (s.incidents.length === 0) line("None.", 10, { grey: true });
  for (const i of s.incidents) line(i);

  heading("Milestones");
  for (const m of s.milestones) line(`${m.date} · ${m.title}`);

  heading("Traveller feedback");
  line(s.feedbackScore ? `${s.feedbackScore} out of 5` : "Not given yet.", 10, s.feedbackScore ? {} : { grey: true });

  y -= 12;
  for (const w of wrap(SUMMARY_MEDICAL_LINE, 95)) line(w, 8, { grey: true });
  return pages;
}
