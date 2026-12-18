import type { Metadata } from "next";
import { newsreader } from "@/app/fonts";
import { ArtForms, Lamplight, TheWeek } from "@/components/site/landing/evening";
import { LandingObserver } from "@/components/site/landing/observer";
import { AgencyWindow, Banyan, HealthDays, Hero, HowItWorks } from "@/components/site/landing/offer";
import { Questions, TakeHome, ThreeDays } from "@/components/site/landing/paper";
import { LANDING } from "@/content/site/landing";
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
 * Homepage: the Aal Care week, told through Kerala (Brief §6 Home). What it is (the
 * calm traveller), how it works (the boat past three landings), the health days (dinner
 * on the roof to the doctor's desk), what's tested and costs, who does what (the banyan),
 * what you take home, the other four days, evenings, agencies, questions, lamplight.
 */
export default async function HomePage() {
  const [{ prices }, testimonials, { providersChecked }] = await Promise.all([loadSitePackage(), loadSiteTestimonials(), loadSiteTrust()]);
  return (
    <div className={`landing ${newsreader.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <LandingObserver />

      <Hero providersChecked={providersChecked} />
      <HowItWorks />
      <HealthDays />
      <ThreeDays prices={prices} providersChecked={providersChecked} />
      <Banyan />
      <TakeHome testimonials={testimonials} />
      <TheWeek />
      <ArtForms />
      <AgencyWindow />
      <Questions />
      <Lamplight />
    </div>
  );
}
