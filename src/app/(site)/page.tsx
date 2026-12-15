import type { Metadata } from "next";
import { BookButton, ClosingCta, Faq, frame, fullScreen, MoreLink, Photo } from "@/components/site/blocks";
import { RealFace, TakeHomePack, ThreePlusFourBar, TrustStrip, TwoNumbers } from "@/components/site/cues";
import { PlaceBand } from "@/components/site/journey-track";
import { claim } from "@/content/claims";
import { AT_A_GLANCE } from "@/content/site/health-check";
import { HOME } from "@/content/site/home";
import { PHOTOS } from "@/content/site/photos";
import { FAQ, PLACE_NAMES, RIGHT_FOR_YOU } from "@/content/site/shared";
import { loadSitePackage } from "@/lib/services/site-package";
import { loadSiteTestimonials } from "@/lib/services/feedback";
import { loadSiteTrust } from "@/lib/services/standards";
import { cn } from "@/lib/utils";

// The price comes from the package once confirmed (AC2.9), refreshed in the background.
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: `${HOME.metaTitle} · Aal Care` },
  description: HOME.hero.line,
};

/**
 * Homepage (Positioning Brief §6 "Home"): in one screen, what we offer and why to
 * trust it. Then what's tested, the week, the price, who does what, what you take
 * home, whether it suits you, Kerala, agencies, questions and a person.
 */
