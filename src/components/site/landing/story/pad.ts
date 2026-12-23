import places from "./pieces.json";

/**
 * The iPad scene. The desk's last frame, still filling the screen, turns out to be a picture on
 * an iPad: the camera pulls back, the six items fly into the lines of one plan, the plan is
 * confirmed, and the camera dives into its cover picture, which is the next stage itself.
 *
 * Everything is flat and laid out once per screen size; scrolling only sets transforms.
 */

/** Each desk clip's shape, and how much further its extended last frame reaches (CLIPS in scripts/bake-ipad.mjs). */
const CLIPS = {
  wide: { aspect: 16 / 9, extend: [1, 4 / 3] },
  square: { aspect: 1, extend: [4 / 3, 4 / 3] },
  tall: { aspect: 1 / 2, extend: [1.5, 1] },
} as const;
/** The iPad's photograph, measured in its screens. */
const PHOTO = { land: [3.6, 4], port: [2.4, 3.6] } as const;
const BEZEL = 0.115 / 4; // of the long side
const RADIUS = 0.1 / 4;

/** When each thing happens, in the stage's own progress. */
const LAND = 0.18, FLY = 0.26, GAP = 0.05, FLIGHT = 0.12, PRESS = 0.7, TICK = 0.74;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const flag = (el: HTMLElement, key: string, on: boolean) => {
  const v = on ? "1" : "0";
  if (el.dataset[key] !== v) el.dataset[key] = v;
};

type Box = { x: number; y: number; w: number; h: number };
type Layout = { W: number; H: number; pad: Box; cover: Box; K: number; D: number; radius: number; items: { dx: number; dy: number; s: number }[] };

