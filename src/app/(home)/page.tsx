import type { Metadata } from "next";
import { gambarino, generalSansLazy } from "@/app/fonts";
import { Call, Check, Closer, Copy, Fit, Header, Hero, Jump, OneLine, People, Price, Proof, Questions, StickyCall, Stories, TakeHome, Travel, Week } from "@/components/site/home/sections";
import { LivingStart } from "@/components/site/home/living-start";
import { BanyanMark } from "@/components/site/banyan-mark";
import { SITE_MENU } from "@/components/site/nav";
import { MAIN, SOURCES } from "@/content/site/main";
import { COMPANY } from "@/content/site/shared";
import { BRAND, PACKAGE_NAME } from "@/lib/brand";
import { appUrl, contactEmail, contactPhone, siteIndexable, whatsappNumber } from "@/lib/env";
import { loadSiteTestimonials } from "@/lib/services/feedback";
import { loadSitePackage } from "@/lib/services/site-package";
import "./home.css";
import images from "@/components/site/home/images.json";

// Static, refreshed in the background so a confirmed price or an approved review appears by itself.
export const revalidate = 300;

const OG_IMAGE = { url: "/home/og.jpg", width: 1200, height: 630, alt: "A model of a banyan tree on a small island in the Kerala backwaters" };

export const metadata: Metadata = {
  title: { absolute: MAIN.title },
  description: MAIN.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: BRAND, locale: "en_GB", title: MAIN.title, description: MAIN.description, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: MAIN.title, description: MAIN.description, images: [OG_IMAGE] },
};

/** Runs before the first paint: hides the hero's finished island only where its building can be shown.
 *  home.css brings the picture back after a moment whatever else happens. */
const ARRIVE = `(function(){var c=navigator.connection||{};if(matchMedia("(prefers-reduced-motion: no-preference)").matches&&!c.saveData&&!/2g|3g/.test(c.effectiveType||""))document.documentElement.dataset.arrive=""})()`;

/** Only what the page itself says. Price, address, people and ratings join when they are real and visible. */
function structuredData() {
  const url = `${appUrl().replace(/\/$/, "")}/`;
  const id = (name: string) => ({ "@id": `${url}#${name}` });
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...id("org"), name: BRAND, url, logo: `${url}home/logo.png`, description: MAIN.about, ...(contactEmail() && { email: contactEmail() }), ...(contactPhone() && { telephone: contactPhone() }) },
      { "@type": "WebSite", ...id("site"), name: BRAND, url, publisher: id("org") },
      { "@type": "WebPage", ...id("page"), url, name: MAIN.title, description: MAIN.description, inLanguage: "en-GB", isPartOf: id("site"), about: id("service") },
      { "@type": "Service", ...id("service"), name: PACKAGE_NAME, serviceType: "Arranging a preventive health check and a week in Kerala", description: MAIN.check.lead, provider: id("org"), areaServed: { "@type": "AdministrativeArea", name: "Kerala, India" } },
    ],
  };
}

function Contact() {
  const [email, phone, whatsapp] = [contactEmail(), contactPhone(), whatsappNumber()];
  if (!email && !phone && !whatsapp) return <p className="hp-next"><Copy text="[[WhatsApp number, phone and email]]" /></p>;
  return (
    <p className="hp-next">
      Rather write or ring?{" "}
      {whatsapp && <a className="hp-link" href={`https://wa.me/${whatsapp}`}>WhatsApp</a>} {phone && <a className="hp-link" href={`tel:${phone.replace(/[^+\d]/g, "")}`}>{phone}</a>}{" "}
      {email && <a className="hp-link" href={`mailto:${email}`}>{email}</a>}
    </p>
  );
}

export default async function MainLandingPage() {
  const [{ prices }, approved] = await Promise.all([loadSitePackage(), loadSiteTestimonials()]);
  // Demo data must never read as a real traveller's review on the launched site.
  const testimonials = siteIndexable() ? approved.filter((t) => !t.quote.includes("(demo)")) : approved;
  return (
    <div className={`hp ${gambarino.variable} ${generalSansLazy.variable}`}>
      <a href="#main" className="hp-skip">Skip to content</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData()).replace(/</g, "\\u003c") }} />
      {"build" in images["hero-island"] && <script dangerouslySetInnerHTML={{ __html: ARRIVE }} />}
      <LivingStart />
      <Header />
      <main id="main">
        <Hero cue={<p className="hp-cue"><BanyanMark />{MAIN.hero.cue}</p>} />
        <div className="hp-journey">
          <Jump />
          <OneLine />
          <Proof title={MAIN.proof.title} items={MAIN.proof.items} testimonials={testimonials} />
          <Week />
          <Check sources={<a href="#sources" className="hp-link">Where this comes from</a>} />
          <Closer />
          <People />
          <TakeHome />
          <Price amount={prices?.ours}>
            <div className="hp-compare">
              <h3 className="hp-serif">{MAIN.compare.title}</h3>
              <div>{MAIN.compare.text.map((t) => <p key={t}>{t}</p>)}</div>
            </div>
          </Price>
          <Stories />
          <Fit />
          <Travel />
          <Questions />
          <StickyCall />
        </div>
        <Call contact={<Contact />} />
      </main>
      <footer className="hp-foot">
        <div className="hp-wrap">
          <div className="hp-foot-grid">
            <div>
              <p className="hp-brand"><BanyanMark />Aal Care</p>
              <p className="hp-foot-about">{MAIN.name}</p>
            </div>
            <nav aria-labelledby="foot-more">
              <h2 id="foot-more">Read more</h2>
              <ul>
                {SITE_MENU.filter((m) => m.href !== "/for-travel-agencies").map((m) => (
                  <li key={m.href}><a href={m.href}>{m.label}</a></li>
                ))}
              </ul>
            </nav>
            <div>
              <h2>Also</h2>
              <ul>
                <li><a href="/for-travel-agencies">{MAIN.agencies}</a></li>
                <li><a href="/experience">{MAIN.hero.experience}</a></li>
                <li><a href="/trip/sign-in">My trip</a></li>
                <li><a href="/privacy">Privacy</a></li>
                <li><a href="/terms">Terms</a></li>
              </ul>
            </div>
          </div>
          <div className="hp-foot-legal">
            <p>{MAIN.people.line}</p>
            <p><Copy text={MAIN.reviewed} /></p>
            {COMPANY ? <p>{COMPANY.registeredName}, {COMPANY.registrationNumber}. {COMPANY.address}</p> : <p><Copy text="[[Registered company name, number and address]]" /></p>}
            <p>The islands and objects on this page are illustrations, not photographs of our partners, hotels or clinic.</p>
            <details>
              <summary>Sources, checked {SOURCES.checked}</summary>
              <ol id="sources">
                {SOURCES.items.map((s) => (
                  <li key={s.href}><a href={s.href}>{s.label}</a></li>
                ))}
              </ol>
            </details>
          </div>
        </div>
      </footer>
    </div>
  );
}
