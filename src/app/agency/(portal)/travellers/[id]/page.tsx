import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppLink as Link, ButtonLink, Card, CardHeader, DescriptionList, EmptyState, PageHeader } from "@/components/ui/primitives";
import { formatDateRange } from "@/domain/shared/dates";
import { requireAgencyPage } from "@/lib/auth/guards";
import { AppError } from "@/lib/errors";
import { agencyScope } from "@/lib/services/agency-scope";

export const metadata: Metadata = { title: "Traveller" };

export default async function TravellerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAgencyPage();
  const client = await agencyScope(user)
    .client(id)
    .catch((error) => {
      if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
      throw error;
    });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Link href="/agency/travellers" className="hover:underline">Travellers</Link>}
        title={client.name}
        actions={<ButtonLink href={`/agency/trips/new?traveller=${client.id}`}>Plan a trip</ButtonLink>}
      />
      <Card className="p-5">
        <DescriptionList
          items={[
            { term: "Email", detail: client.email },
            { term: "Phone", detail: client.phone ?? "Not set" },
            { term: "Country", detail: client.country ?? "Not set" },
          ]}
        />
      </Card>
      <Card>
        <CardHeader title="Trips" />
        {client.trips.length === 0 ? (
          <EmptyState title="No trips yet" />
        ) : (
          <ul className="divide-y divide-sand-200">
            {client.trips.map((t) => (
              <li key={t.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                <Link href={`/agency/trips/${t.id}`} className="font-medium text-ink-900 hover:underline">
                  {t.name}
                </Link>
                <span className="tabular-nums text-ink-600">{formatDateRange(t.startDate, t.endDate)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
