"use client";

import { useEffect, useRef } from "react";
import { createDeskVideo } from "./desk-video";
import { type Spec, type StageSpec, type Track, startStory } from "./engine";
import { STORY_LEN } from "./lens";
import { createPad } from "./pad";
import { prepareScene } from "./prepare";

/**
 * Starts the scroll story once the page is live (story.tsx renders everything it moves).
 * It runs only when the boot script set `data-story` on <html>: motion allowed and a
 * screen tall enough. Otherwise the stages stay stills, in reading order.
 */
export function StoryEngine() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".story");
    if (!root || !document.documentElement.hasAttribute("data-story")) return;
    const desk = prepareScene(root, ".s-desk", createDeskVideo);
    const pad = createPad(root);
    const stop = startStory(root, {
      ...SPECS,
      s2: { ...s2, anchorProgress: 0.465, hook: desk.draw },
      s3: { ...s3, anchorProgress: 0.6, hook: (p, { inT, outT }) => pad.draw(p, inT, outT, STORY_LEN.s3 / 100) },
      s4: { ...s4, lead: 1.2, anchorProgress: 0.24, hook: (_, { stage, inT }) => pad.enter(stage, inT) },
    });
    return () => {
      stop();
      desk.dispose();
    };
  }, []);
  return <span ref={ref} hidden />;
}

/* ---------- helpers ---------- */

/** Copy that rises in at t0 and leaves at t1 (screen units). */
const say = (t0: number, t1 = 2, d = 0.04, dy = 4): Spec => ({
  o: t1 > 1 ? [[t0, 0], [t0 + d, 1]] : [[t0, 0], [t0 + d, 1], [t1 - d, 1], [t1, 0]],
  y: t1 > 1 ? [[t0, dy], [t0 + d, 0]] : [[t0, dy], [t0 + d, 0], [t1, -dy]],
});
const fadeOut: Spec = { "o@out": [[0, 1], [0.6, 0]] };
const merge = (...s: Spec[]): Spec => Object.assign({}, ...s);
// Draws a path from its start: t 0..1. (pathLength={1} dashes don't scale in Chrome here, so measure.)
const dash = (el: Element | null, t: number) => {
  if (!(el instanceof SVGPathElement)) return;
  const len = el.getTotalLength();
  el.style.strokeDasharray = `${len} ${len}`;
  el.style.strokeDashoffset = String(len * (1 - Math.min(1, Math.max(0, t))));
};
const setData = (el: HTMLElement | null, key: string, v: string) => {
  if (el && el.dataset[key] !== v) el.dataset[key] = v;
};

/* ---------- the stages ---------- */

const MONTH_AT = [0.3, 0.37, 0.44, 0.51];
/** Scroll past TURN[i] and that page is torn off (in its own time); scroll back above it and it goes back. */
const TURN = MONTH_AT.slice(1).map((t) => t - 0.02);
/** ...and past NOTE_MOVE the note leaves December for next year. */
const NOTE_MOVE = 0.57;

/* ---------- paper: sheets that bend, tear and peel ---------- */

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const span = (u: number, a: number, b: number) => ease((u - a) / (b - a));
const stripCache = new WeakMap<HTMLElement, HTMLElement[]>();
const stripsOf = (el: HTMLElement) => {
  let s = stripCache.get(el);
  if (!s) stripCache.set(el, (s = [...el.querySelectorAll<HTMLElement>(".pp-strip")]));
  return s;
};
/**
 * The sheet's angle at arc length s (0 top edge, 1 bottom edge) when it rolls over a cylinder
 * of radius r whose contact line is at `fold`: flat above it, wrapped around it below, up to
 * `max` radians (π: folded right back over itself). Paper does not stretch, so the roll never
 * reaches further out than 2r, which is what makes a real page turn look the way it does.
 */
