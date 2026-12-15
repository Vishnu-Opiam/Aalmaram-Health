import type { Metadata } from "next";
import { Band, BookButton, ClosingCta, Faq, frame, PageHero, Photo, Points } from "@/components/site/blocks";
import { RealFace, TrustStrip } from "@/components/site/cues";
import { StandardsList } from "@/components/site/standards";
import { claim } from "@/content/claims";
import { IS_IT_SAFE_PAGE as PAGE } from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";
import { faqFor } from "@/content/site/shared";
import { loadSiteTrust } from "@/lib/services/standards";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Is it safe?",
  description: PAGE.intro,
};

// Vetting and published standards come from the database (AC9.2, AC9.3).
export const revalidate = 300;

/** Answers the trust question fully, for travellers and agencies (Brief §6 "Is it safe?"). */
export default async function IsItSafePage() {
  const seriousFindings = claim("seriousFindings");
  const { providersChecked, standards } = await loadSiteTrust();
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.palms} short>
        <BookButton />
        <RealFace />
      </PageHero>

      <section aria-label="Accreditation" className={cn(frame, "bg-night-raised py-10")}>
        <TrustStrip providersChecked={providersChecked} />
      </section>

      <Band id="vetting" title="What we check before we suggest anyone" tone="mist">
        <Points items={PAGE.vetting} tone="mist" />
      </Band>

      {/* What NABL accreditation means: the anchor the trust strip links to. */}
      <section id="nabl" aria-labelledby="nabl-title" className={cn(frame, "grid scroll-mt-20 gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <h2 id="nabl-title" className="site-head md:col-span-4">{PAGE.nabl.title}</h2>
        <div className="md:col-span-7 md:col-start-6">
          <ol data-rise className="space-y-6">
            {PAGE.nabl.points.map((point) => (
              <li key={point} className="site-lead">{point}</li>
            ))}
          </ol>
          <p className="mt-10 leading-relaxed text-night-muted">{claim("resultsGpCanUse")}</p>
          <ul className="mt-8 flex flex-wrap gap-x-8">
            {PAGE.nabl.links.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="inline-flex min-h-12 items-center underline underline-offset-4" rel="noopener noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Who does what, as two plain columns. */}
      <section aria-labelledby="roles-title" className={cn(frame, "bg-mist py-28 text-mist-ink md:py-36")}>
        <h2 id="roles-title" className="site-head max-w-[40rem]">{claim("whoDoesWhat")}</h2>
        <div className="mt-16 grid gap-14 md:grid-cols-12 md:gap-x-6">
          {[
            { title: "Aal Care", items: PAGE.roles.we, span: "md:col-span-5" },
            { title: "MediVision's doctors", items: PAGE.roles.medivision, span: "md:col-span-5 md:col-start-7" },
          ].map((col) => (
            <div key={col.title} className={col.span}>
              <h3 className="text-[21px] text-mist-muted">{col.title}</h3>
              <ul data-rise="left" className="mt-4 space-y-3 text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] leading-snug">
                {col.items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-14 max-w-[40rem] text-[16px] text-mist-muted">{claim("noMedicalAdvice")}</p>
      </section>

      {seriousFindings && (
        <Band id="closer-look" title="If something needs a closer look">
          <p className="site-lead">{seriousFindings}</p>
        </Band>
      )}

      {standards.length > 0 && (
        <Band id="standards" title="Our standards" tone="raised">
          <StandardsList standards={standards} />
        </Band>
      )}

      {/* Before you go: the four things, beside a quiet photograph. */}
      <section aria-labelledby="before-title" className={cn(frame, "grid gap-12 bg-night-raised py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-6">
          <h2 id="before-title" className="site-head">Four things to do before you go</h2>
          <div className="mt-14">
            <Points items={PAGE.beforeYouGo} />
          </div>
        </div>
        <Photo photo={PHOTOS.treatmentRoom} sizes="(min-width: 768px) 40vw, 100vw" className="aspect-[3/4] md:col-span-5 md:col-start-8" />
      </section>

      <Band id="if-something-goes-wrong" title="If something goes wrong">
        <Points items={PAGE.ifSomethingGoesWrong} />
      </Band>

      <Band id="faq" title="Questions about safety" tone="mist">
        <Faq items={faqFor(PAGE.faq)} />
        <p className="mt-10 text-[16px] text-mist-muted">
          How we handle your details: see our{" "}
          <a href="/privacy" className="underline underline-offset-4">privacy notice</a>.
        </p>
      </Band>

      <ClosingCta photo={PHOTOS.prow} />
    </>
  );
}
