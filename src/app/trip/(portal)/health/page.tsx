import type { Metadata } from "next";
import { Check, Clock, MapPin, UtensilsCrossed } from "lucide-react";
import { HEALTH_DAYS_COPY as COPY } from "@/content/portal/health-days";
import { TripSwitcher } from "@/components/portal/trip-switcher";
import { longDay } from "@/components/portal/days/plan";
import { loadPortalTrips, pickTrip } from "@/domain/trips/portal";
import { requireClientPage } from "@/lib/auth/guards";
import { loadHealthDays } from "@/lib/services/portal-health";
import { param } from "@/lib/utils";

export const metadata: Metadata = { title: "Health days" };

/**
 * The traveller's health days (AC7.3): where to be and when, how to prepare,
 * the indicative tests (the doctor confirms the final list), the questionnaire,
 * and what they take home. Approved wording only; no medical advice.
 */
export default async function HealthDaysPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const client = await requireClientPage();
  const trips = await loadPortalTrips(client.id);
  const current = pickTrip(trips, param(await searchParams, "trip") || undefined);
  const view = current ? await loadHealthDays(current.id, client.id) : null;

  return (
    <>
      <header className="pk-night py-12 md:py-16">
        <div className="pk-frame">
          <p className="pk-label">Health days</p>
          <h1 className="pk-h1 mt-3">Your health check</h1>
          <p className="pk-body pk-read mt-5 text-night-muted">{COPY.lead}</p>
        </div>
      </header>

      <div className="pk-paper pb-16 pt-10 md:pb-24 md:pt-14">
        {current && trips.length > 1 && (
          <div className="pk-frame mb-10">
            <TripSwitcher trips={trips} currentId={current.id} path="/trip/health" />
          </div>
        )}

        {!view || view.days.length === 0 ? (
          <section className="pk-frame pk-read" aria-labelledby="days-heading">
            <h2 id="days-heading" className="pk-h2">
              Your health days are being arranged
            </h2>
            <p className="pk-body mt-4 text-mist-muted">Your dates and times appear here once they are set with MediVision.</p>
          </section>
        ) : (
          <section className="pk-frame" aria-labelledby="days-heading">
            <h2 id="days-heading" className="pk-h2">
              Where to be, and when
            </h2>
            <ol className="mt-8 grid gap-6 lg:grid-cols-3">
              {view.days.map((day) => (
                <li key={day.dayNumber} className="border-t-2 border-gold-500 pt-5">
                  <p className="pk-label">
                    Health day {day.dayNumber} · {longDay(day.date)}
                  </p>
                  <h3 className="mt-2 font-display text-[26px] leading-tight">{day.title}</h3>
                  {day.items.some((i) => i.fasting) && (
                    <p className="mt-4 flex gap-3 text-[18px] leading-relaxed">
                      <UtensilsCrossed className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>
                        <span className="font-medium">Fasting. </span>
                        {COPY.fasting}
                      </span>
                    </p>
                  )}
                  <ul className="mt-5 space-y-5">
                    {day.items.map((item) => (
                      <li key={`${item.time}-${item.title}`}>
                        <p className="flex items-center gap-2 text-[18px] font-medium">
                          <Clock className="h-5 w-5 shrink-0" aria-hidden="true" />
                          {item.time} to {item.endTime}
                        </p>
                        <p className="mt-1 text-[18px]">{item.title}</p>
                        <p className="mt-1 flex gap-2 text-[17px] text-mist-muted">
                          <MapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
                          {item.place}
                        </p>
                        {item.text && <p className="mt-2 text-[17px] leading-relaxed text-mist-muted">{item.text}</p>}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </section>
        )}

        {view && (
          <>
            <section className="pk-frame pk-section" aria-labelledby="questionnaire-heading">
              <h2 id="questionnaire-heading" className="pk-h2">
                {COPY.questionnaireTitle}
              </h2>
              <p className="pk-body pk-read mt-4 flex items-start gap-3">
                {view.questionnaire.done && (
                  <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-600 text-white" aria-hidden="true">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                )}
                <span>{view.questionnaire.done ? COPY.questionnaireDone : COPY.questionnaireToDo}</span>
              </p>
              {!view.questionnaire.done && view.questionnaire.url && (
                <a
                  href={view.questionnaire.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex min-h-12 items-center text-[18px] font-medium underline underline-offset-4"
                >
                  Open MediVision&rsquo;s questionnaire<span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </section>

            <section className="pk-frame pk-section" aria-labelledby="tests-heading">
              <h2 id="tests-heading" className="pk-h2">
                {COPY.testsTitle}
              </h2>
              <p className="pk-body pk-read mt-4 font-medium">{COPY.testsNote}</p>
              {!view.personalised && <p className="pk-body pk-read mt-3 text-mist-muted">{COPY.testsGeneral}</p>}
              <TestList title="For everyone" tests={view.tests.essential.map((t) => ({ test: t, note: null }))} />
              <TestList title={COPY.forYouTitle} tests={view.tests.forYou} />
              <TestList title={COPY.ifAdvisedTitle} tests={view.tests.ifDoctorAdvises} />
            </section>

            {view.preparation.length > 0 && (
              <section className="pk-frame pk-section" aria-labelledby="prep-heading">
                <h2 id="prep-heading" className="pk-h2">
                  {COPY.preparationTitle}
                </h2>
                <ul className="pk-read mt-6 list-disc space-y-3 pl-6 text-[18px] leading-relaxed">
                  {view.preparation.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="pk-frame pk-section" aria-labelledby="takehome-heading">
              <h2 id="takehome-heading" className="pk-h2">
                {COPY.takeHomeTitle}
              </h2>
              <ul className="pk-read mt-6 list-disc space-y-3 pl-6 text-[18px] leading-relaxed">
                {view.takeHome.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="pk-body pk-read mt-6">{COPY.reportsDirect}</p>
            </section>

            {view.closerLook && (
              <section className="pk-frame pk-section" aria-labelledby="closer-heading">
                <h2 id="closer-heading" className="pk-h2">
                  {COPY.closerLookTitle}
                </h2>
                <p className="pk-body pk-read mt-4">{view.closerLook}</p>
              </section>
            )}

            <p className="pk-frame pk-read mt-12 text-[17px] text-mist-muted">{COPY.noAdvice}</p>
          </>
        )}
      </div>
    </>
  );
}

function TestList({ title, tests }: { title: string; tests: { test: { name: string; plainName: string; whatItTellsYou: string }; note: string | null }[] }) {
  if (tests.length === 0) return null;
  return (
    <div className="mt-10">
      <h3 className="pk-label">{title}</h3>
      <ul className="mt-4 divide-y divide-paper-line border-y border-paper-line">
        {tests.map(({ test, note }) => (
          <li key={test.name} className="grid gap-1 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-8">
            <p className="text-[18px] font-medium">{test.plainName}</p>
            <p className="text-[17px] leading-relaxed text-mist-muted">
              {test.whatItTellsYou}
              {note && <span className="mt-1 block">{note}</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
