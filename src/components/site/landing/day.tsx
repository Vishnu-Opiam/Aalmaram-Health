import { LANDING } from "@/content/site/landing";
import { Pic } from "./img";
import { Depth, Scene, Sprite } from "./scene";
import { BookButton, Chapter, ClaimText, Lines, RealFace, TrustStrip } from "./parts";

/**
 * The day chapters, hills to banyan (02 K1 to K5a, 03 M-K1 to M-K5a).
 * Layers bottom to top: plate, midground, light, foreground, text. Class names
 * carry the motion; landing.css says how each one moves.
 */

/** K1 · Mist on the hills, 06:10. The plate is the LCP: no fade, fetched first. */
export function Hills({ providersChecked }: { providersChecked: boolean }) {
  const c = LANDING.hills;
  return (
    <Chapter id="hills" className="k1" time={c.time} labelledBy="hills-title">
      {/* Sky and ridges, the mist between, the tea hills, then the bush at the lens. */}
      <Scene className="k1-scene" focusX={0.6}>
        <Depth id="01-L0" d={0.04} priority />
        <Depth id="01-L2" d={0.16} className="k1-mist lite-drop" />
        <Depth id="01-L3" d={0.42} />
      </Scene>
      <div className="layer k1-dawn" aria-hidden="true" />
      <div className="layer k1-scrim" aria-hidden="true" />
      <div className="px k1-tea" style={{ "--d": 0.9 } as React.CSSProperties} aria-hidden="true">
        <Pic id="03" sizes="(max-width: 767px) 90vw, 56vw" className="fill" />
      </div>
      {/* The guide sweeps in close and glides away into the mist, once, on arrival; in front of the near tea, since it starts closest to us. */}
      <div className="k1-flight lite-drop" aria-hidden="true">
        <Sprite id="04-fly" beat="0.9s" />
      </div>

      <div className="k1-text l-copy">
        <p className="l-eyebrow">{c.eyebrow}</p>
        <Lines as="h1" id="hills-title" lines={c.title} className="l-display-xl" />
        <p className="l-lead">{c.lead}</p>
        <div className="k1-act">
          <BookButton />
          <RealFace />
        </div>
      </div>
      <TrustStrip providersChecked={providersChecked} className="k1-trust" />
    </Chapter>
  );
}

/** K2 · Forest and falling water, 08:00. Arrives down through the mist (M-T12). */
export function Falls() {
  const c = LANDING.falls;
  return (
    <Chapter id="falls" className="k2" time={c.time} enter="mist" labelledBy="falls-title">
      <Scene className="k2-scene" focusX={0.6}>
        <Depth id="06-L0" d={0.06} />
        <Depth id="06-L2" d={0.5} />
      </Scene>
      <div className="layer k2-scrim" aria-hidden="true" />
      <div className="k2-vines">
        <Pic id="07" sizes="(max-width: 767px) 70vw, 36vw" className="fill" />
      </div>
      <div className="k2-text l-copy l-on-dark" data-reveal>
        <Lines id="falls-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.lead}</p>
        <ClaimText id={c.claim} className="l-body" />
      </div>
      <div className="layer mist-out" aria-hidden="true">
        <Pic id="02" sizes="160vw" className="fill" />
      </div>
    </Chapter>
  );
}

/** K3 · The backwaters, 10:30. Arrives along the current, right to left (M-T23). */
export function Backwaters() {
  const c = LANDING.backwaters;
  return (
    <Chapter id="backwaters" className="k3" time={c.time} enter="current" labelledBy="backwaters-title">
      {/* Open water and the far bank; the boat sits on that water; the near palms; the stake. */}
      <Scene className="k3-scene" focusX={0.72}>
        <Depth id="08-L0" d={0.05} />
        <Depth id="08-L2" d={0.3} />
        {/* The boat sits on the open water: its reflection is drawn from it, so they always agree. */}
        <Depth d={0.14} className="k3-water">
          <div className="k3-boat lite-drop">
            <Pic id="08-boat" sizes="(max-width: 767px) 40vw, 16vw" className="fill" />
            <Pic id="08-boat" sizes="(max-width: 767px) 40vw, 16vw" className="fill k3-boat-mirror" />
          </div>
        </Depth>
        {/* The stake, the kingfisher on it, and its flight start from the same perch. */}
        <Depth d={0.6} className="k3-post">
          <div className="k3-stake">
            <Pic id="08-post" sizes="(max-width: 767px) 30vw, 12vw" className="fill" />
          </div>
          <div className="k3-perch">
            <Pic id="09-sit" sizes="(max-width: 767px) 20vw, 8vw" className="fill" />
          </div>
          <div className="k3-flight lite-drop">
            <Sprite id="09-fly" beat="0.28s" />
          </div>
        </Depth>
      </Scene>
      <div className="layer k3-scrim" aria-hidden="true" />
      <div className="k3-text l-copy" data-reveal>
        <Lines id="backwaters-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.lead}</p>
        <ClaimText id={c.claim} className="l-body" />
      </div>
    </Chapter>
  );
}

