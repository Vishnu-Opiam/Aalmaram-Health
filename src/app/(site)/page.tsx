import type { Metadata } from "next";
import { newsreader } from "@/app/fonts";
import { Aalmaram, Backwaters, Coast, Falls, Hills, OldPort } from "@/components/site/landing/day";
import { ArtForms, Lamplight, TheWeek } from "@/components/site/landing/evening";
import { LandingObserver } from "@/components/site/landing/observer";
import { AgenciesBand, Questions, TakeHome, ThreeDays } from "@/components/site/landing/paper";
import { LANDING, TIMES } from "@/content/site/landing";
import { loadSitePackage } from "@/lib/services/site-package";
import { loadSiteTestimonials } from "@/lib/services/feedback";
import { loadSiteTrust } from "@/lib/services/standards";
import "./landing.css";

// The price comes from the package once confirmed (AC2.9), refreshed in the background.
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: `${LANDING.metaTitle} · Aal Care` },
  description: LANDING.metaDescription,
  openGraph: { images: [{ url: "/landing/01-1200.webp", width: 1200, height: 800 }] },
};

/**
 * Lite mode (05 §8), decided once before first paint: data saver or a small
 * device keeps two layers per chapter. `data-js` lets reveals start hidden only
 * when something will show them.
 */
const BOOT = `(function(d,n){d.dataset.js="";if((n.connection&&n.connection.saveData)||(n.deviceMemory&&n.deviceMemory<=4))d.dataset.lite=""})(document.documentElement,navigator)`;

/**
 * Homepage: one day in Kerala, from the hills to the sea (docs/website/landing).
 * Mist on the tea hills at dawn, falling water, the backwaters, the old port,
 * the great banyan (the health check, on paper), the rest of the week, the coast
 * at sunset, the art forms after dark, and lamplight under the banyan.
 */
export default async function HomePage() {
  const [{ prices }, testimonials, { providersChecked }] = await Promise.all([loadSitePackage(), loadSiteTestimonials(), loadSiteTrust()]);
  return (
    <div className={`landing ${newsreader.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <LandingObserver />

      {/* The time of day, the page's progress through one day (M-TIME). */}
      <p className="l-time" aria-hidden="true">
        <span data-time-now={TIMES[0]} data-turn="a">
          {TIMES[0]}
        </span>
      </p>

      <Hills providersChecked={providersChecked} />
      <Falls />
      <Backwaters />
      <OldPort />
      <Aalmaram />
      <ThreeDays prices={prices} providersChecked={providersChecked} />
      <TakeHome testimonials={testimonials} />
      <TheWeek />
      <Coast />
      <ArtForms />
      <AgenciesBand />
      <Questions />
      <Lamplight />
    </div>
  );
}
