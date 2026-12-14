import { Prisma, type InvoiceKind, type InvoiceStatus, type ProposalStatus, type TripStatus } from "@prisma/client";

/**
 * Business reports (AC8.7): plain arithmetic over rows the service loads.
 * Money stays `Decimal`. "Channel" is the agency's name, or Direct.
 */

export const DIRECT = "Direct";

export type ReportRows = {
  trips: { id: string; status: TripStatus; channel: string }[];
  proposals: { tripId: string; status: ProposalStatus }[];
  feeLines: { amountGbp: Prisma.Decimal; invoiceKind: InvoiceKind; invoiceStatus: InvoiceStatus; channel: string }[];
  bookings: { dueBy: Date | null; confirmedAt: Date | null }[];
  /** How many times each trip's health days were placed (activity log). */
  healthPlacements: { tripId: string; count: number }[];
};

const STAGE: Record<TripStatus, "planning" | "live" | "completed" | "cancelled"> = {
  PLANNING: "planning",
  AWAITING_PAYMENT: "live",
  BOOKING: "live",
  READY: "live",
  IN_PROGRESS: "live",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

const ratio = (n: number, d: number) => (d === 0 ? null : Math.round((n / d) * 100));

export function businessReport(rows: ReportRows) {
  const channels = [...new Set(rows.trips.map((t) => t.channel))].sort((a, b) => (a === DIRECT ? -1 : b === DIRECT ? 1 : a.localeCompare(b)));
  const channelOf = new Map(rows.trips.map((t) => [t.id, t.channel]));

  const byChannel = channels.map((channel) => {
    const trips = rows.trips.filter((t) => t.channel === channel);
    const count = (stage: string) => trips.filter((t) => STAGE[t.status] === stage).length;
    const proposed = new Set(rows.proposals.filter((p) => channelOf.get(p.tripId) === channel).map((p) => p.tripId));
    const approved = new Set(rows.proposals.filter((p) => p.status === "APPROVED" && channelOf.get(p.tripId) === channel).map((p) => p.tripId));
    const fees = rows.feeLines.filter((l) => l.channel === channel);
    return {
      channel,
      trips: trips.length,
      planning: count("planning"),
      live: count("live"),
      completed: count("completed"),
      cancelled: count("cancelled"),
      proposed: proposed.size,
      approved: approved.size,
      conversion: ratio(approved.size, proposed.size),
      feeGbp: feeTotal(fees),
    };
  });

  const confirmed = rows.bookings.filter((b) => b.confirmedAt);
  const onTime = confirmed.filter((b) => b.dueBy === null || b.confirmedAt!.getTime() <= b.dueBy.getTime()).length;
  const placed = rows.healthPlacements.filter((h) => h.count > 0);

  return {
    byChannel,
    totals: {
      trips: rows.trips.length,
      proposed: byChannel.reduce((n, c) => n + c.proposed, 0),
      approved: byChannel.reduce((n, c) => n + c.approved, 0),
      conversion: ratio(byChannel.reduce((n, c) => n + c.approved, 0), byChannel.reduce((n, c) => n + c.proposed, 0)),
      feeGbp: feeTotal(rows.feeLines),
    },
    bookings: { confirmed: confirmed.length, onTime, onTimeRate: ratio(onTime, confirmed.length) },
    healthDays: { placed: placed.length, rescheduled: placed.filter((h) => h.count > 1).length },
  };
}

/** Fee on live invoices, less fee given back on credit notes. Void documents count for nothing. */
export function feeTotal(lines: ReportRows["feeLines"]): Prisma.Decimal {
  return lines.reduce((sum, l) => {
    if (l.invoiceStatus === "VOID") return sum;
    return l.invoiceKind === "CREDIT_NOTE" ? sum.minus(l.amountGbp) : sum.plus(l.amountGbp);
  }, new Prisma.Decimal(0));
}