const roll = (fold: number, r: number, max = Math.PI) => (s: number) => (s <= fold ? 0 : Math.min((s - fold) / r, max));
/** Window light from above and in front: brightness of a face tilted up by `a`, 1 when flat. */
const LIGHT = 0.6;
const lit = (a: number) => (0.42 + 0.58 * Math.max(0, Math.cos(a - LIGHT))) / (0.42 + 0.58 * Math.cos(LIGHT));
/** The strip's two shading overlays (front, back). The light goes on them alone: set on the strip, it restyled a month of text every frame. */
const shadeCache = new WeakMap<HTMLElement, HTMLElement[]>();
const shadesOf = (strip: HTMLElement) => {
  let s = shadeCache.get(strip);
  if (!s) shadeCache.set(strip, (s = [...strip.querySelectorAll<HTMLElement>(":scope > .pp-face > i, :scope > .pp-back > i")]));
  return s;
};
const dark = (a: number) => Math.max(0, 1 - lit(a)).toFixed(3);
const darkBack = (a: number) => Math.max(0, 1 - 0.84 * lit(a + Math.PI)).toFixed(3);
/** Sets every strip's rotation (relative to the strip above) and light; null lays the sheet flat. */
function bend(el: HTMLElement, angle: ((s: number) => number) | null, hinge = 0, move = "") {
  const strips = stripsOf(el), n = strips.length;
  el.classList.toggle("pp-bent", !!angle);
  let prev = 0;
  strips.forEach((strip, k) => {
    const st = strip.style;
    const [front, back] = shadesOf(strip);
    if (!angle) {
      st.transform = k ? "" : move;
      front.removeAttribute("style");
      back.removeAttribute("style");
      return;
    }
    const top = hinge + angle(k / n), mid = hinge + angle((k + 0.5) / n), bottom = hinge + angle((k + 1) / n);
    st.transform = `${k ? "" : move} rotateX(${(((mid - prev) * 180) / Math.PI).toFixed(2)}deg)`;
    front.style.setProperty("--d0", dark(top));
    front.style.setProperty("--d1", dark(bottom));
    back.style.setProperty("--b0", darkBack(top));
    back.style.setProperty("--b1", darkBack(bottom));
    prev = mid;
  });
}
const lastTurn = new WeakMap<HTMLElement, number>();
const deg = (r: number) => `${((r * 180) / Math.PI).toFixed(2)}deg`;
/** Tear progress with stick-slip: paper gives a little, holds, then gives again. */
const jerky = (t: number) => t - (0.8 * Math.sin(2 * Math.PI * 4 * t)) / (2 * Math.PI * 4);
/**
 * Tearing one page off, u 0..1. The note is off by 0.12. A hand takes the bottom right corner
 * and pulls it out and down (0.12-0.3), so the page bows; the perforation gives from the
 * right, the page pivoting on the last fibres at its top left (0.3-0.62); then it comes free
 * and is carried away, falling and fluttering out of shot (0.62-1). The torn stub stays
 * under the wire (CSS), and the lifted page shades the next one.
 */
function tearPage(page: HTMLElement, under: HTMLElement, u: number) {
  const c = Math.min(1, Math.max(0, u));
  if (lastTurn.get(page) === c) return;
  lastTurn.set(page, c);
  const body = page.querySelector<HTMLElement>(":scope > .pp-strip");
  if (!body) return;
  const bs = body.style, us = under.querySelector<HTMLElement>(":scope > .leaf-shade")!.style;
  if (c <= 0.12 || c >= 1) {
    bend(page, null);
    page.style.zIndex = "";
    bs.opacity = "";
    bs.visibility = c >= 1 ? "hidden" : "";
    for (const v of ["--sy", "--sa", "--sl"]) us.removeProperty(v);
    return;
  }
  bs.visibility = "";
  const grip = span(c, 0.12, 0.3), tear = jerky(Math.min(1, Math.max(0, (c - 0.3) / 0.32)));
  const fall = Math.max(0, (c - 0.62) / 0.38);
  // Pivot on the top left corner: rotations happen about the strip's left edge, not its middle.
  const about = (r: string) => `translateX(-50%) ${r} translateX(50%)`;
  let rz = 0.16 * tear, ry = 0, hinge = 0.07 * grip + 0.16 * tear, tx = 0, ty = 0, tz = 0.6 * grip + 1.2 * tear;
  let curl = 0.3 * grip + 0.1 * tear;
  if (fall > 0) {
    // Free of the pad: carried out towards the camera and down, then dropped; it falls with
    // gravity (y ~ t²), drifts, and flutters about its length.
    tx = 2.5 * fall;
    ty = 34 * fall * fall;
    tz += 5 * Math.sin(fall * Math.PI * 0.6);
    rz += 0.75 * fall;
    ry = 0.5 * Math.sin(fall * Math.PI * 1.7) * fall;
    hinge += 0.5 * fall;
    curl += 0.25 * Math.sin(fall * Math.PI * 2.4);
  }
  const move = `translate3d(${tx.toFixed(3)}cqw, ${ty.toFixed(3)}cqw, ${tz.toFixed(3)}cqw) ${about(`rotateZ(${deg(rz)}) rotateY(${deg(ry)})`)}`;
  // The hand's pull bows the lower half out towards the camera.
  bend(page, (s) => curl * Math.max(0, s - 0.45) / 0.55, hinge, move);
  page.style.zIndex = fall > 0 ? "6" : "";
  bs.opacity = String(Math.min(1, (1 - fall) / 0.3));
  us.setProperty("--sy", "0%");
  us.setProperty("--sa", (0.3 * Math.min(1, grip + tear) * (1 - Math.min(1, fall * 3))).toFixed(3));
  us.setProperty("--sl", "100%");
}
/**
 * Scroll says where each page and the note should be; the paper gets there in its own time,
 * so a wheel notch starts a page turn rather than jumping through it. Scrolling back runs
 * it in reverse.
 */
