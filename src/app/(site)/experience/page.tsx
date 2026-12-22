import type { Metadata } from "next";
import { newsreader } from "@/app/fonts";
import { AgenciesBand } from "@/components/site/landing/bands";
import { Lamplight, TheWeek } from "@/components/site/landing/evening";
import { LandingObserver } from "@/components/site/landing/observer";
import { Questions, TakeHome, ThreeDays } from "@/components/site/landing/paper";
import { Story } from "@/components/site/landing/story/story";
import { LANDING } from "@/content/site/landing";
import { loadSitePackage } from "@/lib/services/site-package";
import { loadSiteTestimonials } from "@/lib/services/feedback";
import { loadSiteTrust } from "@/lib/services/standards";
import "../landing.css";
import "../story.css";

// The price comes from the package once confirmed (AC2.9), refreshed in the background.
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Next year: one traveller's week in Kerala · Aal Care" },
  description: "An animated story: one traveller, one week in Kerala, and the check-up that kept moving to next year.",
  alternates: { canonical: "/experience" },
  openGraph: { images: [{ url: "/landing/01-1200.webp", width: 1200, height: 800 }] },
};

/**
 * Lite mode (05 §8), decided once before first paint: data saver or a small
 * device keeps two layers per chapter. `data-js` lets reveals start hidden only
 * when something will show them.
 */
const BOOT = `(function(d,n,w){d.dataset.js="";if((n.connection&&n.connection.saveData)||(n.deviceMemory&&n.deviceMemory<=4))d.dataset.lite="";if(w.matchMedia("(prefers-reduced-motion: no-preference)").matches&&w.innerHeight>=480)d.dataset.story=""})(document.documentElement,navigator,window)`;

/**
 * The animated experience (docs/website/landing/12), linked quietly from the homepage: the "Next year" story first, one
 * traveller's week from the check-up she keeps postponing to the folder on her kitchen
 * table, then the facts in plain bands: what's tested and costs, what you take home, the
 * other four days, agencies, questions, and the lamplit invitation.
 */
export default async function ExperiencePage() {
  const [{ prices }, testimonials, { providersChecked }] = await Promise.all([loadSitePackage(), loadSiteTestimonials(), loadSiteTrust()]);
  return (
    <div className={`landing ${newsreader.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <LandingObserver />

      <Story providersChecked={providersChecked} />
      <ThreeDays prices={prices} providersChecked={providersChecked} />
      <TakeHome testimonials={testimonials} />
      <TheWeek />
      <AgenciesBand />
      <Questions />
      <Lamplight />
    </div>
  );
}