/** K4 · The old port, 13:00. Ships of the eras cross the horizon, one per step (M-K4-1). */
export function OldPort() {
  const c = LANDING.port;
  const ships = ["11a", "11b", "11c", "11d", "11e"] as const;
  return (
    <Chapter id="port" className="k4" time={c.time} enter="fade" labelledBy="port-title">
      <Scene className="k4-scene" focusX={0.12}>
        <Depth id="10-L0" d={0.04} />
        {/* Ships sail the horizon, so they sit just in front of the far sea. */}
        <Depth d={0.06} className="k4-sea lite-drop">
          {ships.map((id, i) => (
            <div key={id} className="k4-ship" style={{ "--k": i } as React.CSSProperties}>
              <Pic id={id} sizes="(max-width: 767px) 34vw, 17vw" className="fill" />
            </div>
          ))}
        </Depth>
        <Depth id="10-L2" d={0.24} />
        <Depth id="10-L3" d={0.5} />
      </Scene>
      <div className="layer k4-haze" aria-hidden="true" />
      <div className="layer k4-warm" aria-hidden="true" />
      <div className="k4-text l-copy" data-reveal>
        <Lines id="port-title" lines={c.title} className="l-display-l" />
        <ClaimText id={c.claim} className="l-lead" />
      </div>
      <ol className="k4-captions">
        {c.ships.map((name, i) => (
          <li key={name} className="k4-caption" style={{ "--k": i } as React.CSSProperties}>
            <span className="l-num">{String(i + 1).padStart(2, "0")}</span> {name}
          </li>
        ))}
      </ol>
      <p className="k4-close l-lead">{c.close}</p>
    </Chapter>
  );
}

/** K5a · Under the Aalmaram, 15:00. The one centred composition; the hornbill comes to rest (M-GUIDE-4). */
export function Aalmaram() {
  const c = LANDING.aalmaram;
  return (
    <Chapter id="aalmaram" className="k5" time={c.time} enter="fade" labelledBy="aalmaram-title">
      <Scene className="k5-scene" focusX={0.78} focusY={0.2}>
        <Depth id="12-L0" d={0.05} />
        <Depth id="12-L1" d={0.32} />
        <Depth id="12-L3" d={0.7} />
        {/* The guide flies in and comes to rest on the right-hand limb: same depth as the roots, drawn over the leaves. */}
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
      <div className="k5-text l-copy l-on-dark" data-reveal>
        <p className="l-eyebrow">{c.eyebrow}</p>
        <Lines id="aalmaram-title" lines={c.title} className="l-display-l" />
        <p className="l-lead">{c.lead}</p>
      </div>
    </Chapter>
  );
}

/** K7 · The coast at sunset, 18:00. The river reaches the sea; the hornbill crosses the sun (M-GUIDE-6). */
export function Coast() {
  const c = LANDING.coast;
  return (
    <Chapter id="coast" className="k7" time={c.time} enter="fade" labelledBy="coast-title">
      <Scene className="k7-scene" focusX={0.7}>
        <Depth id="17-L0" d={0.03} />
        {/* Far out over the sea, so it crosses in front of the sun but behind the cliffs. */}
        <div className="k7-flight lite-drop">
          <Sprite id="04-fly" beat="1.1s" />
        </div>
        <Depth id="17-L2" d={0.38} />
      </Scene>
      <div className="layer k7-dusk" aria-hidden="true" />
      <div className="k7-text l-copy l-on-dark" data-reveal>
        <Lines id="coast-title" lines={c.title} className="l-head-m k7-title" />
      </div>
    </Chapter>
  );
}