const TURN_SECONDS = 1.6;
const paper = (() => {
  let pages: HTMLElement[] = [], note: HTMLElement | null = null;
  let target: number[] = [], cur: number[] | null = null, raf = 0, then = 0;
  function draw() {
    let held = -1;
    for (let i = 0; i < pages.length - 1; i++) {
      tearPage(pages[i], pages[i + 1], cur![i]);
      if (cur![i] > 0 && cur![i] < 1) held = cur![i];
    }
    const last = cur![pages.length - 1];
    if (last > 0 && last < 1) held = last;
    if (note) {
      moveNote(note, held);
      setData(note, "later", last >= 0.5 ? "1" : "0"); // corrected while it is off the page
    }
  }
  function frame(now: number) {
    const dt = Math.min(0.05, (now - then) / 1000);
    then = now;
    let moving = false;
    cur = cur!.map((c, i) => {
      const d = target[i] - c, step = dt / TURN_SECONDS;
      if (Math.abs(d) <= step) return target[i];
      moving = true;
      return c + Math.sign(d) * step;
    });
    draw();
    raf = moving ? requestAnimationFrame(frame) : 0;
  }
  return {
    aim(p: number, els: HTMLElement[], n: HTMLElement) {
      pages = els;
      note = n;
      // One target per page turn, and a last one for the note's move off December.
      target = [...TURN.map((t) => (p >= t ? 1 : 0)), p >= NOTE_MOVE ? 1 : 0];
      if (!cur) {
        cur = [...target]; // Arriving mid-story (a link, a reload): start where the page already is.
        draw();
      }
      if (!raf && target.some((t, i) => t !== cur![i])) {
        then = performance.now();
        raf = requestAnimationFrame(frame);
      }
    },
  };
})();

let lastNote = NaN;
/**
 * The sticky note over one move, u 0..1 (or < 0 when resting). Peeled from the bottom corner up
 * to its glue line, lifted off and held, then stuck down top first and pressed flat.
 */