export function createPad(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-st="s3"]')!;
  const q = (s: string) => stage.querySelector<HTMLElement>(s)!;
  const table = q(".pad-table"), pad = q(".pad"), shot = q(".pad-shot"), desk = q(".pad-desk"), view = q(".pad-view");
  const cover = q(".pad-cover"), say = q(".s-say"), confirm = q(".s-confirm");
  const rows = [...stage.querySelectorAll<HTMLElement>(".pad-rows li")];
  const slots = rows.map((r) => r.querySelector<HTMLElement>(".pad-slot")!);
  const imgs = slots.map((s) => s.querySelector("img")!);
  let L: Layout | undefined;

  const place = (el: HTMLElement, x: number, y: number, w: number, h: number) =>
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });

  function layout(): Layout {
    const W = stage.clientWidth, H = stage.clientHeight;
    if (L?.W === W && L.H === H) return L;
    // The same tests as the media queries that pick the pictures.
    const aspect = innerWidth / innerHeight;
    const port = aspect <= 1, name = aspect <= 0.75 ? "tall" : aspect <= 1.3 ? "square" : "wide";

    // The iPad's screen: beside the words, or under them when there is no room.
    const m = Math.min(96, Math.max(24, W * 0.05)), shape = port ? 3 / 4 : 4 / 3;
    let w: number, x: number, y: number;
    if (aspect > 1.3) {
      w = Math.min(W * 0.47, H * 0.78 * shape);
      x = W - m - w * BEZEL - w / 2;
      y = H * 0.53;
    } else {
      const top = say.offsetTop + say.offsetHeight + 28;
      w = Math.min(W * 0.89, (H - top - 48) * shape);
      x = W / 2;
      y = top + (H - top - 24) / 2;
    }
    const h = w / shape, K = Math.max(W / w, H / h), long = Math.max(w, h);
    place(pad, x - w / 2, y - h / 2, w, h);
    pad.style.transformOrigin = `${w / 2 - x}px ${h / 2 - y}px`;
    pad.style.borderRadius = `${long * RADIUS}px`;
    const [pw, ph] = PHOTO[port ? "port" : "land"].map((n, i) => n * (i ? h : w));
    place(table, x - pw / 2, y - ph / 2, pw, ph);
    table.style.transformOrigin = `${pw / 2 - x}px ${ph / 2 - y}px`;

    // The shot is laid out as it first appears, filling the screen, so it starts sharp.
    const SW = w * K, SH = h * K;
    place(shot, 0, 0, SW, SH);
    place(view, (SW - W) / 2, (SH - H) / 2, W, H);
    for (const [k, v] of Object.entries({ W, H, SW, SH })) view.style.setProperty(`--${k}`, `${v}px`);
    const { aspect: ca, extend } = CLIPS[name];
    const cw = Math.max(W, H * ca), dw = cw * extend[0], dh = (cw / ca) * extend[1];
    place(desk, (SW - dw) / 2, (SH - dh) / 2, dw, dh);

    // The cover picture has the shape of the screen, because it becomes the screen.
    cover.style.aspectRatio = `${W} / ${H}`;
    const items = slots.map((slot, i) => {
      const p = places[name][rows[i].dataset.item as keyof (typeof places)["wide"]];
      const iw = (p.w * dw) / K, ih = (p.h * dh) / K;
      const sx = slot.offsetLeft + slot.offsetWidth / 2, sy = slot.offsetTop + slot.offsetHeight / 2;
      place(imgs[i], sx - iw / 2, sy - ih / 2, iw, ih);
      return {
        dx: w / 2 + ((p.x - 0.5) * dw) / K - sx,
        dy: h / 2 + ((p.y - 0.5) * dh) / K - sy,
        s: Math.min(slot.offsetWidth / iw, slot.offsetHeight / ih),
      };
    });
    const c = { x: x - w / 2 + cover.offsetLeft, y: y - h / 2 + cover.offsetTop, w: cover.offsetWidth, h: cover.offsetHeight };
    L = { W, H, pad: { x, y, w, h }, cover: c, K, D: W / c.w, radius: long * RADIUS, items };
    return L;
  }

  /** The camera at zoom s, fixed on the point (px, py), which is mid-screen when s reaches `max`. */
  function look(s: number, max: number, px: number, py: number) {
    const { W, H } = L!, k = (s - 1) / (max - 1 || 1);
    const ax = lerp(px, W / 2, k), ay = lerp(py, H / 2, k);
    const css = `translate(${(ax - px * s).toFixed(2)}px, ${(ay - py * s).toFixed(2)}px) scale(${s.toFixed(5)})`;
    table.style.transform = pad.style.transform = css;
    return { ax, ay };
  }

  return {
    /** Stage 3. `len` is its length in screens; the pull-back starts while the desk is still leaving. */
    draw(p: number, inT: number, outT: number, len: number) {
      const l = layout(), { K, D } = l;
      const track = len - 0.7, from = 0.12, to = 0.7 + LAND * track;
      const back = ease(clamp((inT * 0.7 + p * track - from) / (to - from)));
      const c = l.cover;
      if (outT > 0) look(D ** ease(outT), D, c.x + c.w / 2, c.y + c.h / 2);
      else {
        const s = K ** (1 - back), { ax, ay } = look(s, K, l.pad.x, l.pad.y);
        const SW = l.pad.w * K, SH = l.pad.h * K;
        shot.style.transform = `translate(${(ax - SW / 2).toFixed(2)}px, ${(ay - SH / 2).toFixed(2)}px) scale(${(s / K).toFixed(5)})`;
        shot.style.borderRadius = `${(l.radius * K * clamp(back * 8)).toFixed(1)}px`;
      }
      const gone = clamp((p - LAND - 0.01) / 0.06);
      shot.style.opacity = String(1 - gone);
      shot.style.visibility = gone === 1 ? "hidden" : "";
      pad.style.visibility = gone === 0 ? "hidden" : "";

      rows.forEach((row, i) => {
        const t0 = FLY + i * GAP, t = ease(clamp((p - t0) / FLIGHT)), it = l.items[i];
        // A slight arc: it lifts off the desk before it drops into its line.
        const lift = Math.sin(t * Math.PI) * l.pad.h * 0.06;
        imgs[i].style.transform = `translate(${(it.dx * (1 - t)).toFixed(2)}px, ${(it.dy * (1 - t) - lift).toFixed(2)}px) scale(${lerp(1, it.s, t).toFixed(4)})`;
        flag(row, "on", p > t0 + FLIGHT * 0.92);
        flag(row, "ok", p > TICK + i * 0.018);
      });
      flag(confirm, "press", p > PRESS && p <= TICK);
      flag(confirm, "on", p > TICK);
      flag(pad, "sorted", p > FLY + 0.02);
    },

    /** Stage 4 enters as the plan's cover picture and grows with it; painted unseen just before, while nothing moves. */
    enter(next: HTMLElement, inT: number) {
      if (inT >= 1 || !L) return;
      const c = L.cover, s = L.D ** ease(inT), k = (s - 1) / (L.D - 1 || 1);
      const x = lerp(c.x + c.w / 2, L.W / 2, k), y = lerp(c.y + c.h / 2, L.H / 2, k), size = s / L.D;
      next.style.cssText = `opacity:${Math.max(0.003, clamp(inT * 8)).toFixed(3)};transform-origin:0 0;will-change:transform;border-radius:${(L.radius * 0.6 * L.D * (1 - inT)).toFixed(1)}px;transform:translate(${(x - (L.W * size) / 2).toFixed(2)}px, ${(y - (L.H * size) / 2).toFixed(2)}px) scale(${size.toFixed(5)});`;
    },
  };
}
