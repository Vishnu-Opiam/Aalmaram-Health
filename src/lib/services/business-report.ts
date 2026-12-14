import "server-only";
import { prisma } from "@/lib/db";
import { businessReport, DIRECT } from "@/domain/reports/business";
import { ACTIVITY_ACTIONS } from "@/lib/services/activity-log";

/**
 * `/admin/reports` (AC8.7). All time; small enough to aggregate in memory at
 * pilot scale. shortcut: loads every trip and booking; move the counts into SQL
 * (GROUP BY) once there are thousands of trips.
 */
export async function loadBusinessReport() {
  const [trips, proposals, feeLines, bookings, placements] = await Promise.all([
    prisma.trip.findMany({ select: { id: true, status: true, agency: { select: { name: true } } } }),
    prisma.proposal.findMany({ select: { tripId: true, status: true } }),
    prisma.invoiceLine.findMany({
      where: { kind: "FEE" },
      select: { amountGbp: true, invoice: { select: { kind: true, status: true, agency: { select: { name: true } } } } },
    }),
    prisma.booking.findMany({
      where: { status: "CONFIRMED" },
      // The first confirmation counts; a later re-confirmation doesn't make it late.
      select: { dueBy: true, events: { where: { type: "CONFIRMED" }, orderBy: { at: "asc" }, take: 1, select: { at: true } } },
    }),
    prisma.activityLog.groupBy({ by: ["entityId"], where: { action: ACTIVITY_ACTIONS.HEALTH_DAYS_PLACED, entityType: "Trip" }, _count: { _all: true } }),
  ]);

  return businessReport({
    trips: trips.map((t) => ({ id: t.id, status: t.status, channel: t.agency?.name ?? DIRECT })),
    proposals,
    feeLines: feeLines.map((l) => ({ amountGbp: l.amountGbp, invoiceKind: l.invoice.kind, invoiceStatus: l.invoice.status, channel: l.invoice.agency?.name ?? DIRECT })),
    bookings: bookings.map((b) => ({ dueBy: b.dueBy, confirmedAt: b.events[0]?.at ?? null })),
    healthPlacements: placements.map((p) => ({ tripId: p.entityId, count: p._count._all })),
  });
}
