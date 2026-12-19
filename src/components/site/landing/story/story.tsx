import { Check } from "lucide-react";
import { claim } from "@/content/claims";
import { HOME } from "@/content/site/home";
import { LANDING } from "@/content/site/landing";
import { STEPS } from "@/content/site/shared";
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
            <Plate id="n1-room" priority />
            <div className="L s-rain" style={{ "--l": "34%", "--t": "0%", "--w": "48%", "--h": "56%" } as React.CSSProperties} aria-hidden="true" />
            <div className="L s-cal" data-k="cal" style={{ "--l": "9.6%", "--t": "11.2%", "--w": "14.2%" } as React.CSSProperties} aria-hidden="true">
              <span className="s-cal-m">{S.nextYear.months[0]}</span>
            </div>
            <div className="L s-note" data-k="note" style={{ "--l": "15.4%", "--t": "21.5%", "--w": "6.4%", rotate: "-5deg" } as React.CSSProperties} aria-hidden="true">
              <span className="s-note-a">{S.nextYear.note}</span>
              <span className="s-note-b">{S.nextYear.later}</span>
            </div>
            <Layer k="card" id="n1-card" at={{ x: 69.6, y: 49.4, w: 10.4, r: 4 }} className="s-card" />
            <Layer k="her" id="n1-her" at={{ x: 21, y: 45, w: 29, px: 30, pw: 30 }} priority />
            {/* The near half of the table again, over her: she sits behind it, not on it. */}
            <Layer id="n1-room" at={{ x: 0, y: 0, w: 100 }} className="s-front s-front-1" />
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
          <div className="fr" data-k="table">
            <Plate id="n2-table" />
            <Clutter />
            <Scraps />
          </div>
          <div className="fr" data-k="dream">
            <div className="L s-dream" data-k="dreamcard" style={{ "--l": "0%", "--t": "0%", "--w": "100%" } as React.CSSProperties}>
              <Pic id="n1-card" sizes={`calc(${FRAME})`} />
            </div>
          </div>
          <div className="s-scrim s-scrim-b" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="Too many pieces" />
            <Lines lines={S.pieces.title} className="l-display-l" />
          </div>
          {S.pieces.questions.map((q, i) => (
            <div key={q} className="cp s-ask" data-k={`q${i}`}>
              <span className="s-ask-n">
                {i + 1}/{S.pieces.questions.length}
              </span>
              <q>{q}</q>
            </div>
          ))}
          <div className="cp s-say s-say-l s-say-low" data-k="end">
            <Lines as="h3" lines={S.pieces.end} className="l-display-l" />
          </div>
        </div>

        {/* 3 · ഒരാൾ: one person gathers it all */}
        <div className="st" data-st="s3" id="one-person">
          <div className="fr" data-k="table">
            <Plate id="n2-table" />
            <Clutter prefix="gc" />
            <Scraps prefix="g" />
            <svg className="L s-root" data-k="root" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ "--l": "0%", "--t": "0%", "--w": "100%", "--h": "100%" } as React.CSSProperties}>
              <path d="M50,-4 C47,12 54,26 49,40 C46,48 50,54 50,58" />
            </svg>
            <Layer k="gather" id="n3-gather" at={{ x: 0, y: 0, w: 100 }} />
            <Layer k="folder" id="n3-folder" at={{ x: 0, y: 0, w: 100 }} />
          </div>
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h">
            <Mark en="One person" />
            <Lines lines={S.onePerson.title} className="l-display-l" />
            <p className="l-lead">{S.onePerson.lead}</p>
          </div>
          <div className="cp s-ui s-ui-r" data-k="phone" aria-label="A sample of the private trip page">
            <div className="s-ui-bar">
              <span>{S.onePerson.card}</span>
              <SampleTag />
            </div>
            <ol className="s-steps">
              {STEPS.map((step, i) => (
                <li key={step.verb} data-k={`row${i}`} className="s-step">
                  <i aria-hidden="true">
                    <Check className="h-3.5 w-3.5" />
                  </i>
                  <div>
                    <b>
                      {step.verb} · {step.title}
                    </b>
                    <span>{step.text}</span>
                  </div>
                </li>
              ))}
            </ol>
            <p className="s-confirm" data-k="confirm">
              <span className="s-confirm-a">{S.onePerson.confirm}</span>
              <span className="s-confirm-b">{S.onePerson.confirmed}</span>
            </p>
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
          <div className="s-scrim s-scrim-l" data-k="scrim" aria-hidden="true" />
          <div className="cp s-say s-say-l" data-k="h1">
            <Mark en="Dawn" />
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
              <span className="s-note-a">{S.nextYear.note}</span>
              <span className="s-note-b">{S.home.done}</span>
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

