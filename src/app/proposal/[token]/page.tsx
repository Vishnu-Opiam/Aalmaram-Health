import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { brandContext } from "@/domain/agencies/brand";
import { formatGbp } from "@/domain/health-check/pricing";
import { PROPOSAL_TERMS } from "@/domain/quotes/terms";
import { addDays, formatDateRange, formatLongDate, toDateInputValue } from "@/domain/shared/dates";
import { blockDay, formatTime } from "@/domain/trips/blocks";
import { formatDuration } from "@/domain/vendors/profile";
import { loadProposalView } from "@/lib/services/agency-trips";
import { confirmProposalAction } from "./actions";

export const metadata: Metadata = { title: "Your proposal", robots: { index: false, follow: false } };

/**
 * The traveller's proposal (AC4.6): the plan, the health days and only the
 * selling price, in the agency's brand. Reached by a token link the agency
 * sends; there is no sign-in. Print-friendly for a PDF.
 */
export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await loadProposalView(token);
  if (!view) notFound();

  const brand = brandContext(view.agency, (id) => `/agency-logo/${id}?proposal=${encodeURIComponent(token)}`);
  const accent = brand.accent ?? "var(--color-teal-700)";
  const dayCount = Math.round((view.trip.endDate.getTime() - view.trip.startDate.getTime()) / 86_400_000) + 1;
  const days = Array.from({ length: dayCount }, (_, i) => {
    const key = toDateInputValue(addDays(view.trip.startDate, i));
    return {
      key,
      date: addDays(view.trip.startDate, i),
      items: view.items.filter((it) => blockDay(it.startsAt) === key),
      lines: view.supplierLines.filter((l) => toDateInputValue(l.day) === key),
    };
  });
  const confirmed = view.status === "CONFIRMED" || view.status === "APPROVED";

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 print:py-0 sm:py-14" style={{ ["--accent" as string]: accent }}>
      <header className="flex items-center justify-between gap-4 border-b border-sand-200 pb-6">
        <div className="flex items-center gap-3">
          {brand.logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- private, auth-checked route; next/image would cache it publicly
            <img src={brand.logoUrl} alt="" className="h-10 w-auto max-w-[160px] object-contain" />
          )}
          <div>
            <p className="font-serif text-xl tracking-tight text-ink-900">{brand.displayName}</p>
            {brand.endorsement && <p className="text-[13px] text-ink-500">{brand.endorsement}</p>}
          </div>
        </div>
        <p className="text-[13px] text-ink-500">Proposal for {view.trip.travellerName}</p>
      </header>

      <section className="py-8">
        <p className="text-[13px] font-medium uppercase tracking-[0.12em]" style={{ color: "var(--accent)" }}>
          Your week in Kerala
        </p>
        <h1 className="mt-2 font-serif text-3xl tracking-tight text-ink-900 sm:text-4xl">{view.trip.name}</h1>
        <p className="mt-3 text-[17px] text-ink-700">
          {formatDateRange(view.trip.startDate, view.trip.endDate)} · {view.trip.travellers}{" "}
          {view.trip.travellers === 1 ? "traveller" : "travellers"}
        </p>
        {view.priceGbp && (
          <p className="mt-5 text-[17px] text-ink-900">
            Price for the trip: <strong className="text-2xl tabular-nums">{formatGbp(view.priceGbp)}</strong>
          </p>
        )}
      </section>

      {view.healthDays.length > 0 && (
        <section aria-labelledby="health-heading" className="rounded-lg border border-sand-200 bg-sand-50 p-6">
          <h2 id="health-heading" className="text-lg font-semibold text-ink-900">
            Your health check, over three days
          </h2>
          <ol className="mt-4 space-y-3">
            {view.healthDays.map((d) => (
              <li key={d.dayNumber} className="text-[15px] text-ink-700">
                <span className="font-medium text-ink-900">
                  Health day {d.dayNumber}: {d.title}.
                </span>{" "}
                {d.description}
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="plan-heading" className="py-10">
        <h2 id="plan-heading" className="text-lg font-semibold text-ink-900">
          Day by day
        </h2>
        <ol className="mt-5 space-y-6">
          {days.map((d, i) => (
            <li key={d.key} className="break-inside-avoid border-l-2 pl-5" style={{ borderColor: "var(--accent)" }}>
              <h3 className="text-[15px] font-semibold text-ink-900">
                Day {i + 1} · {formatLongDate(d.date)}
                {i === 0 && view.trip.arrivalTime ? ` · arrive ${view.trip.arrivalTime}` : ""}
                {i === days.length - 1 && view.trip.departureTime ? ` · leave ${view.trip.departureTime}` : ""}
              </h3>
              {d.items.length === 0 && d.lines.length === 0 ? (
                <p className="mt-1 text-[15px] text-ink-500">{i === 0 ? "Arrive and rest." : "A free day."}</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {d.items.map((it) => (
                    <li key={it.id} className="text-[15px]">
                      <p className="text-ink-900">
                        <span className="tabular-nums text-ink-500">{formatTime(it.startsAt)}</span> {it.title}
                        <span className="text-ink-500"> · {formatDuration(it.durationMinutes)}</span>
                      </p>
                      {it.note && <p className="text-ink-600">{it.note}</p>}
                      {!it.health && it.description && <p className="text-ink-600">{it.description}</p>}
                    </li>
                  ))}
                  {d.lines.map((l) => (
                    <li key={l.id} className="text-[15px]">
                      <p className="text-ink-900">
                        {l.time && <span className="tabular-nums text-ink-500">{l.time} </span>}
                        {l.name}
                      </p>
                      {l.description && <p className="text-ink-600">{l.description}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
        {view.trip.stayNotes && <p className="mt-6 text-[15px] text-ink-600">{view.trip.stayNotes}</p>}
      </section>

      <section aria-labelledby="confirm-heading" className="rounded-lg border border-sand-200 p-6 print:hidden">
        <h2 id="confirm-heading" className="text-lg font-semibold text-ink-900">
          {confirmed ? "You have confirmed this plan" : "Happy with this plan?"}
        </h2>
        {confirmed ? (
          <p className="mt-2 text-[15px] text-ink-700">
            {view.status === "APPROVED"
              ? `${brand.displayName} has approved it and will be in touch about payment.`
              : `Thank you. ${brand.displayName} will review it and be in touch about payment.`}
          </p>
        ) : (
          <>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-ink-700">
              {PROPOSAL_TERMS.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <ActionForm action={confirmProposalAction.bind(null, token)} submitLabel="Confirm this plan" size="lg" className="mt-5">
              <label className="flex items-start gap-3 text-[15px] text-ink-800">
                <input type="checkbox" name="acceptTerms" className="mt-1 h-5 w-5" />
                <span>I have read the points above and agree to them.</span>
              </label>
            </ActionForm>
            <p className="mt-4 text-[13px] text-ink-500">This link works until {formatLongDate(view.expiresAt)}.</p>
          </>
        )}
      </section>
    </main>
  );
}
