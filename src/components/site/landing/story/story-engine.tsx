"use client";

import { useEffect, useRef } from "react";
import { type Spec, type StageSpec, type Track, startStory } from "./engine";
import { STORY_LEN } from "./lens";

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
    return startStory(root, SPECS);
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
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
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

/* ---------- the scraps: where they land, and where they are gathered ---------- */

// Rest placement (story.tsx SCRAPS) and each picture's height ÷ width.
const REST = [
  { x: 5, y: 8, w: 26, r: -10, h: 0.744 },
  { x: 72, y: 0, w: 15, r: 8, h: 1.244 },
  { x: 38, y: 5, w: 22, r: 3, h: 0.69 },
  { x: 88, y: 40, w: 9, r: 10, h: 2 },
  { x: 66, y: 64, w: 22, r: -7, h: 0.78 },
  { x: 10, y: 62, w: 15, r: 6, h: 0.98 },
];
// Where each one flies in from (frame %), and its extra spin on the way.
const FROM = [
  [-40, -12, -25],
  [36, -18, 30],
  [0, -45, -15],
  [30, 4, 40],
  [28, 36, -30],
  [-30, 34, 20],
];
const landAt = (i: number) => 0.27 + i * 0.085;

function scrapIn(i: number): Spec {
  const t = landAt(i), [dx, dy, dr] = FROM[i], r = REST[i].r;
  return {
    x: [[t - 0.06, dx], [t, 0]],
    y: [[t - 0.06, dy], [t, 0]],
    r: [[t - 0.06, r + dr], [t, r]],
    s: [[t - 0.06, 1.25], [t, 1]],
    o: [[t - 0.06, 0], [t - 0.045, 1]],
    b: [[0.84, 0], [0.92, 1.2]],
  };
}
function scrapGather(i: number): Spec {
  const a = REST[i], t = 0.22 + i * 0.025;
  const cx = a.x + a.w / 2, cy = a.y + (a.w * a.h * 1.5) / 2;
  return {
    x: [[t, 0], [t + 0.14, 50 - cx]],
    y: [[t, 0], [t + 0.14, 56 - cy]],
    r: [[t, a.r], [t + 0.14, 0]],
    s: [[t, 1], [t + 0.14, 0.3]],
    o: [[t + 0.1, 1], [t + 0.15, 0]],
  };
}

// story.tsx CLUTTER (kept in step by hand, like REST).
const CLUTTER_COUNT = 9;
// The rest of the clutter drops onto the table as the postcard shrinks, before the scraps.
function clutterIn(i: number): Spec {
  const t = 0.17 + i * 0.011;
  return { o: [[t, 0], [t + 0.012, 1]], s: [[t, 1.12], [t + 0.022, 1]], y: [[t, -2], [t + 0.022, 0]] };
}

/* ---------- the stages ---------- */

const MONTH_AT = [0.3, 0.37, 0.44, 0.51];
const Q_LAST = 5;

const s1: StageSpec = {
  len: STORY_LEN.s1,
  layers: {
    room: {
      s: [[0, 1], [0.22, 1], [0.32, 2.1], [0.6, 2.1], [0.9, 1.6]],
      cx: [[0, 0.5], [0.22, 0.5], [0.32, 0.17], [0.6, 0.17], [0.9, 0.7475]],
      cy: [[0, 0.5], [0.22, 0.5], [0.32, 0.25], [0.6, 0.25], [0.9, 0.5475]],
      "s@out": [[0, 1], [1, 7.6]],
      "cx@out": [[0, 0.7475], [1, 0.7475]],
      "cy@out": [[0, 0.5475], [1, 0.5475]],
      "b@out": [[0.2, 0], [1, 2]],
    },
    her: { y: [[0, 0], [1, -2]], b: [[0.26, 0], [0.34, 3], [0.62, 3], [0.8, 5]], "o@out": [[0, 1], [0.35, 0]] },
    card: { o: [[0.8, 0], [0.92, 1]] },
    note: { y: [[0.36, 0], [0.37, -0.8], [0.385, 0], [0.43, 0], [0.44, -0.8], [0.455, 0], [0.5, 0], [0.51, -0.8], [0.525, 0], [0.57, 0], [0.585, -1.5], [0.61, 0]] },
    scrim: { o: [[0, 1], [0.2, 1], [0.26, 0], [0.64, 0], [0.7, 0.8]], "o@out": [[0, 1], [0.4, 0]] },
    scrimr: { o: [[0.22, 0], [0.28, 1], [0.6, 1], [0.66, 0]] },
    hero: { o: [[0, 1], [0.15, 1], [0.21, 0]], y: [[0, 0], [0.21, -6]] },
    say1: say(0.26, 0.62),
    say2: merge(say(0.7), fadeOut),
  },
  hook(p, { q }) {
    const m = MONTH_AT.reduce((n, t, i) => (p >= t ? i : n), 0);
    const cal = q("cal")?.firstElementChild as HTMLElement | null;
    const month = ["March", "June", "September", "December"][m];
    if (cal && cal.textContent !== month) cal.textContent = month;
    setData(q("note"), "later", p >= 0.58 ? "1" : "0");
  },
};

