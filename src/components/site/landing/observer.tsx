"use client";

import { useEffect } from "react";
import { startWater } from "./water";

/**
 * The homepage's only client code (05 §1). Scroll-linked motion is CSS; this
 * just tells the CSS what is on screen, without touching layout or React state:
 * - `data-live` on a chapter while it is on screen (ambient loops run, layers get GPU hints)
 * - `data-in` once on a reveal block or a guide flight when it first comes into view
 * - `data-tone` and the time of day on <html> for the chapter at the middle of the screen
 * - `data-cta-visible` on <html> while an in-page button is on screen, so the header's steps aside
 */
export function LandingObserver() {
  useEffect(() => {
    const root = document.documentElement;
    const chapters = [...document.querySelectorAll<HTMLElement>("[data-chapter]")];
    const time = document.querySelector<HTMLElement>("[data-time-now]");

    const live = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-live", e.isIntersecting);
    });

    // The chapter under the middle of the screen. Crossings are the only moments the answer can change.
    const atMiddle = new Set<HTMLElement>();
    const middle = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) atMiddle.add(e.target as HTMLElement);
          else atMiddle.delete(e.target as HTMLElement);
        }
        // What is painted on top wins: a paper page over a scene waiting underneath it.
        const onTop = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest<HTMLElement>("[data-chapter]");
        const current = onTop ?? chapters.filter((c) => atMiddle.has(c)).at(-1);
        if (!current) return;
        root.dataset.tone = current.dataset.tone ?? "day";
        const t = current.dataset.time;
        if (time && t && time.dataset.timeNow !== t) {
          time.dataset.timeNow = t;
          time.dataset.turn = time.dataset.turn === "a" ? "b" : "a";
          time.textContent = t;
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );

    const once = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          once.unobserve(e.target);
        }
      },
      { threshold: 0.15 },
    );

    const buttons = new Set<Element>();
    const cta = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) buttons.add(e.target);
          else buttons.delete(e.target);
        }
        root.toggleAttribute("data-cta-visible", buttons.size > 0);
      },
      { threshold: 0.5 },
    );

    chapters.forEach((c) => {
      live.observe(c);
      middle.observe(c);
    });
    document.querySelectorAll("[data-reveal], [data-guide]").forEach((el) => once.observe(el));
    document.querySelectorAll("[data-cta]").forEach((el) => cta.observe(el));

    // Moving water: only with motion allowed, not in lite mode, and only while it is on screen.
    const runs = new Map<Element, (on: boolean) => void>();
    const water = new IntersectionObserver((entries) => {
      for (const e of entries) runs.get(e.target)?.(e.isIntersecting);
    });
    if (matchMedia("(prefers-reduced-motion: no-preference)").matches && !root.hasAttribute("data-lite")) {
      document.querySelectorAll<HTMLCanvasElement>("canvas[data-water]").forEach((canvas) => {
        const img = canvas.parentElement?.querySelector<HTMLImageElement>("picture img");
        if (!img) return;
        const begin = () => {
          img.decode().then(
            () => {
              runs.set(canvas, startWater(canvas, img));
              water.observe(canvas);
            },
            () => {},
          );
        };
        if (img.complete) begin();
        else img.addEventListener("load", begin, { once: true });
      });
    }

    return () => {
      [live, middle, once, cta, water].forEach((o) => o.disconnect());
      runs.forEach((run) => run(false));
      root.removeAttribute("data-tone");
      root.removeAttribute("data-cta-visible");
    };
  }, []);

  return null;
}
