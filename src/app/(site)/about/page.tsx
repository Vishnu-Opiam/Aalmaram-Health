import type { Metadata } from "next";
import { Band, BookButton, ClosingCta, frame, PageHero } from "@/components/site/blocks";
import { BanyanMark } from "@/components/site/banyan-mark";
import { RealFace } from "@/components/site/cues";
import { claim } from "@/content/claims";
import { ABOUT_PAGE as PAGE } from "@/content/site/pages";
import { PHOTOS } from "@/content/site/photos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About",
  description: PAGE.intro,
};

/** Who we are, the name, and our clinical partner (Brief §6 "About"). Team photos wait on assets. */
export default function AboutPage() {
  return (
    <>
      <PageHero title={PAGE.title} intro={PAGE.intro} photo={PHOTOS.canal} short>
        <BookButton />
        <RealFace />
      </PageHero>

      <section aria-labelledby="what-title" className={cn(frame, "grid gap-12 py-28 md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <h2 id="what-title" className="site-head md:col-span-4">What we do</h2>
        <div className="md:col-span-7 md:col-start-6">
          <p className="site-lead">{PAGE.whatWeAre}</p>
          <p className="mt-8 leading-relaxed text-night-muted">{claim("whoDoesWhat")}</p>
        </div>
      </section>

      <section aria-labelledby="name-title" className={cn(frame, "grid gap-12 bg-mist py-28 text-mist-ink md:grid-cols-12 md:gap-x-6 md:py-36")}>
        <div className="md:col-span-4">
          <BanyanMark className="h-20 w-20" />
          <h2 id="name-title" className="site-head mt-6">The name</h2>
        </div>
        <p className="site-lead md:col-span-7 md:col-start-6">{PAGE.name}</p>
      </section>

      <Band id="partner" title="Our clinical partner">
        <p className="site-lead">{PAGE.partner}</p>
        <p className="mt-8 text-[16px] leading-relaxed text-night-muted">{claim("noMedicalAdvice")}</p>
      </Band>

      <ClosingCta photo={PHOTOS.hills} />
    </>
  );
}
