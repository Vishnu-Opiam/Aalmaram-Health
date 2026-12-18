import { LANDING } from "@/content/site/landing";
import { Pic } from "./img";
import { Depth, Scene } from "./scene";
import { BookButton, Chapter, Lines, MoreLink, RealFace } from "./parts";

/**
 * Late afternoon to night (02 K6, K8, K11). Multi-step chapters are authored
 * as a list of steps; landing.css stacks them in the pinned stage and steps
 * through them with the scroll, or leaves them as a list where it can't.
 */

/** K6 · The rest of the week, 16:30: each story seen through the banyan's roots (M-K6-1). */
export function TheWeek() {
  const c = LANDING.week;
  return (
    <Chapter id="week" className="k6" time={c.time} enter="under" labelledBy="week-title">
      <div className="k6-roots k6-roots-l" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 1023px) 1px, 40vw" className="fill" />
      </div>
      <div className="k6-roots k6-roots-r" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 1023px) 1px, 40vw" className="fill" />
      </div>
      <div className="k6-head" data-reveal>
        <Lines id="week-title" lines={c.title} className="l-display-xl" />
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

/** K8 · After dark, 19:30: the lamp, then Kathakali, Kalaripayattu and Mohiniyattam, a mural curtain between. */
/** The lamp-lit stage behind each art form: the room far, the lamp near. Mirrored so the lamp stands on the right. */
function Stage() {
  return (
    <Scene className="k8-scene" focusX={1}>
      <Depth id="18-L0" d={0.05} />
      <Depth id="18-L1" d={0.28} className="k8-lampl" />
    </Scene>
  );
}

export function ArtForms() {
  const c = LANDING.artForms;
  const [kathakali, kalari, mohini] = c.forms;
  return (
    <Chapter id="art-forms" className="k8" tone="night" time={c.time} enter="dark" labelledBy="art-forms-title">
      <div className="k8-beat k8-lamp">
        <Stage />
        <div className="layer k8-glow" aria-hidden="true" />
        <div className="k8-copy l-copy l-on-dark" data-reveal>
          <Lines id="art-forms-title" lines={c.title} className="l-display-l" />
        </div>
      </div>

      <div className="k8-beat k8-kathakali">
        <Stage />
        <div className="layer k8-glow" aria-hidden="true" />
        <div className="k8-performer k8-p-kathakali">
          <Pic id="19" sizes="(max-width: 767px) 90vw, 42vw" className="fill" />
        </div>
        <div className="k8-copy l-copy l-on-dark">
          <h3 className="l-head-m">{kathakali.name}</h3>
          <p className="l-body">{kathakali.text}</p>
        </div>
      </div>

      <div className="k8-beat k8-kalari">
        <div className="layer k8-plate">
          <Pic id="20p" className="cover" />
        </div>
        <div className="k8-performer k8-p-crouch">
          <Pic id="20a" sizes="(max-width: 767px) 90vw, 46vw" className="fill" />
        </div>
        <div className="k8-performer k8-p-leap lite-drop" aria-hidden="true">
          <Pic id="20b" sizes="(max-width: 767px) 80vw, 40vw" className="fill" />
        </div>
        <div className="k8-copy l-copy l-on-dark">
          <h3 className="l-head-m">{kalari.name}</h3>
          <p className="l-body">{kalari.text}</p>
        </div>
      </div>

      <div className="k8-beat k8-mohini">
        <Stage />
        <div className="layer k8-glow" aria-hidden="true" />
        <div className="k8-performer k8-p-mohini">
          <div className="k8-sway">
            <Pic id="21" sizes="(max-width: 767px) 70vw, 30vw" className="fill" />
          </div>
        </div>
        <div className="k8-copy l-copy l-on-dark">
          <h3 className="l-head-m">{mohini.name}</h3>
          <p className="l-body">{mohini.text}</p>
        </div>
      </div>

      <div className="k8-curtain k8-curtain-1 lite-drop" aria-hidden="true">
        <Pic id="23" sizes="(max-width: 767px) 100vw, 180vw" className="fill" />
      </div>
      <div className="k8-curtain k8-curtain-2 lite-drop" aria-hidden="true">
        <Pic id="23" sizes="(max-width: 767px) 100vw, 180vw" className="fill" />
      </div>
      <div className="layer night-in" aria-hidden="true" />
    </Chapter>
  );
}

/** K11 · Lamplight under the banyan, 21:00: the invitation, not a pitch. The guide comes to rest (M-GUIDE-7). */
export function Lamplight() {
  const c = LANDING.lamplight;
  return (
    <Chapter id="lamplight" className="k11" tone="night" time={c.time} enter="under" labelledBy="lamplight-title">
      <Scene className="k11-scene" focusX={0.85}>
        <Depth id="22-L0" d={0.05} />
        {/* The lamp stands on the platform, so it keeps the platform's depth; it is its own layer only to flicker. */}
        <Depth id="22-L2" d={0.05} className="k11-lamp" />
        <Depth id="22-L1" d={0.3}>
          <div className="k11-bird" data-guide>
            <Pic id="04c-night" sizes="(max-width: 767px) 20vw, 9vw" className="fill" />
          </div>
        </Depth>
      </Scene>
      <div className="layer k11-glow" aria-hidden="true" />
      <div className="layer k11-scrim" aria-hidden="true" />
      <div className="k11-text l-copy l-on-dark" data-reveal>
        <Lines id="lamplight-title" lines={c.title} className="l-display-xl" />
        <p className="l-lead">{c.lead}</p>
        <div className="k1-act">
          <BookButton night />
          <RealFace />
        </div>
      </div>
    </Chapter>
  );
}
