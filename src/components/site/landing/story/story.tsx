import { Check } from "lucide-react";
import { claim } from "@/content/claims";
import { HOME } from "@/content/site/home";
import { LANDING } from "@/content/site/landing";
import { cn } from "@/lib/utils";
import { type ImageId, Pic } from "../img";
import { BookButton, ClaimText, Lines, RealFace, TrustStrip } from "../parts";
import { STORY_LEN } from "./lens";
import { StoryEngine } from "./story-engine";

/**
 * The "Next year" story (docs/website/landing/12): one traveller's week, told in seven
 * stages built from separate painted layers. The server renders every word; with motion
 * allowed, StoryEngine pins the world and moves each layer by its tracks (engine.ts).
 * Without it (reduced motion, no script, short screens) each stage is a still painting
 * with its words beneath, in reading order.
 */

const S = LANDING.story;
const FRAME = "max(100vw, 150svh)";

type Place = { x: number; y: number; w: number; r?: number; px?: number; py?: number; pw?: number };

/** A painted layer inside a frame, placed in % of the frame (px/py/pw: the phone placement). */
function Layer({ k, id, at, className, children, priority }: { k?: string; id: ImageId; at: Place; className?: string; children?: React.ReactNode; priority?: boolean }) {
  const style = {
    "--l": `${at.x}%`,
    "--t": `${at.y}%`,
    "--w": `${at.w}%`,
    ...(at.px !== undefined ? { "--pl": `${at.px}%`, "--pt": `${at.py ?? at.y}%`, "--pw": `${at.pw ?? at.w}%` } : {}),
    ...(at.r ? { rotate: `${at.r}deg` } : {}),
  } as React.CSSProperties;
  return (
    <div className={cn("L", at.px !== undefined && "L-phone", className)} data-k={k} style={style}>
      <Pic id={id} sizes={`calc(${FRAME} * ${(Math.max(at.w, at.pw ?? 0) / 100).toFixed(3)})`} priority={priority} />
      {children}
    </div>
  );
}

/** A whole painting: the frame's own plate. */
const Plate = ({ id, k, priority }: { id: ImageId; k?: string; priority?: boolean }) => <Layer k={k} id={id} at={{ x: 0, y: 0, w: 100 }} priority={priority} />;

/**
 * A sheet of paper that can bend: n hinged strips, each nested in the one above, so the
 * story engine can curl it by rotating each strip a little about its top edge. Every strip
 * shows its slice of the same sheet, and a blank back once it turns past edge-on.
 */
function Paper({ n, className, children, k = 0 }: { n: number; className?: string; children: React.ReactNode; k?: number }) {
  return (
    <div className="pp-strip" style={{ "--k": k, "--n": n } as React.CSSProperties}>
      <div className="pp-face"><div className={cn("pp-sheet", className)}>{children}</div><i /></div>
      <div className="pp-back"><i /></div>
      {k < n - 1 && <Paper n={n} className={className} k={k + 1}>{children}</Paper>}
    </div>
  );
}

/**
 * Where a page tore along its perforation: mostly along the holes, with small fibrous teeth
 * and the odd place it tore a little off the line. Each page tears its own way (seeded).
 * Returns the stub's outline (above the tear) and the page's (below it), which meet exactly.
 */
function tearLine(seed: number) {
  let r = seed * 9301 + 49297;
  const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  const pts: string[] = [];
  for (let x = 0; x <= 100; x += 1.25) {
    const off = rand() < 0.08 ? (rand() - 0.3) * 0.22 : 0;
    pts.push(`${x}% ${(0.55 + (rand() - 0.5) * 0.07 + off).toFixed(3)}cqw`);
  }
  return {
    stub: `polygon(0 0, 100% 0, ${[...pts].reverse().join(", ")})`,
    page: `polygon(${pts.join(", ")}, 100% 999cqw, 0 999cqw)`,
  };
}

/** The sticky note: a short sheet held by a glue strip along its top, with its own shadow. */
const Note = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <>
    <i className="s-note-shadow" />
    <div className="s-note-body"><Paper n={n} className="s-note-sheet">{children}</Paper></div>
  </>
);

/** A picture baked once per desk clip (scripts/bake-ipad.mjs); the same choice of clip as desk-video.ts. */
const DeskPicture = ({ name }: { name: string }) => {
  const src = (clip: string) => `/landing/desk/${clip}-${name}.webp`;
  return (
    <picture>
      <source media="(max-aspect-ratio: 3/4)" srcSet={src("tall")} />
      <source media="(max-aspect-ratio: 13/10)" srcSet={src("square")} />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded, like Pic */}
      <img src={src("wide")} alt="" loading="lazy" decoding="async" />
    </picture>
  );
};

/** The chapter mark: a small gold label over each stage's words. */
const Mark = ({ en }: { en: string }) => <p className="s-mark">{en}</p>;