function moveNote(note: HTMLElement, u: number) {
  if (u === lastNote) return;
  lastNote = u;
  const body = note.querySelector<HTMLElement>(".s-note-body");
  if (!body) return;
  const GLUE = 0.18, R = 0.4, PEEL = 0.6, CURL = 0.13;
  // At rest it stays one flat sheet (strips would slice the handwriting); its curl is shaded in CSS.
  let shape: ((s: number) => number) | null = null, lift = 0, tilt = 0, peel = 0;
  if (u >= 0 && u < 1) {
    const off = span(u, 0, 0.1), up = span(u, 0.08, 0.18), down = span(u, 0.8, 0.9), press = span(u, 0.9, 1);
    if (u < 0.1) {
      shape = roll(1 - off * (1 - GLUE), R, CURL + off * (PEEL - CURL));
      peel = off;
    } else if (u < 0.9) {
      // Held by the bottom edge: the paper hangs in one gentle arc.
      const hold = up * (1 - down), b = roll(GLUE, R, PEEL);
      shape = (s) => (1 - hold) * b(s) + hold * 0.3 * s;
      lift = hold;
      tilt = 0.22 * hold;
      peel = 1;
    } else {
      const fold = GLUE + press * (1 - GLUE);
      shape = roll(fold, R, PEEL * (1 - press) + CURL * press);
      peel = 1 - press;
    }
  }
  bend(body, shape);
  body.style.transform = lift ? `translate3d(${(-0.6 * lift).toFixed(3)}cqw, ${(-0.9 * lift).toFixed(3)}cqw, ${(5 * lift).toFixed(3)}cqw) rotateX(${((tilt * 180) / Math.PI).toFixed(2)}deg)` : "";
  // Its shadow falls left and down, away from the window, and softens with height.
  const z = Math.max(lift * 2.2, peel * 0.3);
  const sh = note.querySelector<HTMLElement>(".s-note-shadow")!.style;
  sh.setProperty("--nb", `${(0.12 + 0.35 * z).toFixed(3)}cqw`);
  sh.setProperty("--no", (0.42 - 0.2 * Math.min(1, z)).toFixed(3));
  sh.setProperty("--nx", `${(-0.04 - 0.45 * z).toFixed(3)}cqw`);
  sh.setProperty("--ny", `${(0.1 + 0.6 * z).toFixed(3)}cqw`);
}
const Q_LAST = 5;

const s1: StageSpec = {
  len: STORY_LEN.s1,
  // The zoom to the calendar and the window fits in a short stretch of scroll: let it take its time.
  speed: 0.9,
  layers: {
    room: {
      s: [[0, 1], [0.2, 1.055], [0.32, 2.1], [0.6, 2.1], [0.9, 1.6]],
      cx: [[0, 0.5], [0.22, 0.5], [0.32, 0.21], [0.6, 0.21], [0.9, 0.746]],
      cy: [[0, 0.5], [0.22, 0.5], [0.32, 0.32], [0.6, 0.32], [0.9, 0.55]],
      "s@out": [[0, 1], [1, 7.6]],
      "cx@out": [[0, 0.746], [1, 0.746]],
      "cy@out": [[0, 0.55], [1, 0.55]],
      "b@out": [[0.2, 0], [1, 2]],
    },
    her: { y: [[0, 0], [1, -2]], b: [[0.26, 0], [0.34, 3], [0.62, 3], [0.8, 5]], "o@out": [[0, 1], [0.35, 0]] },
    // Not quite 0: invisible, but painted ahead of time rather than on the frame it appears.
    cal: { o: [[0, 0.003], [0.15, 0.003], [0.25, 1]] },
    garden: { x: [[0, 0], [0.32, -4], [0.6, -4], [0.9, 4]], s: [[0, 1], [0.32, 0.86], [0.6, 0.86], [0.9, 0.94]] },
    table: { x: [[0, 0], [0.32, 6], [0.6, 6], [0.9, -5]], s: [[0, 1.01], [0.2, 1.055], [0.32, 1.25], [0.6, 1.25], [0.9, 1.17]] },
    note: { o: [[0, 0.003], [0.15, 0.003], [0.25, 1]] },
    scrim: { o: [[0, 1], [0.2, 1], [0.26, 0], [0.64, 0], [0.7, 0.8]], "o@out": [[0, 1], [0.4, 0]] },
    scrimr: { o: [[0.22, 0], [0.28, 1], [0.6, 1], [0.66, 0]] },
    hero: { o: [[0, 1], [0.15, 1], [0.21, 0]], y: [[0, 0], [0.21, -6]] },
    say1: say(0.26, 0.62),
    say2: merge(say(0.7), fadeOut),
  },
  hook(p, { q }) {
    const pages = q("cal")?.children;
    const note = q("note");
    if (pages && note) paper.aim(p, [...pages] as HTMLElement[], note);
  },
};

