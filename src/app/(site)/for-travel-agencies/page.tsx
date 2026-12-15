import type { Metadata } from "next";
import { Band, BookButton, frame, PageHero, Points } from "@/components/site/blocks";
import { ThreePlusFourBar, TrustStrip } from "@/components/site/cues";
import { StandardsList } from "@/components/site/standards";
import { claim } from "@/content/claims";
import { AGENCIES_PAGE as PAGE } from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";
import { loadSiteTrust } from "@/lib/services/standards";
import { cn } from "@/lib/utils";
import { PartnerForm } from "./partner-form";

export const metadata: Metadata = {
  title: "For travel agencies",
  description: PAGE.intro,
};

// Vetting and published standards come from the database (AC9.2, AC9.3).
export const revalidate = 300;

/**
 * Turns an agency's look at the site into a conversation (Brief §6 "For travel
 * agencies"). Must not say "we send you clients", anything about fees, or "we
 * never undercut you". The portal screenshot and the case manager's face wait
 * on assets (Brief §10).
 */
export default async function ForTravelAgenciesPage() {
  const { providersChecked, standards } = await loadSiteTrust();
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.kochi} short>
        <BookButton href="#become-a-partner">Become a partner</BookButton>
      </PageHero>

      <section aria-label="Accreditation" className={cn(frame, "bg-night-raised py-10")}>
        <TrustStrip providersChecked={providersChecked} />
      </section>

      {/* The offer, in the words of Part B §7, and the shape of the week. */}
      <section aria-labelledby="offer-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <h2 id="offer-title" className="site-head md:col-span-4">A health programme you can sell as your own</h2>
        <div className="md:col-span-7 md:col-start-6">
          <p className="site-lead">{PAGE.description}</p>
          <ThreePlusFourBar className="mt-12" />
          <p className="site-display mt-14 text-[clamp(1.75rem,1.3rem+1.2vw,2.4rem)] leading-tight">{claim("neverMarketToClients")}</p>
        </div>
      </section>

      <Band id="what-you-get" title="What you get" tone="mist">
        <Points items={PAGE.whatYouGet} tone="mist" />
      </Band>

      <Band id="why-us" title="Why us">
        <Points items={PAGE.whyUs} />
        <p className="mt-12 leading-relaxed text-night-muted">{claim("resultsGpCanUse")}</p>
      </Band>

      <section aria-labelledby="steps-title" className={cn(frame, "bg-night-raised py-28 md:py-36")}>
        <h2 id="steps-title" className="site-head">How it works for you</h2>
        <ol className="mt-16 grid gap-12 md:grid-cols-5 md:gap-x-8">
          {PAGE.steps.map((step, i) => (
            <li key={step.title} data-rise>
              <p className="site-display text-[clamp(3rem,2rem+3vw,5rem)] leading-none text-brass" aria-hidden="true">{i + 1}</p>
              <h3 className="mt-4 text-[21px] font-medium">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-night-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {standards.length > 0 && (
        <Band id="standards" title="Our standards" tone="mist">
          <StandardsList standards={standards} tone="mist" />
        </Band>
      )}

      <Band id="questions" title="Agency questions" tone="mist">
        <dl data-rise className="space-y-8">
          {PAGE.questions.map(({ q, claim: id }) => {
            const answer = claim(id);
            return answer ? (
              <div key={q}>
                <dt className="text-[21px] font-medium">{q}</dt>
                <dd className="mt-2 max-w-[40rem] leading-relaxed text-mist-muted">{answer}</dd>
              </div>
            ) : null;
          })}
          <div>
            <dt className="text-[21px] font-medium">When can my clients travel?</dt>
            <dd className="mt-2 max-w-[40rem] leading-relaxed text-mist-muted">
              See <a href="/why-kerala#seasons" className="underline underline-offset-4">Kerala through the year</a>.
            </dd>
          </div>
        </dl>
      </Band>

      {/* Become a partner: the one action on this page. */}
      <section id="become-a-partner" aria-labelledby="partner-title" className={cn(frame, "grid scroll-mt-20 gap-14 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-4">
          <h2 id="partner-title" className="site-head">Become a partner</h2>
          <p className="mt-6 leading-relaxed text-night-muted">
            Tell us about your agency and we will set up a 20-minute call. {PAGE.sampleReportPack}
          </p>
        </div>
        <div className="bg-mist p-6 text-mist-ink sm:p-10 md:col-span-7 md:col-start-6">
          <PartnerForm />
        </div>
      </section>
    </>
  );
}
