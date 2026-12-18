import { LANDING } from "@/content/site/landing";
import { Pic, ratio } from "./img";
import { Depth, Scene, Sprite } from "./scene";
import { BookButton, Chapter, Lines, MoreLink, RealFace } from "./parts";

/**
 * Late afternoon to night (02 K6, K8, K11). Multi-step chapters are authored
 * as a list of steps; landing.css stacks them in the pinned stage and steps
 * through them with the scroll, or leaves them as a list where it can't.
 */

/** The other four days: each story a postcard, seen through the banyan's roots (M-K6-1). */
export function TheWeek() {
  const c = LANDING.week;
  return (
    <Chapter id="week" className="k6" enter="under" labelledBy="week-title">
      <div className="k6-roots k6-roots-l" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 1023px) 1px, 40vw" className="fill" />
      </div>
      <div className="k6-roots k6-roots-r" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 1023px) 1px, 40vw" className="fill" />
      </div>
      <div className="k6-head" data-reveal>
        <Lines id="week-title" lines={c.title} className="l-display-xl" />
        <p className="l-lead">{c.lead}</p>
      </div>
      <ol className="k6-stories" style={{ "--n": c.stories.length } as React.CSSProperties}>
        {c.stories.map((story, i) => (
          <li key={story.name} className="k6-story" style={{ "--k": i } as React.CSSProperties}>
            <div className="k6-window">
              <Pic id={story.image} sizes="(min-width: 1024px) 34vw, 100vw" className="cover" />
            </div>
            <div className="k6-copy">
              <p className="l-num k6-index">
                {String(i + 1).padStart(2, "0")} <span>/ {String(c.stories.length).padStart(2, "0")}</span>
              </p>
              <h3 className="l-head-m">{story.name}</h3>
              <ul className="k6-lines">
                {story.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {"note" in story && <p className="l-small">{story.note}</p>}
            </div>
          </li>
        ))}
      </ol>
      <MoreLink href="/your-week" className="k6-more">
        {c.link}
      </MoreLink>
    </Chapter>
  );
}

/**
 * K8 · After dark, 19:30. One lamp-lit courtyard theatre with three performers standing at
 * different depths. The camera starts wide, then travels right to left past each of them,
 * pulling focus onto one at a time while its card says what it is, where and how long.
 */
const STOPS = [
  { form: 0, img: "25-kk", cls: "k8-kk", d: 0.3, side: "l" },
  { form: 2, img: "25-mo", cls: "k8-mo", d: 0.14, side: "l" },
  { form: 1, img: "25-ka", cls: "k8-ka", d: 0.22, side: "r" },
] as const;

export function ArtForms() {
  const c = LANDING.artForms;
  return (
    <Chapter id="art-forms" className="k8" tone="night" enter="dark" labelledBy="art-forms-title">
      <Scene className="k8-scene">
        <Depth id="25-L0" d={0.05} />
        {STOPS.map((s) => (
          <Depth key={s.cls} d={s.d}>
            <div className={`k8-fig ${s.cls}`} style={{ aspectRatio: ratio(s.img) }}>
              <Pic id={s.img} sizes="(max-width: 767px) 60vw, 34vw" className="fill" />
            </div>
          </Depth>
        ))}
      </Scene>
      <div className="layer k8-glow" aria-hidden="true" />
      <div className="layer k8-shade" aria-hidden="true" />
      <div className="k8-title l-copy l-on-dark" data-reveal>
        <Lines id="art-forms-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.lead}</p>
      </div>
      <ol className="k8-cards l-on-dark">
        {STOPS.map((s, i) => {
          const f = c.forms[s.form];
          return (
            <li key={f.name} className={`k8-card k8-card-${s.side}`} style={{ "--k": i } as React.CSSProperties}>
              <p className="l-num k8-index">
                {String(i + 1).padStart(2, "0")} <span>/ {String(STOPS.length).padStart(2, "0")}</span>
              </p>
              <h3 className="l-head-m">{f.name}</h3>
              <p className="l-body">{f.text}</p>
              <dl className="k8-facts">
                <div>
                  <dt>Where</dt>
                  <dd>{f.where}</dd>
                </div>
                <div>
                  <dt>Allow</dt>
                  <dd>{f.allow}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ol>
    </Chapter>
  );
}

/** K11 · Lamplight under the banyan, 21:00: the invitation, not a pitch. The guide comes to rest (M-GUIDE-7). */
export function Lamplight() {
  const c = LANDING.lamplight;
  return (
    <Chapter id="lamplight" className="k11" tone="night" enter="under" labelledBy="lamplight-title">
      <Scene className="k11-scene" focusX={0.85}>
        <Depth id="22-L0" d={0.05} />
        {/* The lamp stands on the platform, so it keeps the platform's depth; it is its own layer only to flicker. */}
        <Depth id="22-L2" d={0.05} className="k11-lamp" />
        <Depth id="22-L1" d={0.3} />
        {/* The guide comes down onto the platform beside the lamp: same depth as the platform. */}
        <Depth d={0.05}>
          <div className="k11-bird" data-guide>
            <Sprite id="04-land" />
          </div>
        </Depth>
      </Scene>
      <div className="layer k11-glow" aria-hidden="true" />
      <div className="layer k11-scrim" aria-hidden="true" />
      <div className="k11-text l-copy l-on-dark" data-reveal>
        <Lines id="lamplight-title" lines={c.title} className="l-display-xl" />
        <p className="l-lead">{c.lead}</p>
        <div className="o1-act">
          <BookButton night />
          <RealFace />
        </div>
      </div>
    </Chapter>
  );
}
