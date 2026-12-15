import "server-only";
import type { TripStatus } from "@prisma/client";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { keralaDay } from "@/domain/shared/dates";
import { brandContext, type BrandContext } from "@/domain/agencies/brand";

export type PortalTrip = { id: string; name: string; startDate: Date; endDate: Date; status: TripStatus };

/** The client's own, non-cancelled trips, soonest first. */
export const loadPortalTrips = cache(async (clientId: string): Promise<PortalTrip[]> =>
  prisma.trip.findMany({
    where: { clientId, status: { not: "CANCELLED" } },
    orderBy: { startDate: "asc" },
    select: { id: true, name: true, startDate: true, endDate: true, status: true },
  }),
);

/**
 * The trip a portal page shows: the one asked for (if it is the client's own),
 * else the next one that hasn't finished, else the most recent.
 */
export function pickTrip(trips: PortalTrip[], requested: string | undefined, today = new Date()): PortalTrip | null {
  if (trips.length === 0) return null;
  const asked = requested ? trips.find((t) => t.id === requested) : undefined;
  if (asked) return asked;
  const now = keralaDay(today).getTime();
  return trips.find((t) => t.endDate.getTime() >= now) ?? trips[trips.length - 1];
}

/** Whose brand the traveller sees (AC7.1): their agency's, or ours for a direct traveller. */
export const loadPortalBrand = cache(async (clientId: string): Promise<BrandContext> => {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    select: { agency: { select: { id: true, clientFacingName: true, brandingMode: true, brandColour: true, logoKey: true } } },
  });
  return brandContext(client?.agency ?? null);
});

export type PortalContact = { name: string; email: string } | null;

/** The person looking after this trip (AC7.2): its case manager, else the traveller's relationship manager. */
export const loadPortalContact = cache(async (clientId: string, tripId: string | null): Promise<PortalContact> => {
  const [trip, client] = await Promise.all([
    tripId ? prisma.trip.findFirst({ where: { id: tripId, clientId }, select: { caseManager: { select: { name: true, email: true } } } }) : null,
    prisma.client.findUnique({ where: { id: clientId }, select: { relationshipManager: { select: { name: true, email: true } } } }),
  ]);
  return trip?.caseManager ?? client?.relationshipManager ?? null;
});
