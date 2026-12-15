import type { Metadata } from "next";
import { AppLink as Link, Badge, ButtonLink, Card, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { formatDateRange } from "@/domain/shared/dates";
import { agencyTripStage } from "@/domain/quotes/labels";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";
import { Pager } from "@/components/admin/pager";
import { pageOf, pageRequest } from "@/domain/shared/pagination";
import { param } from "@/lib/utils";

export const metadata: Metadata = { title: "Trips" };

export default async function AgencyTripsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireAgencyPage();
  const paging = pageRequest(param(await searchParams, "page"));
  const { rows: trips, page, hasNext } = pageOf(await agencyScope(user).trips(paging), paging);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={user.agency.name}
        title="Trips"
        description="Each trip is built around the three health days."
        actions={<ButtonLink href="/agency/trips/new">Plan a trip</ButtonLink>}
      />
      <Card>
        {trips.length === 0 ? (
          <EmptyState title="No trips yet" description="Add a traveller, then plan their week around the health check." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Trip</Th>
                <Th>Traveller</Th>
                <Th>Dates</Th>
                <Th>Where it stands</Th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => {
                const stage = agencyTripStage(t.status, t.proposals[0]?.status ?? null, t.healthStartDate !== null);
                return (
                  <Tr key={t.id}>
                    <Td>
                      <Link href={`/agency/trips/${t.id}`} className="font-medium text-ink-900 hover:underline">
                        {t.name}
                      </Link>
                    </Td>
                    <Td className="text-ink-600">{t.client.name}</Td>
                    <Td className="tabular-nums text-ink-600">{formatDateRange(t.startDate, t.endDate)}</Td>
                    <Td>
                      <Badge tone={stage.endsWith("approve") ? "warning" : "neutral"}>{stage}</Badge>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pager path="/agency/trips" page={page} hasNext={hasNext} />
      </Card>
    </div>
  );
}
