import { LANDING } from "@/content/site/landing";
import { Pic } from "./img";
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
      <div className="layer k1-plate">
        <Pic id="01" portrait="01m" priority className="cover" />
      </div>
      <div className="k1-mist lite-drop" aria-hidden="true">
        <div className="k1-mist-drift">
          <Pic id="02" sizes="140vw" className="fill" />
        </div>
      </div>
      <div className="layer k1-dawn" aria-hidden="true" />
      <div className="layer k1-scrim" aria-hidden="true" />
      <div className="k1-tea">
        <Pic id="03" sizes="(max-width: 767px) 90vw, 56vw" className="fill" />
      </div>
      <div className="guide guide-1 lite-drop" aria-hidden="true">
        <Pic id="04a" sizes="(max-width: 767px) 40vw, 22vw" className="fill" />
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
      <div className="layer k2-plate">
        <Pic id="06" portrait="06m" className="cover" />
      </div>
      <div className="k2-spray lite-drop" aria-hidden="true">
        <Pic id="02" sizes="80vw" className="fill" />
      </div>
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
      <div className="layer k3-plate">
        <Pic id="08" portrait="08m" className="cover" />
      </div>
      <div className="k3-boat lite-drop" aria-hidden="true">
        <Pic id="08b" sizes="(max-width: 767px) 30vw, 14vw" className="fill" />
      </div>
      <div className="layer k3-scrim" aria-hidden="true" />
      <div className="k3-bird">
        <Pic id="09a" sizes="(max-width: 767px) 40vw, 20vw" className="fill" />
      </div>
      <div className="k3-flight lite-drop" aria-hidden="true">
        <Pic id="09b" sizes="(max-width: 767px) 40vw, 22vw" className="fill" />
      </div>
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
      <div className="layer k4-plate">
        <Pic id="10" portrait="10m" className="cover" />
      </div>
      <div className="k4-sea lite-drop" aria-hidden="true">
        {ships.map((id, i) => (
          <div key={id} className="k4-ship" style={{ "--k": i } as React.CSSProperties}>
            <Pic id={id} sizes="(max-width: 767px) 34vw, 17vw" className="fill" />
          </div>
        ))}
      </div>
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
      <div className="layer k5-plate">
        <Pic id="12" portrait="12m" className="cover" />
      </div>
      <div className="layer k5-scrim" aria-hidden="true" />
      <div className="k5-glide lite-drop" aria-hidden="true">
        <Pic id="04a" sizes="(max-width: 767px) 40vw, 20vw" className="fill" />
      </div>
      <div className="k5-perch" aria-hidden="true">
        <Pic id="04c" sizes="(max-width: 767px) 24vw, 12vw" className="fill" />
      </div>
      <div className="k5-roots k5-roots-l" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 767px) 80vw, 50vw" className="fill" />
      </div>
      <div className="k5-roots k5-roots-r" aria-hidden="true">
        <Pic id="13" sizes="(max-width: 767px) 80vw, 50vw" className="fill" />
      </div>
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
      <div className="layer k7-plate">
        <Pic id="17" className="cover" />
      </div>
      <div className="layer k7-dusk" aria-hidden="true" />
      <div className="k7-bird lite-drop" aria-hidden="true">
        <Pic id="04a" sizes="8vw" className="fill" />
      </div>
      <div className="k7-text l-copy l-on-dark" data-reveal>
        <Lines id="coast-title" lines={c.title} className="l-head-m k7-title" />
      </div>
    </Chapter>
  );
}
