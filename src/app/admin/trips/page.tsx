import type { Metadata } from "next";
import type { Prisma, TripStatus } from "@prisma/client";
import {
  AppLink as Link,
  Card,
  EmptyState,
  PageHeader,
  Table,
  Td,
  Th,
  Tr,
} from "@/components/ui/primitives";
import { FilterBar } from "@/components/admin/filter-bar";
import { TripStatusBadge } from "@/components/admin/status-badges";
import { formatMoney } from "@/domain/itineraries/pricing";
import { formatDateRange } from "@/domain/shared/dates";
import { itineraryTotal } from "@/domain/trips/blocks";
import { TRIP_STATUS_OPTIONS } from "@/domain/trips/status";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { loadAgencyOptions } from "@/lib/services/staff";
import { param, pluralise } from "@/lib/utils";
import { Pager } from "@/components/admin/pager";
import { pageOf, pageRequest } from "@/domain/shared/pagination";

export const metadata: Metadata = { title: "Trips" };

export default async function TripsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUserPage("/admin/trips");
  const params = await searchParams;
  const q = param(params, "q").trim();
  const status = param(params, "status");
  const owner = param(params, "owner");
  const agencies = await loadAgencyOptions();

  const where: Prisma.TripWhereInput = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { client: { name: { contains: q, mode: "insensitive" } } },
            { client: { email: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(TRIP_STATUS_OPTIONS.some((o) => o.value === status) ? { status: status as TripStatus } : {}),
    ...(owner === "direct" ? { agencyId: null } : owner === "agency" ? { agencyId: { not: null } } : owner ? { agencyId: owner } : {}),
  };

  const paging = pageRequest(param(params, "page"));
  const { rows: trips, page, hasNext } = pageOf(await prisma.trip.findMany({
    where,
    orderBy: [{ startDate: "asc" }, { id: "asc" }],
    skip: paging.skip,
    take: paging.take,
    include: {
      client: { select: { id: true, name: true } },
      agency: { select: { name: true } },
      itinerary: { select: { items: { select: { price: true, currency: true, addedBy: true } } } },
    },
  }), paging);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Clients"
        title="Trips"
        description="Every trip, its itinerary and where it stands. Start a trip from the client's page."
      />

      <FilterBar
        action="/admin/trips"
        searchValue={q}
        searchPlaceholder="Trip or client…"
        resetHref="/admin/trips"
        selects={[
          {
            name: "status",
            label: "Status",
            value: status,
            options: [{ value: "", label: "All statuses" }, ...TRIP_STATUS_OPTIONS],
          },
          {
            name: "owner",
            label: "Owned by",
            value: owner,
            options: [
              { value: "", label: "Everyone" },
              { value: "direct", label: "Aal Care (direct)" },
              { value: "agency", label: "Any agency" },
              ...agencies.map((a) => ({ value: a.id, label: a.name })),
            ],
          },
        ]}
      />

      {trips.length === 0 && page > 1 && <Pager path="/admin/trips" page={page} hasNext={false} query={{ q, status, owner }} />}
      {trips.length === 0 ? (
        <EmptyState
          title={q || status || owner ? "No trips match those filters" : "No trips yet"}
          description="Open a client and create their first trip."
        />
      ) : (
        <Card>
          <Table>
            <thead>
              <tr>
                <Th>Trip</Th>
                <Th>Client</Th>
                <Th>Dates</Th>
                <Th className="text-right">Activities</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {trips.map((trip) => {
                const items = trip.itinerary?.items ?? [];
                const { total, currency } = itineraryTotal(items);
                const core = items.filter((i) => i.addedBy === "TEAM").length;
                return (
                  <Tr key={trip.id}>
                    <Td>
                      <Link href={`/admin/trips/${trip.id}`} className="font-medium text-ink-900 hover:text-teal-600 hover:underline">
                        {trip.name}
                      </Link>
                    </Td>
                    <Td>
                      <Link href={`/admin/clients/${trip.client.id}`} className="text-ink-600 hover:underline">
                        {trip.client.name}
                      </Link>
                      {trip.agency ? <span className="block text-xs text-ink-400">Via {trip.agency.name}</span> : null}
                    </Td>
                    <Td className="text-ink-500">{formatDateRange(trip.startDate, trip.endDate)}</Td>
                    <Td className="text-right tabular-nums">
                      {items.length}
                      <span className="block text-xs text-ink-400">{core} health core</span>
                    </Td>
                    <Td className="text-right tabular-nums">{formatMoney(total, currency)}</Td>
                    <Td>
                      <TripStatusBadge status={trip.status} />
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <Pager path="/admin/trips" page={page} hasNext={hasNext} query={{ q, status, owner }} summary={pluralise(trips.length, "trip")} />
        </Card>
      )}
    </div>
  );
}