const s2: StageSpec = {
  len: STORY_LEN.s2,
  layers: {
    _: { "o@in": [[0, 0], [0.7, 0], [1, 1]] },
    ...Object.fromEntries(
      Array.from({ length: Q_LAST + 1 }, (_, i) => {
        const t = 0.27 + i * 0.085;
        return [`q${i}`, i === Q_LAST ? say(t - 0.02, 0.8, 0.03, 3) : say(t - 0.02, t + 0.075, 0.03, 3)];
      }),
    ),
    scrim: { o: [[0.12, 0], [0.18, 1]] },
    h: say(0.13, 0.26),
    end: say(0.83), // stays: the next stage shrinks it onto the iPad
  },
};

const s3: StageSpec = {
  len: STORY_LEN.s3,
  // The iPad itself is moved by pad.ts. It takes over from the desk unseen: its first frame is the desk's last.
  layers: {
    _: { "o@in": [[0, 0], [0.02, 0], [0.03, 1]] },
    scrim: merge({ o: [[0.1, 0], [0.2, 1]] }, fadeOut),
    h: merge(say(0.2), { "o@out": [[0, 1], [0.25, 0]] }),
  },
};

/**
 * A cloud we fly into: from t0 it swings to the middle of the view (x, y: how far it has moved
 * by then) and grows to `size` by t1, slowly and then fast, as a thing does when you near it.
 * It never fades: it ends as the whole screen. No blur track: story.css has it drawn once and
 * stretched, which softens it as it nears and costs nothing per frame.
 */
const cloud = (x: [number, number], y: number, t0: number, t1: number, size: number): Spec => ({
  x: [[0, x[0]], [t1, x[1]]],
  y: [[t0, 0], [t1, y]],
  s: Array.from({ length: 11 }, (_, i): [number, number, "l"] => [t0 + ((t1 - t0) * i) / 10, size ** (i / 10), "l"]),
});

const s4: StageSpec = {
  len: STORY_LEN.s4,
  layers: {
    out: { s: [[0, 1], [0.3, 1.08], [0.5, 1.6]], cx: [[0, 0.5]], cy: [[0, 0.45], [0.5, 0.6]], o: [[0.51, 1], [0.52, 0]] },
    cl1: cloud([8, 6], 19, 0.12, 0.44, 6),
    cl2: cloud([-2, -7], 3, 0.15, 0.46, 7),
    cl3: cloud([4, 6], -6, 0.18, 0.48, 9),
    wing: { y: [[0, 0], [0.12, -1], [0.24, 0.6], [0.3, 0]], x: [[0.28, 0], [0.45, -30]], b: [[0.3, 0], [0.45, 6]], o: [[0.38, 1], [0.46, 0]] },
    cabin: { s: [[0, 1], [0.22, 1.06], [0.44, 5]], cx: [[0, 0.498]], cy: [[0, 0.462]], b: [[0.3, 0], [0.44, 8]], o: [[0.38, 1], [0.45, 0]] },
    // Focus starts on her, then pulls to the man holding her name; the camera walks up to it
    // and she passes out of frame, nearer the lens, faster.
    hall: {
      o: [[0.5, 0], [0.51, 1]],
      s: [[0.5, 1.08], [0.64, 1], [0.76, 1], [0.95, 1.7]],
      // Off-centre toward him: the cover clamp ignores it on wide screens, a phone sees him whole.
      cx: [[0.76, 0.58], [0.95, 0.6]],
      cy: [[0.76, 0.5], [0.95, 0.34]],
    },
    hallbg: { b: [[0.64, 1], [0.7, 2.5]] },
    man: { b: [[0.64, 4], [0.7, 0]], s: [[0.6, 1], [0.95, 1.03]] },
    her: { b: [[0.64, 1.2], [0.7, 5]], x: [[0.55, 3], [0.76, 0], [0.95, -16]], s: [[0.55, 1.04], [0.76, 1], [0.95, 1.12]], o: [[0.86, 1], [0.95, 0]] },
    // Once the clouds fill the view they pale to white. The hall is swapped in behind it, and
    // the white then thins away to show it.
    white: { o: [[0.42, 0], [0.49, 1], [0.54, 1], [0.68, 0]] },
    scrim: { o: [[0, 0.8], [0.32, 0.8], [0.4, 0], [0.64, 0], [0.7, 0.8]] },
    h1: say(0.02, 0.3),
    h2: merge(say(0.68), fadeOut),
    notice: merge({ y: [[0.74, -22], [0.8, 0]], o: [[0.74, 0], [0.78, 1]] }, fadeOut),
  },
};