const SampleTag = () => <span className="s-sample">{S.sample}</span>;

export function Story({ providersChecked }: { providersChecked: boolean }) {
  const hero = LANDING.hero;
  return (
    <section className="story" aria-label="One traveller's week with Aal Care" style={{ "--story-h": `${STORY_LEN.total + 100}svh` } as React.CSSProperties}>
      <div className="story-world">
        {/* 1 · നാളെ: the check-up that keeps moving to next year */}
        <div className="st" data-st="s1" id="next-year">
          <div className="fr" data-k="room">
            <div className="monsoon" aria-hidden="true">
              <div className="courtyard" data-k="garden" />
              <div className="wet-glass">
                {Array.from({ length: 26 }, (_, i) => (
                  <i key={i} style={{ left: (i * 37.31) % 100 + "%", animationDelay: -i * 1.31 + "s", animationDuration: 3 + (i % 7) + "s" }} />
                ))}
              </div>
              <div className="joinery" />
              <Layer k="card" id="n1-card" at={{ x: 69.3, y: 50, w: 10.7 }} className="backwater-print" />
              <div className="almanac" data-k="cal">
                {S.nextYear.months.map((month, i) => {
                  const offset = (new Date(Date.UTC(2026, i * 3 + 2, 1)).getUTCDay() + 6) % 7;
                  const days = new Date(Date.UTC(2026, i * 3 + 3, 0)).getUTCDate();
                  return (
                    <div className="leaf" key={month} style={{ "--z": 4 - i, "--stub": tearLine(i + 1).stub, "--page": tearLine(i + 1).page } as React.CSSProperties}>
                      <span className="stub"><i /></span>
                      <Paper n={i < S.nextYear.months.length - 1 ? 16 : 1}>
                        <strong>{month}</strong>
                        <div>{Array.from("MTWTFSS", (day, j) => <b key={j}>{day}</b>)}
                          {Array.from({ length: days + offset }, (_, j) => <span key={j}>{j >= offset ? j - offset + 1 : ""}</span>)}
                        </div>
                      </Paper>
                      <i className="leaf-shade" />
                    </div>
                  );
                })}
              </div>
              <div className="L s-note" data-k="note" style={{ "--l": "20.7%", "--t": "30%", "--w": "6.4%", rotate: "-5deg" } as React.CSSProperties}>
                <Note n={10}>
                  <span className="s-note-a">{S.nextYear.note}</span>
                  <span className="s-note-b">{S.nextYear.later}</span>
                </Note>
              </div>
              <Layer k="her" id="n1-her" at={{ x: 42, y: 43, w: 28, px: 42, py: 49, pw: 26 }} priority />
              <div className="tea-table" data-k="table" />
            </div>
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-hero" data-k="hero">
            <p className="l-eyebrow">{hero.eyebrow}</p>
            <Lines as="h1" id="hero-title" lines={hero.title} className="l-display-l" />
            <p className="l-lead">{hero.lead}</p>
            <ul className="s-facts">
              {hero.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <div className="s-act">
              <BookButton />
              <RealFace />
            </div>
            <TrustStrip providersChecked={providersChecked} className="s-trust" />
          </div>
          <div className="s-scrim s-scrim-r" data-k="scrimr" aria-hidden="true" />
          <div className="cp s-say s-say-r" data-k="say1">
            <Mark en="Next year" />
            <Lines lines={S.nextYear.postponed} className="l-display-l" />
          </div>
          <div className="cp s-say s-say-l" data-k="say2">
            <Lines as="h3" lines={S.nextYear.whatIf} className="l-display-l" />
          </div>
        </div>

        {/* 2 · പലത്: planning it alone */}
        <div className="st" data-st="s2" id="too-many-pieces">
          <div className="fr s-desk-still" aria-hidden="true" />
          <video className="s-desk" muted playsInline disablePictureInPicture tabIndex={-1} aria-hidden="true" />
          <div className="s-scrim s-scrim-b" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="Too many pieces" />
            <Lines lines={S.pieces.title} className="l-display-l" />
          </div>
          {S.pieces.questions.map((q, i) => (
            <div key={q} className="cp s-ask" data-k={`q${i}`}>
              <span className="s-ask-n">
                {String(i + 1).padStart(2,"0")} / {String(S.pieces.questions.length).padStart(2,"0")}
              </span>
              <q>{q}</q>
            </div>
          ))}
          <div className="cp s-say s-say-l s-say-low" data-k="end">
            <Lines as="h3" lines={S.pieces.end} className="l-display-l" />
          </div>
        </div>

        {/* 3 · ഒരാൾ: the whole desk was a picture on her iPad; its six items become one plan */}
        <div className="st" data-st="s3" id="one-person">
          {/* Everything here is placed and moved by pad.ts. */}
          <div className="pad-table" aria-hidden="true">
            <picture>
              <source media="(max-aspect-ratio: 1/1)" srcSet="/landing/ipad/port.webp" />
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded, like Pic */}
              <img src="/landing/ipad/land.webp" alt="" loading="lazy" decoding="async" />
            </picture>
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="One plan" />
            <Lines lines={S.onePerson.title} className="l-display-l" />
            <p className="l-lead">{S.onePerson.lead}</p>
          </div>
          <div className="pad" role="group" aria-label="A sample of the private trip page">
            <div className="pad-plan">
              <div className="pad-head">
                <span className="pad-cover" aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded, like Pic */}
                  <img src="/landing/ipad/cover.webp" alt="" loading="lazy" decoding="async" />
                </span>
                <div>
                  <SampleTag />
                  <h3>{S.onePerson.card}</h3>
                  <p>{S.onePerson.cardNote}</p>
                </div>
              </div>
              <ol className="pad-rows">
                {S.onePerson.plan.map(({ item, title, text }) => (
                  <li key={item} data-item={item}>
                    <span className="pad-slot" aria-hidden="true">
                      <DeskPicture name={item} />
                    </span>
                    <div>
                      <b>{title}</b>
                      <span>{text}</span>
                    </div>
                    <i aria-hidden="true">
                      <Check />
                    </i>
                  </li>
                ))}
              </ol>
              <p className="s-confirm">
                <span className="s-confirm-a">{S.onePerson.confirm}</span>
                <span className="s-confirm-b">{S.onePerson.confirmed}</span>
              </p>
            </div>
          </div>
          {/* The desk's last frame, words and all, shrinking onto the screen. */}
          <div className="pad-shot" aria-hidden="true">
            <div className="pad-desk">
              <DeskPicture name="end" />
            </div>
            <div className="pad-view">
              <div className="s-scrim s-scrim-b" />
              <div className="s-say s-say-l">
                <Lines as="p" lines={S.pieces.end} className="l-display-l" />
              </div>
            </div>
          </div>
        </div>

        {/* 4 · പുലരി: in through the clouds, and someone waiting */}
        <div className="st" data-st="s4" id="arrival">
          <div className="fr" data-k="out">
            <Plate id="n4-sky" k="sky" />
            <Layer k="cl1" id="n4-cloud1" at={{ x: 18, y: 22, w: 46 }} />
            <Layer k="cl2" id="n4-cloud2" at={{ x: 44, y: 48, w: 36 }} />
            <Layer k="wing" id="n4-wing" at={{ x: -6, y: 6, w: 100 }} />
            <Layer k="cl3" id="n4-cloud3" at={{ x: 24, y: 58, w: 40 }} />
          </div>
          <div className="fr" data-k="cabin">
            <Plate id="n4-cabin" />
          </div>
          <div className="fr" data-k="hall">
            {/* One photograph in three registered takes: the empty hall, the man waiting, her. */}
            <Plate id="n4-hall" k="hallbg" />
            <Layer k="man" id="n4-man" at={{ x: 0, y: 0, w: 100 }}>
              {/* The card in the photograph is blank: her name is written on it here. */}
              <div className="L s-cardname" style={{ "--l": "58.7%", "--t": "18.3%", "--w": "10.2%", "--h": "10.2%" } as React.CSSProperties} aria-hidden="true">
                <span>{S.arrival.board}</span>
              </div>
            </Layer>
            <Layer k="her" id="n4-her" at={{ x: 0, y: 0, w: 100 }} />
          </div>
          <div className="s-white" data-k="white" aria-hidden="true" />
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h1">
            <Mark en="On your way" />
            <Lines lines={S.arrival.title} className="l-display-l" />
          </div>
          <div className="cp s-say s-say-l" data-k="h2">
            <Lines as="h3" lines={S.arrival.waiting} className="l-display-l" />
          </div>
          <div className="cp s-ui s-notice" data-k="notice" aria-label="A sample message on the trip page">
            <div className="s-ui-bar">
              <span>Aal Care</span>
              <SampleTag />
            </div>
            <b>{S.arrival.notice.title}</b>
            <span>{S.arrival.notice.text}</span>
          </div>
        </div>

        {/* 5 · പ്രഭാതം: three mornings, then the day is yours */}
        <div className="st" data-st="s5" id="three-mornings">
          <div className="fr" data-k="room">
            <Plate id="n5-room" />
            <div className="L s-knock" data-k="knock" style={{ "--l": "87%", "--t": "55%", "--w": "6%" } as React.CSSProperties} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            {/* A second take of the same photograph, with breakfast brought in: just the desk. */}
            <Layer k="tray" id="n5-breakfast" at={{ x: 31.25, y: 45.9, w: 18.23 }} className="s-feather" />
            <div className="L s-tint" data-k="tint" style={{ "--l": "0%", "--t": "0%", "--w": "100%", "--h": "100%" } as React.CSSProperties} aria-hidden="true" />
          </div>
          <div className="fr" data-k="desk">
            <Plate id="32-desk" />
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="Mornings" />
            <Lines lines={S.mornings.title} className="l-display-l" />
          </div>
          <div className="cp s-ui s-ui-r s-today" data-k="today" aria-label="A sample of the day plan on the trip page">
            <div className="s-ui-bar">
              <span>Today</span>
              <SampleTag />
            </div>
            {S.mornings.days.map((day, d) => (
              <div key={day.label} className="s-day" data-day={d}>
                <p className="s-day-label">
                  {day.label} <span>{d + 1}/3</span>
                </p>
                <ul>
                  {day.items.map((item, i) => (
                    <li key={item.at} data-i={i}>
                      <time>{item.at}</time>
                      <span>{item.text}</span>
                      <i aria-hidden="true">
                        <Check className="h-3.5 w-3.5" />
                      </i>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <ClaimText id="resultsDirect" className="s-ui-foot" />
          </div>
        </div>

        {/* 6 · വേരുകൾ: the roots we put down, the trunk that is MediVision's */}
        <div className="st" data-st="s6" id="roots">
          <div className="fr" data-k="tree">
            <Plate id="12-L0" k="bg" />
            <Layer k="trunk" id="12-L1" at={{ x: 0, y: 0, w: 100 }} />
            <svg className="L s-roots" data-k="roots" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ "--l": "0%", "--t": "0%", "--w": "100%", "--h": "100%" } as React.CSSProperties}>
              <path d="M27,22 C24,40 16,52 14.5,72" />
              <path d="M38,30 C37,46 35,58 34.5,72" />
              <path d="M62,28 C63,44 66,58 66.5,72" />
              <path d="M74,20 C78,40 85,52 86,72" />
            </svg>
            {(["n6-r1", "n6-r2", "n6-r3", "n6-r4"] as const).map((id, i) => (
              <Layer key={id} k={`m${i}`} id={id} at={{ x: [9, 29, 61, 80.5][i], y: 70, w: 11, px: [36, 43.5, 51, 58.5][i], pw: 6.5 }} className="s-medal" />
            ))}
            <Layer k="canopy" id="12-L3" at={{ x: 0, y: 0, w: 100 }} />
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="Roots" />
            <h2 className="l-display-l">{claim("whoDoesWhat")}</h2>
            <p className="l-lead">{S.roots.lead}</p>
          </div>
          <div className="cp s-ui s-roles" data-k="roles">
            <p className="s-roles-t">Aal Care</p>
            <ul>
              {S.roots.roots.map((r, i) => (
                <li key={r} data-k={`r${i}`}>
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div className="cp s-ui s-ui-r s-trunk" data-k="trunkcard">
            <p className="s-roles-t">{S.roots.trunk}</p>
            <ul>
              {HOME.whoDoesWhat.medivision.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <ClaimText id="nablStandard" className="s-ui-foot" />
            <ClaimText id="noMedicalAdvice" className="s-ui-foot" />
          </div>
        </div>

        {/* 7 · വീട്: the same window, a week later */}
        <div className="st" data-st="s7" id="home">
          <div className="fr" data-k="room">
            <Plate id="n7-room" />
            <div className="L s-rain s-rain-soft" style={{ "--l": "34%", "--t": "0%", "--w": "48%", "--h": "56%" } as React.CSSProperties} aria-hidden="true" />
            <div className="L s-cal" style={{ "--l": "9.6%", "--t": "11.2%", "--w": "14.2%" } as React.CSSProperties} aria-hidden="true">
              <span className="s-cal-m">{S.nextYear.months[3]}</span>
            </div>
            <div className="L s-note s-note-done" style={{ "--l": "15.4%", "--t": "21.5%", "--w": "6.4%", rotate: "-5deg" } as React.CSSProperties} aria-hidden="true">
              <Note n={1}>
                <span className="s-note-a">{S.nextYear.note}</span>
                <span className="s-note-b">{S.home.done}</span>
              </Note>
            </div>
            <Layer k="her" id="n7-her" at={{ x: 5, y: 29, w: 13, px: 36, pw: 12 }} />
            <Layer id="n7-room" at={{ x: 0, y: 0, w: 100 }} className="s-front s-front-7" />
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l s-close" data-k="h">
            <Mark en="Home" />
            <Lines lines={S.home.title} className="l-display-l" />
            <p className="l-lead">{S.home.lead}</p>
            <div className="s-act">
              <BookButton />
              <RealFace />
            </div>
          </div>
        </div>
      </div>
      <StoryEngine />
    </section>
  );
}
