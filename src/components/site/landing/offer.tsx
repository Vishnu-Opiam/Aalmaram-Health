import { claim } from "@/content/claims";
import { HOME } from "@/content/site/home";
import { LANDING } from "@/content/site/landing";
import { STEPS } from "@/content/site/shared";
import { Pic, ratio } from "./img";
import { Depth, Scene, Sprite } from "./scene";
import { BookButton, Chapter, ClaimText, Lines, MoreLink, RealFace, TrustStrip } from "./parts";

/**
 * The offer, told through Kerala (Brief §6 Home). Each scene answers one question a
 * buyer has, and its camera move is the answer: the pull-back finds the traveller,
 * the boat carries you from step to step, the morning walks you through a health day,
 * the banyan's roots are the parts of the week we hold. landing.css moves them.
 */

/** What is this? The calm traveller on a tea-estate veranda; the camera pulls back from the hills to find her. */
export function Hero({ providersChecked }: { providersChecked: boolean }) {
  const c = LANDING.hero;
  return (
    <Chapter id="hero" className="o1" labelledBy="hero-title">
      <Scene className="o1-scene" focusX={0.62}>
        <Depth id="30-L0" d={0.04} priority />
        <Depth id="01-L2" d={0.12} className="o1-mist lite-drop" />
        <Depth id="30-L1" d={0.5} priority />
      </Scene>
      <div className="layer o1-dawn" aria-hidden="true" />
      <div className="layer o1-scrim" aria-hidden="true" />
      <div className="o1-flight lite-drop" aria-hidden="true">
        <Sprite id="04-fly" beat="0.9s" />
      </div>

      <div className="o1-text l-copy">
        <p className="l-eyebrow">{c.eyebrow}</p>
        <Lines as="h1" id="hero-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.lead}</p>
        <ul className="o1-facts">
          {c.facts.map((fact, i) => (
            <li key={fact} style={{ "--k": i } as React.CSSProperties}>
              {fact}
            </li>
          ))}
        </ul>
        <div className="o1-act">
          <BookButton />
          <RealFace />
        </div>
        <TrustStrip providersChecked={providersChecked} className="o1-trust" />
      </div>
    </Chapter>
  );
}

/**
 * How does it work? We ride in the boat past three landings on the far bank, one step each:
 * the jetty with two chairs (talk), the veranda table with the plan (plan, decide), the name board
 * and the waiting car (travel). The wake draws the week behind us: three days health, four Kerala.
 */
