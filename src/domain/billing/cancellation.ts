import { Prisma, type BookingStatus, type InvoiceLineKind } from "@prisma/client";
import { pence } from "@/domain/health-check/pricing";

/**
 * What cancelling a whole trip refunds (AC6.6), line by line, from each
 * vendor's terms as copied onto the booking. Staff see every reason and
 * approve before a credit note is issued.
 */

const D = (v: Prisma.Decimal.Value) => new Prisma.Decimal(v);

export type CopiedTerms = { freeCancellationHours: number | null; lateCancellationChargePercent: number | null } | null;

export type CancelLine = {
  position: number;
  kind: InvoiceLineKind;
  description: string;
  amountGbp: Prisma.Decimal.Value;
  /** The booking behind a cost line (the earliest health-day booking for the package). */
  booking: { status: BookingStatus; startsAt: Date; terms: CopiedTerms } | null;
};

export type CancelResult = { position: number; description: string; amountGbp: string; refundGbp: string; reason: string };

/** Reads the numbers out of `Booking.cancellationTermsSnapshot`; anything else means no usable terms. */
export function readCopiedTerms(snapshot: unknown): CopiedTerms {
  if (!snapshot || typeof snapshot !== "object") return null;
  const s = snapshot as Record<string, unknown>;
  const hours = typeof s.freeCancellationHours === "number" ? s.freeCancellationHours : null;
  const pct = typeof s.lateCancellationChargePercent === "number" ? s.lateCancellationChargePercent : null;
  return hours === null && pct === null ? null : { freeCancellationHours: hours, lateCancellationChargePercent: pct };
}

const asked = (s: BookingStatus) => s === "REQUESTED" || s === "CONFIRMED";

export function cancellationRefund(lines: CancelLine[], now: Date): { lines: CancelResult[]; totalGbp: Prisma.Decimal } {
  const bookingStarted = lines.some((l) => l.booking && asked(l.booking.status));
  const out = lines.map((l): CancelResult => {
    const amount = D(l.amountGbp);
    const result = (refund: Prisma.Decimal, reason: string) => ({
      position: l.position,
      description: l.description,
      amountGbp: amount.toFixed(2),
      refundGbp: pence(refund).toFixed(2),
      reason,
    });
    // shortcut: our fee is kept once any vendor has been asked (ASSUMED policy, PROGRESS.md); change here when decided.
    if (l.kind === "FEE") return bookingStarted ? result(D(0), "Our fee is kept once booking has started.") : result(amount, "Nothing has been booked yet.");
    if (l.kind === "ADJUSTMENT") return result(D(0), "Adjustments are not refunded automatically.");
    if (!l.booking || !asked(l.booking.status)) return result(amount, "Not booked with the vendor yet.");
    const terms = l.booking.terms;
    if (!terms) return result(D(0), "No cancellation terms on file: check with the vendor.");
    const hoursLeft = (l.booking.startsAt.getTime() - now.getTime()) / 3_600_000;
    if (terms.freeCancellationHours !== null && hoursLeft >= terms.freeCancellationHours) return result(amount, "Within the vendor's free cancellation period.");
    const charge = terms.lateCancellationChargePercent ?? 100;
    return result(amount.times(100 - charge).dividedBy(100), `The vendor keeps ${charge}%.`);
  });
  return { lines: out, totalGbp: out.reduce((a, l) => a.plus(l.refundGbp), D(0)) };
}