/** The six pieces of a trip planned alone, as they land around the postcard (S2) and are gathered (S3). */
const SCRAPS: { id: ImageId; at: Place }[] = [
  { id: "n2-s1", at: { x: 5, y: 8, w: 26, r: -10, px: 30, py: 6, pw: 20 } },
  { id: "n2-s2", at: { x: 72, y: 0, w: 15, r: 8, px: 52, py: 4, pw: 14 } },
  { id: "n2-s5", at: { x: 38, y: 5, w: 22, r: 3, px: 38, py: 22, pw: 18 } },
  { id: "n2-phone", at: { x: 88, y: 40, w: 9, r: 10, px: 57, py: 34, pw: 8 } },
  { id: "n2-s4", at: { x: 66, y: 64, w: 22, r: -7, px: 46, py: 66, pw: 18 } },
  { id: "n2-s3", at: { x: 10, y: 62, w: 15, r: 6, px: 33, py: 70, pw: 12 } },
];
export const SCRAP_REST = SCRAPS.map((s) => s.at);

function Scraps({ prefix = "s" }: { prefix?: string }) {
  return (
    <>
      <div className="L s-dream s-dream-rest" data-k={`${prefix}card`} style={{ "--l": "35%", "--t": "35%", "--w": "30%", rotate: "-6deg", "--pl": "35%", "--pt": "35%", "--pw": "30%" } as React.CSSProperties}>
        <Pic id="n1-card" sizes={`calc(${FRAME} * 0.3)`} />
      </div>
      {SCRAPS.map((s, i) => (
        <Layer key={s.id} k={`${prefix}${i}`} id={s.id} at={s.at} className="s-scrap">
          {s.id === "n2-phone" && <PhoneScreen k={`${prefix}search`} />}
        </Layer>
      ))}
    </>
  );
}

/** The rest of the table: what planning a trip alone leaves lying about (S2, still under S3). */
const CLUTTER: { id: ImageId; at: Place }[] = [
  { id: "n2-map", at: { x: 19, y: 54, w: 23, r: -8 } },
  { id: "n2-ticket", at: { x: 41, y: 77, w: 19, r: 6 } },
  { id: "n2-bill", at: { x: 87, y: 71, w: 12, r: 10 } },
  { id: "n2-pen", at: { x: 58, y: 92, w: 17, r: -20 } },
  { id: "n2-sticky2", at: { x: 3, y: 42, w: 7, r: -10 } },
  { id: "n2-passport", at: { x: 25, y: 33, w: 9, r: -14 } },
  { id: "n2-sticky1", at: { x: 29, y: 1, w: 8.5, r: -6 } },
  { id: "n2-receipt", at: { x: 61, y: 1, w: 8, r: 14 } },
  { id: "n2-laptop", at: { x: 61, y: 25, w: 31, r: -4, px: 40, py: 62, pw: 26 } },
];

function Clutter({ prefix = "c" }: { prefix?: string }) {
  return (
    <>
      {CLUTTER.map((c, i) => (
        <Layer key={c.id} k={`${prefix}${i}`} id={c.id} at={c.at} className="s-scrap">
          {c.id === "n2-laptop" && <LaptopScreen k={`${prefix}results`} />}
        </Layer>
      ))}
    </>
  );
}

/** The hotel search on the laptop, behind its keyed-out screen. Invented and unbranded on purpose. */
function LaptopScreen({ k }: { k: string }) {
  const L = S.pieces.laptop;
  const photos: ImageId[] = ["n6-r1", "n5-room", "32-desk"];
  return (
    <div className="s-screen s-screen-laptop" aria-hidden="true">
      <div className="s-tilt">
        <div className="s-web-bar">
          <i />
          <i />
          <i />
          <span>{L.search}</span>
        </div>
        <div className="s-web-list" data-k={k}>
          {[...L.results, ...L.results].map((r, i) => (
            <div key={i} className="s-hotel">
              <Pic id={photos[i % 3]} sizes="120px" />
              <div>
                <b>{r.name}</b>
                <span>{r.area}</span>
                <em>{r.note}</em>
              </div>
              <div className="s-hotel-r">
                <span className="s-score">{r.score}</span>
                <b>{r.price}</b>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A web search on the phone: the question she types, and pages of other people's answers. */
function PhoneScreen({ k }: { k: string }) {
  const P = S.pieces.phone;
  return (
    <div className="s-screen s-screen-phone" aria-hidden="true">
      <div className="s-phone-in">
        <p className="s-q" data-k={k} data-q={P.search}>
          <span>{P.search}</span>
        </p>
        <ul>
          {P.results.map((r) => (
            <li key={r}>
              <i />
              <b>{r}</b>
              <span />
              <span />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
