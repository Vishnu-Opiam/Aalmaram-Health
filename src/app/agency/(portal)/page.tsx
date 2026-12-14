import type { Metadata } from "next";
import { AppLink as Link, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDateRange } from "@/domain/shared/dates";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";

export const metadata: Metadata = { title: "Agency home" };

export default async function AgencyHomePage() {
  const user = await requireAgencyPage();
  const scope = agencyScope(user);
  const [counts, trips] = await Promise.all([scope.counts(), scope.trips()]);
  const upcoming = trips.filter((t) => t.endDate >= new Date()).slice(0, 8);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title={`Hello, ${user.name.split(" ")[0]}`} description="Your travellers and their health check trips." />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Travellers", counts.clients],
          ["Trips", counts.trips],
          ["People in your team", counts.team],
        ].map(([label, value]) => (
          <Card key={label} className="p-5">
            <p className="text-[13px] text-ink-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader title="Upcoming trips" />
        {upcoming.length === 0 ? (
          <EmptyState title="No trips yet" description="Trips you plan for your travellers will appear here." />
        ) : (
          <ul className="divide-y divide-sand-200">
            {upcoming.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm">
                <span>
                  <Link href={`/agency/travellers/${t.client.id}`} className="font-medium text-ink-900 hover:underline">
                    {t.client.name}
                  </Link>{" "}
                  <span className="text-ink-500">· {t.name}</span>
                </span>
                <span className="tabular-nums text-ink-600">{formatDateRange(t.startDate, t.endDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