const s2: StageSpec = {
  len: STORY_LEN.s2,
  layers: {
    _: { "o@in": [[0, 0], [0.7, 0], [1, 1]] },
    dream: { s: [[0, 1.02], [0.1, 1.07], [0.23, 0.3]], cx: [[0, 0.5]], cy: [[0, 0.5]] },
    dreamcard: { r: [[0.1, 0], [0.23, -6]] },
    table: { o: [[0.1, 0], [0.2, 1]], s: [[0.1, 1.18], [0.26, 1]], b: [[0.84, 0], [0.92, 1]] },
    scard: { o: [[0, 0]] },
    ...Object.fromEntries(Array.from({ length: CLUTTER_COUNT }, (_, i) => [`c${i}`, clutterIn(i)])),
    ...Object.fromEntries(REST.map((_, i) => [`s${i}`, scrapIn(i)])),
    ...Object.fromEntries(
      REST.map((_, i) => {
        const t = landAt(i);
        return [`q${i}`, i === Q_LAST ? say(t - 0.02, 0.8, 0.03, 3) : say(t - 0.02, t + 0.075, 0.03, 3)];
      }),
    ),
    scrim: { o: [[0.12, 0], [0.18, 1]] },
    h: say(0.13, 0.26),
    end: merge(say(0.83), fadeOut),
  },
  hook(p, { q }) {
    // The hotel results scroll on; the phone search is typed in, a letter at a time.
    const list = q("cresults");
    if (list) list.style.transform = `translateY(${(-50 * clamp01((p - 0.3) / 0.5)).toFixed(2)}%)`;
    const typed = q("ssearch"), span = typed?.firstElementChild;
    if (typed && span) {
      const full = typed.dataset.q ?? "";
      const text = full.slice(0, Math.round(full.length * clamp01((p - 0.3) / 0.14)));
      if (span.textContent !== text) span.textContent = text;
    }
  },
};

const s3: StageSpec = {
  len: STORY_LEN.s3,
  layers: {
    _: { "o@in": [[0, 0], [0.4, 1]] },
    table: { s: [[0, 1], [1, 1.06]] },
    gcard: { x: [[0.2, 0], [0.34, 0]], s: [[0.2, 1], [0.34, 0.3]], r: [[0.2, -6], [0.34, 0]], y: [[0.2, 0], [0.34, 6]], o: [[0.3, 1], [0.35, 0]] },
    ...Object.fromEntries(REST.map((_, i) => [`g${i}`, scrapGather(i)])),
    // The turn to real photographs: the painted pieces are gathered into real pages.
    gather: { o: [[0.3, 0], [0.38, 1], [0.46, 1], [0.52, 0]], s: [[0.3, 1.06], [0.52, 1]] },
    folder: { o: [[0.46, 0], [0.52, 1]], y: [[0.46, 0], [1, -2]] },
    scrim: { o: [[0, 1]] },
    h: say(0.05, 0.5),
    phone: merge({ x: [[0.48, 40], [0.56, 0]], o: [[0.48, 0], [0.53, 1]] }, fadeOut),
  },
  hook(p, { q }) {
    dash(q("root")?.querySelector("path") ?? null, (p - 0.02) / 0.11);
    for (let i = 0; i < 4; i++) setData(q(`row${i}`), "on", p > 0.58 + i * 0.075 ? "1" : "0");
    setData(q("confirm"), "on", p > 0.78 ? "1" : "0");
  },
};

const cloud = (dx: Track, t: number): Spec => ({
  x: dx,
  s: [[t, 1], [t + 0.22, 3.4]],
  b: [[t, 0], [t + 0.18, 10]],
  o: [[t + 0.12, 1], [t + 0.24, 0]],
});

const s4: StageSpec = {
  len: STORY_LEN.s4,
  layers: {
    _: { "clip@in": [[0, 0], [1, 80]] },
    out: { s: [[0, 1], [0.3, 1.08], [0.5, 1.6]], cx: [[0, 0.5]], cy: [[0, 0.45], [0.5, 0.6]], o: [[0.52, 1], [0.6, 0]] },
    cl1: cloud([[0, 8], [0.4, -26]], 0.26),
    cl2: cloud([[0, -2], [0.4, -30]], 0.29),
    cl3: cloud([[0, 4], [0.4, -18]], 0.32),
    wing: { y: [[0, 0], [0.12, -1], [0.24, 0.6], [0.3, 0]], x: [[0.28, 0], [0.45, -30]], b: [[0.3, 0], [0.45, 6]], o: [[0.38, 1], [0.46, 0]] },
    cabin: { s: [[0, 1], [0.22, 1.06], [0.44, 5]], cx: [[0, 0.498]], cy: [[0, 0.462]], b: [[0.3, 0], [0.44, 8]], o: [[0.38, 1], [0.45, 0]] },
    // Focus starts on her, then pulls to the man holding her name; the camera walks up to it
    // and she passes out of frame, nearer the lens, faster.
    hall: {
      o: [[0.5, 0], [0.6, 1]],
      s: [[0.5, 1.08], [0.64, 1], [0.76, 1], [0.95, 1.7]],
      // Off-centre toward him: the cover clamp ignores it on wide screens, a phone sees him whole.
      cx: [[0.76, 0.58], [0.95, 0.6]],
      cy: [[0.76, 0.5], [0.95, 0.34]],
    },
    hallbg: { b: [[0.6, 1], [0.66, 2.5]] },
    man: { b: [[0.6, 4], [0.66, 0]], s: [[0.6, 1], [0.95, 1.03]] },
    her: { b: [[0.6, 1.2], [0.66, 5]], x: [[0.55, 3], [0.76, 0], [0.95, -16]], s: [[0.55, 1.04], [0.76, 1], [0.95, 1.12]], o: [[0.86, 1], [0.95, 0]] },
    scrim: { o: [[0, 0.8], [0.32, 0.8], [0.4, 0], [0.62, 0], [0.68, 0.8]] },
    h1: say(0.02, 0.3),
    h2: merge(say(0.66), fadeOut),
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
