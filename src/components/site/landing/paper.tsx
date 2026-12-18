import { claim } from "@/content/claims";
import { AT_A_GLANCE } from "@/content/site/health-check";
import { HOME } from "@/content/site/home";
import { LANDING } from "@/content/site/landing";
import { FAQ, RIGHT_FOR_YOU } from "@/content/site/shared";
import { BookButton, ClaimText, Lines, MoreLink, RealFace, TrustStrip } from "./parts";

/**
 * The paper interludes (02 K5b, K5c, K9, K10): where the practical information
 * lives, on lime-wash paper with a fringe of banyan leaves where a scene meets
 * it. Typographic and calm; only fade-ups, the growing root line and the bar.
 */

type Testimonial = { id: string; quote: string; attribution: string };

/** K5b · Seven days in Kerala, three of them for your health. */
export function ThreeDays({ prices, providersChecked }: { prices: { ours: string; uk: string } | null; providersChecked: boolean }) {
  const c = LANDING.threeDays;
  return (
    <section id="three-days" data-chapter data-tone="day" aria-labelledby="three-days-title" className="paper paper-rise k5b">
      <div className="paper-inner">
        <div data-reveal>
          <Lines id="three-days-title" lines={c.title} className="l-display-l" />
        </div>

        {/* The route: one aerial root drawn down the margin, a stop for each health day (M-K5-1). */}
        <div className="k5b-route">
          <span className="k5b-rootline" aria-hidden="true" />
          <ol className="k5b-stops">
            {c.stops.map((stop, i) => (
              <li key={stop.label} className="k5b-stop" data-reveal>
                <p className="k5b-stop-label">
                  <span className="l-num">{String(i + 1).padStart(2, "0")}</span> {stop.label}
                </p>
                <dl className="k5b-moments">
                  {stop.moments.map((m) => (
                    <div key={m.at}>
                      <dt>{m.at}</dt>
                      <dd>{m.text}</dd>
                    </div>
                  ))}
                </dl>
                {"claim" in stop && <ClaimText id={stop.claim} className="k5b-claim" />}
              </li>
            ))}
          </ol>
        </div>

        <div className="k5b-roles" data-reveal>
          <h3 className="l-head-m">{claim("whoDoesWhat")}</h3>
          <div className="k5b-cols">
            {[
              { title: "Aal Care", items: HOME.whoDoesWhat.we },
              { title: "MediVision's doctors", items: HOME.whoDoesWhat.medivision },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="l-label">{col.title}</h4>
                <ul className="l-list">
                  {col.items.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="l-small">
            {claim("nablStandard")}{" "}
            <a href="/is-it-safe#nabl" className="l-link">
              What NABL means
            </a>
          </p>
          <ClaimText id="noMedicalAdvice" className="l-small" />
        </div>

        <div className="k5b-tested" data-reveal>
          <h3 className="l-head-m">{c.testedTitle}</h3>
          <ul className="k5b-tiers">
            {AT_A_GLANCE.map((item) => (
              <li key={item.title}>
                <h4 className="l-label">{item.title}</h4>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
          <MoreLink href="/health-check">See every test</MoreLink>
        </div>

        {/* The two numbers, only once our price is confirmed (site-package.ts). */}
        {prices && (
          <figure className="k5b-numbers" data-reveal>
            <div>
              <p className="l-small">The same tests, bought one by one in the UK</p>
              <p className="l-figure">{prices.uk}</p>
            </div>
            <div>
              <p className="l-small">The Aal Care Preventive Health Check</p>
              <p className="l-figure">{prices.ours}</p>
            </div>
            <figcaption className="l-small">{claim("priceLabel")} UK figure: published UK self-pay prices for the same tests, without consultation fees.</figcaption>
          </figure>
        )}

        {/* The 3 + 4 week (M-K5-2): the words carry the meaning; colour only repeats it. */}
        <figure className="k5b-bar" data-reveal>
          <div className="k5b-bar-track" role="img" aria-label="7 days: 3 days for health, 4 days for Kerala">
            <div className="k5b-bar-group k5b-bar-health">
              {[0, 1, 2].map((i) => (
                <span key={i} className="k5b-cell" style={{ "--i": i } as React.CSSProperties} />
              ))}
              <span className="k5b-bar-word">3 days · Health</span>
            </div>
            <div className="k5b-bar-group k5b-bar-kerala">
              {[3, 4, 5, 6].map((i) => (
                <span key={i} className="k5b-cell" style={{ "--i": i } as React.CSSProperties} />
              ))}
              <span className="k5b-bar-word">4 days · Kerala</span>
            </div>
          </div>
          <figcaption className="l-small">{c.barCaption}</figcaption>
        </figure>

        <div className="k5b-act" data-reveal>
          <div>
            <BookButton />
            <RealFace />
          </div>
          <TrustStrip providersChecked={providersChecked} />
        </div>
      </div>
    </section>
  );
}

/** K5c · Home, reports in hand. The honest answers, and whether this suits you. */
export function TakeHome({ testimonials }: { testimonials: Testimonial[] }) {
  const c = LANDING.takeHome;
  return (
    <section id="take-home" data-chapter data-tone="day" aria-labelledby="take-home-title" className="paper paper-2 paper-fall k5c">
      <div className="paper-inner">
        <div className="k5c-head" data-reveal>
          <Lines id="take-home-title" lines={c.title} className="l-display-l" />
          <p className="l-lead">{c.lead}</p>
          <ClaimText id="gpReadyFormat" className="l-body" />
        </div>

        <div className="k5c-honest" data-reveal>
          <h3 className="l-head-m">{c.honestTitle}</h3>
          <dl className="k5c-qa">
            <div>
              <dt>{c.attention.q}</dt>
              <dd>
                {claim("seriousFindings")} {c.attention.after}
              </dd>
            </div>
            {claim("resultsGpCanUse") && (
              <div>
                <dt>{c.followUp.q}</dt>
                <dd>{claim("resultsGpCanUse")}</dd>
              </div>
            )}
            <div>
              <dt>{c.flight.q}</dt>
              <dd>{c.flight.a}</dd>
            </div>
          </dl>
          <ClaimText id="healthyResultsLimit" className="l-small" />
        </div>

        {/* Travellers' own words (AC8.5): approved, consented quotes only; the block is absent without one. */}
        {testimonials.length > 0 && (
          <ul className="k5c-quotes" data-reveal>
            {testimonials.map((t) => (
              <li key={t.id}>
                <figure>
                  <blockquote className="l-lead">{t.quote}</blockquote>
                  <figcaption className="l-small">{t.attribution}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}

        <div className="k5c-fit" data-reveal>
          <h3 className="l-head-m">{c.fitTitle}</h3>
          <div className="k5b-cols">
            <div>
              <h4 className="l-label">It suits you if</h4>
              <ul className="l-list">
                {RIGHT_FOR_YOU.suits.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="l-label">It is not for</h4>
              <ul className="l-list">
                {RIGHT_FOR_YOU.notFor.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="k5c-act" data-reveal>
          <BookButton />
          <RealFace />
        </div>
      </div>
    </section>
  );
}

/** K9 · For travel agencies: one band, one link, never in the traveller's way. */
export function AgenciesBand() {
  const c = LANDING.agencies;
  return (
    <section id="agencies" data-chapter data-tone="day" aria-labelledby="agencies-title" className="paper paper-2 paper-rise k9">
      <div className="paper-inner k9-inner" data-reveal>
        <h2 id="agencies-title" className="l-head-m">
          {c.title}
        </h2>
        <div>
          <p className="l-body">{c.line}</p>
          <ClaimText id="neverMarketToClients" className="l-body" />
          <MoreLink href="/for-travel-agencies">{c.link}</MoreLink>
        </div>
      </div>
    </section>
  );
}

/** K10 · Questions people ask, as native disclosure (M-FAQ). */
export function Questions() {
  return (
    <section id="faq" data-chapter data-tone="day" aria-labelledby="faq-title" className="paper paper-fall k10">
      <div className="paper-inner k10-inner">
        <h2 id="faq-title" className="l-display-l" data-reveal>
          {LANDING.faq.title}
        </h2>
        <div>
          <div className="l-faq">
            {FAQ.filter((item) => item.a).map((item) => (
              <details key={item.q}>
                <summary>
                  <span>{item.q}</span>
                  <span className="l-chevron" aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
          <MoreLink href="/is-it-safe">{LANDING.faq.link}</MoreLink>
        </div>
      </div>
    </section>
  );
}