export default async function HomePage() {
  const [{ prices }, testimonials, { providersChecked }] = await Promise.all([loadSitePackage(), loadSiteTestimonials(), loadSiteTrust()]);
  return (
    <>
      {/* Hero: the calm traveller (placeholder: the lake at dawn until our own photograph), the one line, the trust strip. */}
      <section data-hero className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-night text-night-ink">
        <div data-shutter className="absolute inset-0 -z-10">
          <Photo photo={PHOTOS.lake} sizes={fullScreen(PHOTOS.lake)} priority drift className="h-full w-full" />
        </div>
        <div className="absolute inset-x-0 top-0 -z-10 h-44 bg-[linear-gradient(rgb(8_12_14/0.5),transparent)]" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-[70%] bg-[linear-gradient(transparent,rgb(8_12_14/0.78))]" aria-hidden="true" />

        <div className={cn(frame, "grid items-end gap-8 pb-6 pt-40 md:grid-cols-12 md:pb-4")}>
          <h1 className="site-display text-[30vw] md:col-span-8 md:text-[22vw]">
            <span data-hero-rest className="site-lead block max-w-[22ch] font-[family-name:var(--font-site-sans)] tracking-normal">{HOME.hero.kicker}</span>
            <span data-hero-word className="-ml-[0.04em] block leading-[0.8]">Kerala</span>
          </h1>
          <div data-hero-rest className="md:col-span-4 md:col-start-9 md:pb-[2vw]">
            <p className="max-w-[26rem] leading-relaxed">{HOME.hero.line}</p>
            <BookButton className="mt-7" />
            <RealFace className="mt-3" />
          </div>
        </div>
        <div className={cn(frame, "pb-8 pt-6")}>
          <TrustStrip providersChecked={providersChecked} />
        </div>
      </section>

      {/* What's tested, at a glance: three lines, each to the full lists. */}
      <section aria-labelledby="tested-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-4">
          <h2 id="tested-title" className="site-head">{HOME.whatsTested.title}</h2>
          <p className="mt-6 leading-relaxed text-night-muted">{HOME.whatsTested.intro}</p>
          <MoreLink href="/health-check" className="mt-4">See every test</MoreLink>
        </div>
        <ul data-rise className="grid gap-12 md:col-span-7 md:col-start-6">
          {AT_A_GLANCE.map((item) => (
            <li key={item.title}>
              <h3 className="site-display text-[clamp(1.75rem,1.3rem+1.2vw,2.4rem)] leading-tight">{item.title}</h3>
              <p className="mt-3 max-w-[38rem] leading-relaxed text-night-muted">{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Your week: the 3 + 4 bar. */}
      <section aria-labelledby="week-title" className={cn(frame, "bg-mist py-28 text-mist-ink md:py-36")}>
        <div className="grid gap-8 md:grid-cols-12 md:gap-x-6">
          <h2 id="week-title" className="site-head md:col-span-5">{HOME.week.title}</h2>
          <div data-rise className="md:col-span-6 md:col-start-7">
            <p className="site-lead">{HOME.week.line}</p>
            <MoreLink href="/your-week" className="mt-4">See how a week can look</MoreLink>
          </div>
        </div>
        <ThreePlusFourBar tone="mist" className="mt-14" />
      </section>

      {/* The two numbers, once our price is confirmed. */}
      {prices && (
        <section aria-labelledby="cost-title" className={cn(frame, "py-28 md:py-36")}>
          <h2 id="cost-title" className="site-head">{HOME.twoNumbers.title}</h2>
          <TwoNumbers prices={prices} tone="night" className="mt-14" />
        </section>
      )}

      {/* Who does what. */}
      <section aria-labelledby="roles-title" className={cn(frame, "bg-night-raised py-28 md:py-36")}>
        <h2 id="roles-title" className="site-head max-w-[40rem]">{claim("whoDoesWhat")}</h2>
        <div className="mt-16 grid gap-14 md:grid-cols-12 md:gap-x-6">
          {[
            { title: "Aal Care", items: HOME.whoDoesWhat.we, span: "md:col-span-5" },
            { title: "MediVision's doctors", items: HOME.whoDoesWhat.medivision, span: "md:col-span-5 md:col-start-7" },
          ].map((col) => (
            <div key={col.title} className={col.span}>
              <h3 className="text-[21px] text-night-muted">{col.title}</h3>
              <ul data-rise="left" className="mt-4 space-y-3 text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-snug">
                {col.items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-14 max-w-[40rem] text-[16px] text-night-muted">{claim("noMedicalAdvice")}</p>
      </section>

      {/* What you take home. */}
      <section aria-labelledby="home-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <Photo photo={PHOTOS.palms} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[4/5] md:col-span-5" />
        <div className="md:col-span-6 md:col-start-7 md:self-center">
          <h2 id="home-title" className="site-head">{HOME.takeHome.title}</h2>
          <p className="site-lead mt-8">{claim("resultsGpCanUse")}</p>
          <ul data-rise="left" className="mt-8 space-y-2 leading-relaxed text-night-muted">
            {HOME.takeHome.items.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-8">
            <TakeHomePack />
          </div>
        </div>
      </section>

      {/* Travellers' own words (AC8.5): approved, consented quotes only; never invented. */}
      {testimonials.length > 0 && (
        <section aria-labelledby="travellers-title" className={cn(frame, "py-28 md:py-36")}>
          <h2 id="travellers-title" className="site-head">{HOME.travellers.title}</h2>
          <ul className="mt-12 grid gap-12 md:grid-cols-3 md:gap-x-6">
            {testimonials.map((t) => (
              <li key={t.id}>
                <figure>
                  {t.photoIds[0] && (
                    // Served only while consent stands; a plain img so a withdrawn photo is never kept by the image optimiser.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/testimonials/photos/${t.photoIds[0]}`} alt={`From ${t.attribution}'s trip`} loading="lazy" className="mb-6 aspect-[4/3] w-full object-cover" />
                  )}
                  <blockquote className="site-lead whitespace-pre-line">{t.quote}</blockquote>
                  <figcaption className="mt-4 text-night-muted">{t.attribution}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-sm text-night-muted">{HOME.travellers.note}</p>
        </section>
      )}

      {/* Is this right for you: an honest filter. */}
      <section aria-labelledby="fit-title" className={cn(frame, "grid gap-12 bg-mist py-28 text-mist-ink md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <h2 id="fit-title" className="site-head md:col-span-4">Is this right for you?</h2>
        <div className="grid gap-10 sm:grid-cols-2 md:col-span-7 md:col-start-6">
          <div>
            <h3 className="text-[21px] font-medium">It suits you if</h3>
            <ul data-rise="left" className="mt-3 space-y-2 leading-relaxed text-mist-muted">
              {RIGHT_FOR_YOU.suits.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[21px] font-medium">It is not for</h3>
            <ul data-rise="left" className="mt-3 space-y-2 leading-relaxed text-mist-muted">
              {RIGHT_FOR_YOU.notFor.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <PlaceBand names={PLACE_NAMES} />

      {/* Kerala's history and culture. */}
      <section aria-labelledby="kerala-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-5 md:self-center">
          <h2 id="kerala-title" className="site-head">{HOME.kerala.title}</h2>
          <p className="site-lead mt-8">{HOME.kerala.line}</p>
          <MoreLink href="/your-week" className="mt-6">Your week in Kerala</MoreLink>
        </div>
        <Photo photo={PHOTOS.kathakaliStage} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[3/2] md:col-span-6 md:col-start-7" />
      </section>

      {/* For travel agencies: one line and a link. */}
      <section aria-labelledby="agencies-title" className={cn(frame, "bg-night-raised py-20")}>
        <div className="grid gap-6 md:grid-cols-12 md:items-baseline md:gap-x-6">
          <h2 id="agencies-title" className="text-[24px] font-medium md:col-span-4">{HOME.agencies.title}</h2>
          <div className="md:col-span-7 md:col-start-6">
            <p className="leading-relaxed text-night-muted">{HOME.agencies.line}</p>
            <MoreLink href="/for-travel-agencies" className="mt-3">Working with travel agencies</MoreLink>
          </div>
        </div>
      </section>

      {/* Questions. */}
      <section id="faq" aria-labelledby="faq-title" className={cn(frame, "grid scroll-mt-20 gap-14 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-6">
          <h2 id="faq-title" className="site-head">Questions people ask</h2>
          <div data-rise>
            <Faq items={FAQ} tone="night" className="mt-10" />
          </div>
          <MoreLink href="/is-it-safe" className="mt-10">Is it safe?</MoreLink>
        </div>
        <div className="relative hidden md:col-span-5 md:col-start-8 md:block">
          <Photo photo={PHOTOS.nets} sizes="40vw" className="sticky top-28 aspect-[3/4]" />
        </div>
      </section>

      <ClosingCta photo={PHOTOS.hills} />
    </>
  );
}