const DONE = [
  [0.18, 0.29, 0.38, 0.5],
  [0.64],
  [0.86],
];

const s5: StageSpec = {
  len: STORY_LEN.s5,
  layers: {
    _: { "wipe@in": [[0, 0], [1, 100]] },
    room: {
      s: [[0, 1.08], [0.1, 1], [0.42, 1], [0.5, 2.2], [0.56, 2.2], [0.63, 1]],
      cx: [[0.42, 0.5], [0.5, 0.42], [0.56, 0.42], [0.63, 0.5]],
      cy: [[0.42, 0.5], [0.5, 0.3], [0.56, 0.3], [0.63, 0.5]],
      o: [[0.74, 1], [0.8, 0]],
    },
    tint: { o: [[0, 0.85], [0.12, 0.85], [0.42, 0], [0.57, 0], [0.6, 0.75], [0.67, 0]] },
    beam: { o: [[0.1, 0], [0.3, 0.6], [0.48, 0.6], [0.54, 0]], r: [[0.1, -5], [0.5, 4]] },
    knock: { o: [[0.13, 0], [0.15, 1], [0.22, 1], [0.24, 0]] },
    tray: { o: [[0.25, 0], [0.29, 1]] },
    desk: { o: [[0.72, 0], [0.8, 1]], s: [[0.72, 1.15], [1, 1]] },
    scrim: { o: [[0, 0.9]] },
    h: say(0, 0.16, 0.001),
    today: merge({ x: [[0.07, 40], [0.13, 0]], o: [[0.07, 0], [0.11, 1]] }, fadeOut),
  },
  hook(p, { q }) {
    const day = p < 0.57 ? 0 : p < 0.74 ? 1 : 2;
    const card = q("today");
    setData(card, "day", String(day));
    setData(card, "done", String(DONE[day].filter((t) => p >= t).length));
    setData(q("knock"), "on", p > 0.14 && p < 0.23 ? "1" : "0");
  },
};

const s6: StageSpec = {
  len: STORY_LEN.s6,
  layers: {
    _: { "o@in": [[0, 0], [1, 1]] },
    tree: { s: [[0, 1.45], [0.3, 1]], cx: [[0, 0.5]], cy: [[0, 0.22], [0.3, 0.5]] },
    bg: { y: [[0, 0], [1, -1]] },
    canopy: { y: [[0, 0], [0.35, -12]], s: [[0, 1], [0.35, 1.12]], b: [[0, 0], [0.35, 3]] },
    ...Object.fromEntries([0, 1, 2, 3].map((i) => [`m${i}`, { o: [[0.42 + i * 0.08, 0], [0.45 + i * 0.08, 1]], s: [[0.42 + i * 0.08, 0.6], [0.46 + i * 0.08, 1]] }])),
    ...Object.fromEntries([0, 1, 2, 3].map((i) => [`r${i}`, { o: [[0.42 + i * 0.08, 0], [0.45 + i * 0.08, 1]] }])),
    scrim: { o: [[0, 0.6], [0.3, 0.9]] },
    h: say(0.03, 0.36),
    roles: say(0.34),
    trunkcard: merge({ x: [[0.76, 30], [0.82, 0]], o: [[0.76, 0], [0.8, 1]] }, fadeOut),
  },
  hook(p, { q }) {
    const paths = q("roots")?.querySelectorAll("path") ?? [];
    paths.forEach((path, i) => dash(path, (p - (0.34 + i * 0.08)) / 0.1));
  },
};

const s7: StageSpec = {
  len: STORY_LEN.s7,
  layers: {
    _: { "o@in": [[0, 0], [1, 1]] },
    room: { s: [[0, 1], [0.6, 1.12]], cx: [[0, 0.5], [0.6, 0.42]], cy: [[0, 0.5], [0.6, 0.62]] },
    her: { x: [[0, 0], [0.6, -3]], b: [[0, 0], [0.5, 2]] },
    scrim: { o: [[0, 0], [0.12, 1]] },
    h: say(0.08),
  },
};

const SPECS: Record<string, StageSpec> = { s1, s2, s3, s4, s5, s6, s7 };