export function HowItWorks() {
  const c = LANDING.howItWorks;
  return (
    <Chapter id="how-it-works" className="o2" enter="current" labelledBy="how-title">
      <Scene className="o2-scene" focusX={0.5}>
        <Depth id="31-L0" d={0.06} water={{ h: 0.6, amp: 0.5 }} />
      </Scene>
      {/* Our own boat: it travels with the camera, so it sits outside the scene's lens. */}
      <div className="o2-prow" style={{ aspectRatio: ratio("31-L2") }} aria-hidden="true">
        <Pic id="31-L2" sizes="(max-width: 767px) 70vw, 40vw" className="fill" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="o2-prow-soft l-img fill" src="/landing/31-L2-soft.webp" alt="" decoding="async" loading="lazy" />
      </div>
      <div className="layer o2-scrim" aria-hidden="true" />
      <div className="o2-text l-copy" data-reveal>
        <p className="l-eyebrow">{c.eyebrow}</p>
        <Lines id="how-title" lines={c.title} className="l-display-l" />
      </div>
      <ol className="o2-steps l-on-dark">
        {STEPS.map((step, i) => (
          <li key={step.verb} className="o2-step" style={{ "--k": i } as React.CSSProperties}>
            <p className="l-num">
              {String(i + 1).padStart(2, "0")} <span>{step.verb}</span>
            </p>
            <h3 className="l-head-m">{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      {/* The 3 + 4 week, drawn as the wake (M-K5-2): the words carry the meaning, colour only repeats it. */}
      <figure className="o2-wake">
        <div className="o2-wake-track" role="img" aria-label="7 days: 3 days for health, 4 days for Kerala">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <span key={i} className={i < 3 ? "o2-cell o2-cell-health" : "o2-cell"} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
        <figcaption>
          <span>3 days · Health</span>
          <span>4 days · Kerala</span>
        </figcaption>
      </figure>
    </Chapter>
  );
}

/**
 * The health days, one continuous move: dinner on the roof the evening before, night into
 * dawn, the nurse at the gate, the driver at the door, MediVision's door, the pool by
 * lunch, and the doctor's desk on day three. Each shot is a painting the camera drifts
 * through while the next one dissolves in; the caption says what happens when.
 */
const SHOTS = [
  { img: "32-roof", cap: 0 },
  { img: "32-gate", cap: 1 },
  { img: "32-porch", cap: 2 },
  { img: "32-mv", cap: 2 },
  { img: "32-pool", cap: 3 },
  { img: "32-desk", cap: 4 },
] as const;

export function HealthDays() {
  const c = LANDING.healthDays;
  return (
    <Chapter id="health-days" className="o3" enter="fade" labelledBy="health-title">
      <div className="layer" aria-hidden="true">
        {SHOTS.map((s, i) => (
          <div key={s.img} className={`o3-shot o3-${s.img.slice(3)}`} style={{ "--k": i } as React.CSSProperties}>
            <Pic id={s.img} sizes="100vw" className="cover" />
          </div>
        ))}
        <div className="layer o3-night" />
      </div>
      <div className="layer o3-scrim" aria-hidden="true" />
      <div className="o3-text l-copy l-on-dark">
        <p className="l-eyebrow">{c.eyebrow}</p>
        <Lines id="health-title" lines={c.title} className="l-display-l" />
      </div>
      <ol className="o3-caps l-on-dark">
        {c.shots.map((shot, i) => (
          <li key={shot.at} className="o3-cap" style={{ "--k": i } as React.CSSProperties}>
            <p className="o3-at">{shot.at}</p>
            <p className="l-lead">{shot.text}</p>
            {i === c.shots.length - 1 && <ClaimText id={c.claim} className="l-body" />}
          </li>
        ))}
      </ol>
    </Chapter>
  );
}

/**
 * Who does what? The banyan is the company: the camera rises from the hanging roots, each one
 * a part of the week we arrange, to the trunk, where MediVision's doctors decide.
 */
export function Banyan() {
  const c = LANDING.banyan;
  return (
    <Chapter id="aalmaram" className="k5" enter="under" labelledBy="banyan-title">
      <Scene className="k5-scene" focusX={0.78} focusY={0.2}>
        <Depth id="12-L0" d={0.05} />
        <Depth id="12-L1" d={0.32} />
        <Depth id="12-L3" d={0.7} />
        <Depth d={0.32}>
          <div className="k5-glide lite-drop">
            <Sprite id="04-fly" beat="0.75s" />
          </div>
          <div className="k5-land">
            <Sprite id="04-land" />
          </div>
        </Depth>
      </Scene>
      <div className="layer k5-scrim" aria-hidden="true" />
      <div className="layer k5-shade" aria-hidden="true" />
      <div className="k5-text l-copy l-on-dark">
        <p className="l-eyebrow">{c.eyebrow}</p>
        <h2 id="banyan-title" className="l-display-l">
          {claim("whoDoesWhat")}
        </h2>
        <p className="l-lead">{c.lead}</p>
      </div>
      <div className="k5-roles l-on-dark">
        <div className="k5-we">
          <h3 className="l-label">Aal Care</h3>
          <ul>
            {c.roots.map((root, i) => (
              <li key={root} style={{ "--k": i } as React.CSSProperties}>
                {root}
              </li>
            ))}
          </ul>
        </div>
        <div className="k5-trunk">
          <h3 className="l-label">{c.trunk}</h3>
          <ul>
            {HOME.whoDoesWhat.medivision.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="l-small">
            {claim("nablStandard")}{" "}
            <a href="/is-it-safe#nabl" className="l-link">
              What NABL means
            </a>
          </p>
          <ClaimText id="noMedicalAdvice" className="l-small" />
        </div>
      </div>
    </Chapter>
  );
}

/**
 * For travel agencies: the Kerala sunset dissolves into a wet British high street at dusk,
 * and the camera pushes toward a travel agent's lit window with this same week in it.
 */
export function AgencyWindow() {
  const c = LANDING.agencies;
  return (
    <Chapter id="agencies" className="o7" enter="fade" labelledBy="agencies-title">
      <div className="layer" aria-hidden="true">
        <div className="o7-shot o7-street">
          <Pic id="33" sizes="100vw" className="cover" />
        </div>
        {/* The Kerala sunset sits on top and fades, leaving the street. */}
        <div className="o7-shot o7-sunset">
          <Pic id="17-L0" sizes="100vw" className="cover" />
        </div>
      </div>
      <div className="layer o7-dusk" aria-hidden="true" />
      <div className="o7-text l-copy l-on-dark">
        <p className="l-eyebrow">For travel agencies</p>
        <Lines id="agencies-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.line}</p>
        <ClaimText id="neverMarketToClients" className="l-body" />
        <MoreLink href="/for-travel-agencies">{c.link}</MoreLink>
      </div>
    </Chapter>
  );
}

