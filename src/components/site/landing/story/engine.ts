/**
 * The "Next year" scroll story (docs/website/landing/12). One sticky world holds seven
 * stages; each stage has a stretch of scroll (its track). Every moving element carries
 * `data-k`, and SPECS give it keyframe tracks on three channels:
 *   p    the stage's own progress, 0..1 over its track up to the exit (it holds at 1 while the exit runs)
 *   @in  the last TR screens before the stage starts (its entrance)
 *   @out the last TR screens of the stage (its exit)
 * A track is [[t, value], ...]; a third item "l" keeps that segment linear, otherwise it eases.
 *
 * Elements are of three kinds, by class:
 *   .fr  a frame: a 3:2 painting box that covers the screen. Props: s (zoom), cx, cy (the
 *        point kept at the centre), o, b. Its children are placed in % of the frame.
 *   .L   a layer inside a frame. Props: x, y (% of the frame), s, r (deg), o, b (blur px).
 *   .cp  copy and interface cards, in screen units. Props: x (vw), y (vh), s, r, o.
 * A stage takes o, clip (circle radius %) and wipe (% revealed from the bottom).
 *
 * Built on the TechDor story engine (D:\Apna\landing\js\story.js), rewritten for React.
 */

export type Track = ([number, number] | [number, number, "l"])[];
export type Spec = Record<string, Track>;
export type StageSpec = { len: number; layers: Record<string, Spec>; hook?: (p: number, ctx: HookCtx) => void };
export type HookCtx = { stage: HTMLElement; inT: number; outT: number; q: (k: string) => HTMLElement | null };

const TR = 0.7;
const ease = (u: number) => u * u * (3 - 2 * u);
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export function at(tr: Track, t: number) {
  if (t <= tr[0][0]) return tr[0][1];
  for (let i = 1; i < tr.length; i++) {
    const b = tr[i];
    if (t <= b[0]) {
      const a = tr[i - 1];
      let u = (t - a[0]) / (b[0] - a[0] || 1);
      if (b[2] !== "l") u = ease(u);
      return a[1] + (b[1] - a[1]) * u;
    }
  }
  return tr[tr.length - 1][1];
}

const MUL = new Set(["s", "o"]);
const DEF: Record<string, number> = { s: 1, o: 1, x: 0, y: 0, r: 0, b: 0, cx: 0.5, cy: 0.5, clip: 150, wipe: 100 };

/** One prop's value from its p, @in and @out tracks (zoom and opacity multiply, the rest add). */
function value(spec: Spec, k: string, p: number, inT: number, outT: number): number | undefined {
  const tp = spec[k], ti = spec[`${k}@in`], to = spec[`${k}@out`];
  if (!tp && !ti && !to) return undefined;
  const d = DEF[k] ?? 0;
  const parts = [tp && at(tp, p), ti && at(ti, inT), to && at(to, outT)].filter((v): v is number => typeof v === "number");
  // Points and reveals are not stacked: the exit wins while it runs, then the entrance, then the stage's own track.
  if (k === "cx" || k === "cy" || k === "clip" || k === "wipe") {
    if (to && outT > 0) return at(to, outT);
    if (ti && inT < 1) return at(ti, inT);
    return tp ? at(tp, p) : d;
  }
  if (MUL.has(k)) return parts.reduce((a, v) => a * v, 1);
  return parts.reduce((a, v) => a + v, 0);
}

type El = { el: HTMLElement; kind: "fr" | "L" | "cp"; spec: Spec; last: string };

