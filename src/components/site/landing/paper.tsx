import { claim } from "@/content/claims";
import { AT_A_GLANCE } from "@/content/site/health-check";
import { LANDING } from "@/content/site/landing";
import { FAQ, RIGHT_FOR_YOU } from "@/content/site/shared";
import { BookButton, ClaimText, Lines, MoreLink, RealFace, TrustStrip } from "./parts";

/**
 * The paper interludes: where the practical information lives, on lime-wash
 * paper with a fringe of banyan leaves where a scene meets it. Typographic and
 * calm; only fade-ups and the bar.
 */

type Testimonial = { id: string; quote: string; attribution: string };

/** What's tested and what it costs, after the health days have been shown. */
export function ThreeDays({ prices, providersChecked }: { prices: { ours: string; uk: string } | null; providersChecked: boolean }) {
  const c = LANDING.threeDays;
  return (
    <section id="three-days" data-chapter data-tone="day" aria-labelledby="three-days-title" className="paper paper-rise paper-fall k5b">
      <div className="paper-inner">
        <div data-reveal>
          <Lines id="three-days-title" lines={c.title} className="l-display-l" />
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
    <section id="take-home" data-chapter data-tone="day" aria-labelledby="take-home-title" className="paper paper-2 paper-rise paper-fall k5c">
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

/** K10 · Questions people ask, as native disclosure (M-FAQ). */
export function Questions() {
  return (
    <section id="faq" data-chapter data-tone="day" aria-labelledby="faq-title" className="paper paper-rise paper-fall k10">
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
