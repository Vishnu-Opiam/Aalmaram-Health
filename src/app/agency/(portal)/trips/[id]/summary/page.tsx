import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppLink as Link, buttonClasses, Card, CardHeader, DescriptionList, PageHeader } from "@/components/ui/primitives";
import { SUMMARY_MEDICAL_LINE } from "@/domain/trips/summary";
import { requireAgencyPage } from "@/lib/auth/guards";
import { loadAgencyTripSummary } from "@/lib/services/after-trip";

export const metadata: Metadata = { title: "Trip summary" };

/** After the trip (AC8.4): what was delivered, bookings, incidents and the traveller's score. No results, no notes. */
export default async function TripSummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAgencyPage();
  const s = await loadAgencyTripSummary(id, user.agency.id);
  if (!s) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href={`/agency/trips/${id}`} prefetch={false} className="hover:underline">
            {s.tripName}
          </Link>
        }
        title="Trip summary"
        description={s.dates}
        actions={
          <a href={`/agency/trips/${id}/summary/pdf`} className={buttonClasses("secondary", "sm")} download>
            Download PDF
          </a>
        }
      />

      <Card className="p-5">
        <DescriptionList
          items={[
            { term: "Traveller", detail: `${s.travellerName} (${s.travellers} travelling)` },
            { term: "Booked by Aal Care", detail: String(s.bookings.booked) },
            { term: "Cancelled", detail: String(s.bookings.cancelled) },
            { term: "Booked by your agency", detail: String(s.bookings.byAgency) },
            { term: "Traveller feedback", detail: s.feedbackScore ? `${s.feedbackScore} out of 5` : "Not given yet" },
          ]}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="What was delivered" />
          <div className="p-5 text-sm">
            {s.days.length === 0 ? (
              <p className="text-ink-500">Nothing recorded as booked.</p>
            ) : (
              <ol className="space-y-3">
                {s.days.map((d) => (
                  <li key={d.dayNumber}>
                    <p className="font-medium text-ink-900">
                      Day {d.dayNumber} · {d.date}
                    </p>
                    <ul className="mt-1 list-disc pl-5 text-ink-700">
                      {d.items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Incidents" description="Logistics only, and how each ended." />
            <div className="p-5 text-sm">
              {s.incidents.length === 0 ? (
                <p className="text-ink-500">None.</p>
              ) : (
                <ul aria-label="Incidents" className="space-y-1">
                  {s.incidents.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Milestones" />
            <ol className="space-y-1 p-5 text-sm">
              {s.milestones.map((m, i) => (
                <li key={i}>
                  {m.title} <span className="text-ink-500">· {m.date}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <p className="text-sm text-ink-500">{SUMMARY_MEDICAL_LINE}</p>
    </div>
  );
}