export function startStory(root: HTMLElement, SPECS: Record<string, StageSpec>) {
  const world = root.querySelector<HTMLElement>(".story-world")!;
  const stages = [...root.querySelectorAll<HTMLElement>(".st")];
  const coarse = matchMedia("(pointer: coarse)").matches;
  let vw = innerWidth, vh = innerHeight, fw = 0, fh = 0, starts: number[] = [], lens: number[] = [], top = 0, raf = 0;

  const items = stages.map((stage) => {
    const id = stage.dataset.st!;
    const spec = SPECS[id];
    const els: El[] = [...stage.querySelectorAll<HTMLElement>("[data-k]")].map((el) => {
      // Placement written by the markup stays; the engine only adds motion after it.
      el.dataset.base ??= el.getAttribute("style") ?? "";
      return {
      el,
      kind: (el.classList.contains("fr") ? "fr" : el.classList.contains("cp") ? "cp" : "L") as El["kind"],
      spec: spec?.layers[el.dataset.k!] ?? {},
      last: "",
      } as El;
    });
    const q = (k: string) => stage.querySelector<HTMLElement>(`[data-k="${k}"]`);
    return { id, stage, spec, els, q, stageSpec: spec?.layers._ ?? {}, shown: false, near: false };
  });

  function layout() {
    vw = innerWidth;
    vh = innerHeight;
    // The painting box: 3:2, covering the screen.
    fw = Math.max(vw, vh * 1.5);
    fh = fw / 1.5;
    root.style.setProperty("--fw", `${fw}px`);
    root.style.setProperty("--fh", `${fh}px`);
    let acc = 0;
    lens = items.map((it) => (it.spec?.len ?? 300) * vh / 100);
    starts = lens.map((l) => ((acc += l), acc - l));
    // Plus one screen: the pinned world holds the last stage for its whole track, then scrolls away.
    root.style.setProperty("--story-h", `${acc + vh}px`);
    top = root.getBoundingClientRect().top + scrollY;
    for (const it of items) for (const e of it.els) e.last = "";
    frame();
  }

  function apply(e: El, p: number, inT: number, outT: number) {
    const v = (k: string) => value(e.spec, k, p, inT, outT);
    const o = v("o"), b = coarse ? undefined : v("b");
    let css = "";
    if (e.kind === "fr") {
      const s = v("s") ?? 1, cx = v("cx") ?? 0.5, cy = v("cy") ?? 0.5;
      const W = fw * s, H = fh * s;
      let tx = vw / 2 - cx * W, ty = vh / 2 - cy * H;
      // Keep the painting covering the screen unless it has been shrunk on purpose.
      if (W >= vw) tx = clamp(tx, vw - W, 0);
      if (H >= vh) ty = clamp(ty, vh - H, 0);
      css = `translate:${tx.toFixed(1)}px ${ty.toFixed(1)}px;scale:${s.toFixed(4)};`;
    } else {
      const x = v("x"), y = v("y"), s = v("s"), r = v("r");
      const ux = e.kind === "cp" ? vw / 100 : fw / 100, uy = e.kind === "cp" ? vh / 100 : fh / 100;
      if (x !== undefined || y !== undefined) css += `translate:${((x ?? 0) * ux).toFixed(1)}px ${((y ?? 0) * uy).toFixed(1)}px;`;
      if (s !== undefined) css += `scale:${s.toFixed(4)};`;
      if (r !== undefined) css += `rotate:${r.toFixed(2)}deg;`;
    }
    if (o !== undefined) css += `opacity:${clamp(o).toFixed(3)};visibility:${o <= 0.002 ? "hidden" : "visible"};`;
    if (b !== undefined) css += `filter:${b > 0.05 ? `blur(${b.toFixed(2)}px)` : "none"};`;
    if (css !== e.last) {
      e.last = css;
      e.el.style.cssText = (e.el.dataset.base ? `${e.el.dataset.base};` : "") + css;
    }
  }

  function frame() {
    raf = 0;
    const y = scrollY - top;
    items.forEach((it, i) => {
      const s0 = starts[i], len = lens[i];
      const live = y >= s0 - TR * vh && y < s0 + len;
      // Stages one ahead load their pictures early; the rest stay out of the page.
      const near = y >= s0 - 2.5 * vh && y < s0 + len + vh;
      if (near !== it.near) {
        it.near = near;
        it.stage.classList.toggle("st-near", near);
      }
      if (live !== it.shown) {
        it.shown = live;
        it.stage.classList.toggle("st-live", live);
      }
      if (!live) return;
      const p = clamp((y - s0) / (len - TR * vh));
      const inT = clamp((y - (s0 - TR * vh)) / (TR * vh));
      const outT = clamp((y - (s0 + len - TR * vh)) / (TR * vh));
      const ss = it.stageSpec;
      const so = value(ss, "o", p, inT, outT), clip = value(ss, "clip", p, inT, outT), wipe = value(ss, "wipe", p, inT, outT);
      let css = "";
      if (so !== undefined) css += `opacity:${clamp(so).toFixed(3)};`;
      if (clip !== undefined && clip < 149) css += `clip-path:circle(${clip.toFixed(2)}% at 50% 50%);`;
      if (wipe !== undefined && wipe < 99.9) css += `clip-path:inset(${(100 - wipe).toFixed(2)}% 0 0 0);`;
      it.stage.style.cssText = css;
      for (const e of it.els) apply(e, p, inT, outT);
      it.spec?.hook?.(p, { stage: it.stage, inT, outT, q: it.q });
    });
  }

  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(() => layout());
  ro.observe(document.documentElement);
  addEventListener("scroll", onScroll, { passive: true });
  root.classList.add("story-on");
  world.dataset.ready = "";
  layout();
  return () => {
    removeEventListener("scroll", onScroll);
    ro.disconnect();
    cancelAnimationFrame(raf);
    root.classList.remove("story-on");
  };
}
