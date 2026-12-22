import type { Metadata } from "next";
import { Band, BookButton, ClosingCta, Faq, frame, PageHero, Points } from "@/components/site/blocks";
import { BanyanMark } from "@/components/site/banyan-mark";
import { RealFace, TakeHomePack, ThreePlusFourBar, TrustStrip, TwoNumbers } from "@/components/site/cues";
import { loadSiteTrust } from "@/lib/services/standards";
import { claim } from "@/content/claims";
import { HEALTH_QUESTIONS, HOW_TESTS_HAPPEN, OPTIONAL_CONSULTATIONS } from "@/content/site/health-check";
import { HOME } from "@/content/site/home";
import { HEALTH_CHECK_PAGE as PAGE } from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";
import { PACKAGE_NAME } from "@/lib/brand";
import { loadSitePackage } from "@/lib/services/site-package";
import { cn } from "@/lib/utils";

// Test tables, timetable and price come from the package (AC2.9), refreshed in the background.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "The Health Check",
  description: PAGE.intro,
};

/**
 * The main product page (Brief §6 "The Health Check"): enough detail for an
 * agency to sell it. Trust comes from structure (tables, steps, who does what),
 * not a clinical style. Must not say it replaces the GP, guarantees anything, or
 * that healthy results rule out every condition.
 */
export default async function HealthCheckPage() {
  const seriousFindings = claim("seriousFindings");
  const [pkg, { providersChecked }] = await Promise.all([loadSitePackage(), loadSiteTrust()]);
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.palms} short>
        <BookButton />
        <RealFace />
      </PageHero>

      {/* What it is, and who does it. */}
      <section aria-labelledby="what-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-4">
          <BanyanMark className="h-14 w-14 text-brass" title={PACKAGE_NAME} />
          <h2 id="what-title" className="site-head mt-6">What it is, and who does it</h2>
        </div>
        <div className="space-y-6 md:col-span-7 md:col-start-6">
          <p className="site-lead">{PAGE.whatItIs}</p>
          <p className="leading-relaxed text-night-muted">{PAGE.whoDoesIt}</p>
          <TrustStrip className="pt-4" providersChecked={providersChecked} />
        </div>
      </section>

      {/* The tests, in plain language. */}
      <section aria-labelledby="tests-title" className={cn(frame, "bg-mist py-28 text-mist-ink md:py-36")}>
        <h2 id="tests-title" className="site-head">The tests</h2>
        <div className="mt-16 grid gap-16 lg:grid-cols-2 lg:gap-x-16">
          <TestTable
            title="Essential tests, for everyone"
            head={["Test", "What it tells you"]}
            rows={pkg.tables.essential}
          />
          <TestTable
            title="Added for your age and sex"
            head={["Test", "Who it is for"]}
            rows={pkg.tables.byAgeSex}
            note="Set from a short health questionnaire before you travel. A MediVision doctor approves your final list."
          />
          <TestTable
            title="Supporting tests, included as standard"
            head={["Area", "Tests"]}
            rows={pkg.tables.supporting}
            note={PAGE.extraTests}
            className="lg:col-span-2"
          />
        </div>
      </section>

      {/* How the tests happen. */}
      <section aria-labelledby="how-title" className={cn(frame, "py-28 md:py-36")}>
        <h2 id="how-title" className="site-head max-w-[36rem]">One morning of samples, one visit to the centre</h2>
        <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-x-10">
          {HOW_TESTS_HAPPEN.map((step) => (
            <li key={step.where} data-rise>
              <h3 className="text-[21px] font-medium">{step.where}</h3>
              <p className="mt-3 leading-relaxed text-night-muted">{step.what}</p>
              <dl className="mt-5 space-y-3 text-[16px]">
                <div>
                  <dt className="text-night-muted">Time</dt>
                  <dd>{step.time}</dd>
                </div>
                <div>
                  <dt className="text-night-muted">Preparation</dt>
                  <dd>{step.prep}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      {/* Three days for health, with a sample timetable. */}
      <section aria-labelledby="days-title" className={cn(frame, "bg-night-raised py-28 md:py-36")}>
        <h2 id="days-title" className="site-head">Three days for health</h2>
        <p className="mt-6 max-w-[40rem] leading-relaxed text-night-muted">{HOME.week.line}</p>
        <ThreePlusFourBar className="mt-12" />
        <ol className="mt-16 grid gap-12 md:grid-cols-3 md:gap-x-10">
          {pkg.healthDays.map((day) => (
            <li key={day.day} data-rise>
              <p className="text-[16px] text-night-muted">{day.day}</p>
              <h3 className="site-display mt-2 text-[clamp(1.75rem,1.3rem+1.2vw,2.4rem)] leading-tight">{day.title}</h3>
              <dl className="mt-6 space-y-4">
                {day.items.map((item) => (
                  <div key={item.time + item.text} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4">
                    <dt className="tabular-nums text-night-muted">{item.time}</dt>
                    <dd className="leading-relaxed">
                      {item.text}
                      <span className="block text-[16px] text-night-muted">{item.place}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-[16px] leading-relaxed text-night-muted">{day.description}</p>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-[16px] text-night-muted">A sample timetable. Times are typical and confirmed with MediVision for each traveller.</p>
      </section>

      {/* What you take home. */}
      <Band id="take-home" title="What you take home" tone="mist">
        <p className="site-lead">{claim("resultsGpCanUse")}</p>
        <ul data-rise="left" className="mt-8 space-y-2 leading-relaxed text-mist-muted">
          {HOME.takeHome.items.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className="mt-8">
          <TakeHomePack />
        </div>
      </Band>

      {/* Optional consultations: clearly secondary. */}
      <Band id="consultations" title="Optional consultations" intro={PAGE.consultationsNote}>
        <Points items={OPTIONAL_CONSULTATIONS} />
      </Band>

      {/* Price and the UK comparison, once confirmed. */}
      {pkg.prices && (
        <section aria-labelledby="price-title" className={cn(frame, "bg-mist py-28 text-mist-ink md:py-36")}>
          <h2 id="price-title" className="site-head">What it costs</h2>
          <TwoNumbers prices={pkg.prices} className="mt-14" />
        </section>
      )}

      {/* Health questions. */}
      <Band id="questions" title="Health questions" tone="raised">
        <Faq
          items={[...HEALTH_QUESTIONS, ...(seriousFindings ? [{ q: "What happens if something needs a closer look?", a: seriousFindings }] : [])]}
          tone="night"
        />
      </Band>

      <ClosingCta photo={PHOTOS.prow} text="Ask anything about the health check: what it includes, how the days work, and how it fits your week." />
    </>
  );
}

function TestTable({ title, head, rows, note, className }: { title: string; head: [string, string]; rows: [string, string][]; note?: string; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-[24px] font-medium">{title}</h3>
      <table className="mt-6 w-full border-collapse text-left">
        <thead>
          <tr className="text-[16px] text-mist-muted">
            <th scope="col" className="w-[40%] pb-3 pr-6 font-normal">{head[0]}</th>
            <th scope="col" className="pb-3 font-normal">{head[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b]) => (
            <tr key={a} className="border-t border-mist-raised align-top">
              <th scope="row" className="py-3 pr-6 font-medium">{a}</th>
              <td className="py-3 leading-relaxed text-mist-muted">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note && <p className="mt-4 text-[16px] leading-relaxed text-mist-muted">{note}</p>}
    </div>
  );
}
