import type { Metadata } from "next";
import { Download, FileText } from "lucide-react";
import { HEALTH_DAYS_COPY } from "@/content/portal/health-days";
import { TripSwitcher } from "@/components/portal/trip-switcher";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatLongDate } from "@/domain/shared/dates";
import { loadPortalTrips, pickTrip } from "@/domain/trips/portal";
import { requireClientPage } from "@/lib/auth/guards";
import { listInvoices } from "@/lib/services/billing";
import { listTravelDocuments } from "@/lib/services/files";
import { param } from "@/lib/utils";

export const metadata: Metadata = { title: "Documents" };

const ROW = "flex min-h-14 items-center gap-4 py-4 text-[18px] underline-offset-4 hover:underline";

/**
 * Documents (AC7.6): the itinerary as a PDF, the vouchers and travel papers
 * staff upload, and a direct traveller's invoices. Nothing medical: MediVision
 * gives reports to the traveller directly.
 */
export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const client = await requireClientPage();
  const trips = await loadPortalTrips(client.id);
  const current = pickTrip(trips, param(await searchParams, "trip") || undefined);
  const [files, invoices] = await Promise.all([
    current ? listTravelDocuments(current.id) : [],
    // Only invoices billed to the traveller (a direct trip); an agency's traveller is invoiced by their agency.
    listInvoices({ clientId: client.id }),
  ]);
  const tripInvoices = invoices.filter((i) => i.trip.id === current?.id && i.status !== "VOID");

  return (
    <>
      <header className="pk-night py-12 md:py-16">
        <div className="pk-frame">
          <p className="pk-label">Documents</p>
          <h1 className="pk-h1 mt-3">Your papers</h1>
          <p className="pk-body pk-read mt-5 text-night-muted">{HEALTH_DAYS_COPY.reportsDirect}</p>
        </div>
      </header>
      <div className="pk-paper pb-16 pt-10 md:pb-24 md:pt-14">
        <div className="pk-frame pk-read">
          {current && <TripSwitcher trips={trips} currentId={current.id} path="/trip/documents" />}
          {!current ? (
            <p className="pk-body text-mist-muted">Your documents appear here once your trip is set up.</p>
          ) : (
            <>
              <section aria-labelledby="itinerary-heading">
                <h2 id="itinerary-heading" className="pk-h2">
                  Your itinerary
                </h2>
                <ul className="mt-4 border-y border-paper-line">
                  <li>
                    <a href={`/trip/documents/itinerary?trip=${encodeURIComponent(current.id)}`} className={ROW} download>
                      <Download className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <span>
                        {current.name}, day by day <span className="text-mist-muted">(PDF)</span>
                      </span>
                    </a>
                  </li>
                </ul>
              </section>

              <section aria-labelledby="travel-heading" className="mt-14">
                <h2 id="travel-heading" className="pk-h2">
                  Vouchers and travel documents
                </h2>
                {files.length === 0 ? (
                  <p className="pk-body mt-4 text-mist-muted">Your coordinator adds vouchers and tickets here as they come in.</p>
                ) : (
                  <ul className="mt-4 divide-y divide-paper-line border-y border-paper-line">
                    {files.map((f) => (
                      <li key={f.id}>
                        <a href={`/trip/files/${f.id}`} className={ROW} download>
                          <FileText className="h-6 w-6 shrink-0" aria-hidden="true" />
                          <span className="min-w-0 break-words">
                            {f.fileName} <span className="text-mist-muted">· added {formatLongDate(f.createdAt)}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {tripInvoices.length > 0 && (
                <section aria-labelledby="invoice-heading" className="mt-14">
                  <h2 id="invoice-heading" className="pk-h2">
                    Invoices
                  </h2>
                  <ul className="mt-4 divide-y divide-paper-line border-y border-paper-line">
                    {tripInvoices.map((i) => (
                      <li key={i.id}>
                        <a href={`/trip/invoices/${i.id}`} className={ROW}>
                          <FileText className="h-6 w-6 shrink-0" aria-hidden="true" />
                          <span>
                            {i.kind === "INVOICE" ? "Invoice" : "Credit note"} {i.number} · {formatGbp(i.totalGbp, { pence: true })}{" "}
                            <span className="text-mist-muted">· {INVOICE_STATUS_LABELS[i.status]}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="reports-heading" className="mt-14">
                <h2 id="reports-heading" className="pk-h2">
                  Medical reports
                </h2>
                <p className="pk-body mt-4">{HEALTH_DAYS_COPY.reportsDirect}</p>
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}
