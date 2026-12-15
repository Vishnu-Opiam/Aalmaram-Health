import "server-only";
import { prisma } from "@/lib/db";
import { notFound } from "@/lib/errors";
import type { CurrentAgencyUser } from "@/lib/auth/guards";

/**
 * Every agency-side read goes through here (AC3.3). The agency id comes from
 * the signed-in agency user, never from the browser; an id from the browser
 * that belongs to another agency is reported as not found, so an agency
 * cannot even learn that it exists.
 *
 * Selections are explicit: agency users see their travellers and trips, never
 * staff notes, conversations, vendor costs or our fee.
 */
export function agencyScope(user: Pick<CurrentAgencyUser, "agency">) {
  const agencyId = user.agency.id;

  const clientSelect = {
    id: true,
    name: true,
    email: true,
    phone: true,
    country: true,
    status: true,
    createdAt: true,
    _count: { select: { trips: true } },
  } as const;

  const tripSelect = {
    id: true,
    name: true,
    startDate: true,
    endDate: true,
    travellers: true,
    status: true,
    healthStartDate: true,
    client: { select: { id: true, name: true } },
    proposals: { where: { status: { not: "WITHDRAWN" } }, orderBy: { sentAt: "desc" }, take: 1, select: { status: true } },
  } as const;

  return {
    agencyId,

    agency: () =>
      prisma.agency.findUniqueOrThrow({
        where: { id: agencyId },
        select: {
          id: true,
          name: true,
          clientFacingName: true,
          status: true,
          brandingMode: true,
          brandColour: true,
          logoKey: true,
          replyToEmail: true,
        },
      }),

    counts: async () => {
      const [clients, trips, team] = await Promise.all([
        prisma.client.count({ where: { agencyId } }),
        prisma.trip.count({ where: { agencyId } }),
        prisma.agencyUser.count({ where: { agencyId, status: "ACTIVE" } }),
      ]);
      return { clients, trips, team };
    },

    // Paged on the travellers list (ACX.6); the new-trip picker takes them all.
    clients: (paging?: { skip: number; take: number }) =>
      prisma.client.findMany({ where: { agencyId }, orderBy: [{ name: "asc" }, { id: "asc" }], select: clientSelect, skip: paging?.skip, take: paging?.take }),

    client: async (id: string) => {
      const client = await prisma.client.findFirst({
        where: { id, agencyId },
        select: { ...clientSelect, trips: { orderBy: { startDate: "desc" }, select: tripSelect } },
      });
      if (!client) throw notFound("That traveller");
      return client;
    },

    trips: (paging?: { skip: number; take: number }) =>
      prisma.trip.findMany({ where: { agencyId }, orderBy: [{ startDate: "asc" }, { id: "asc" }], select: tripSelect, skip: paging?.skip, take: paging?.take }),

    trip: async (id: string) => {
      const trip = await prisma.trip.findFirst({ where: { id, agencyId }, select: tripSelect });
      if (!trip) throw notFound("That trip");
      return trip;
    },

    team: () =>
      prisma.agencyUser.findMany({
        where: { agencyId },
        orderBy: [{ status: "asc" }, { role: "asc" }, { name: "asc" }],
        select: { id: true, name: true, email: true, role: true, status: true, lastLoginAt: true, passwordSetAt: true, inviteExpiresAt: true },
      }),
  };
}
