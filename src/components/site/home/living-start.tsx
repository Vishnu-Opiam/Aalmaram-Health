"use client";

import { useEffect } from "react";

/** Loads the moving water after the page is ready, and only for people who have not asked for less motion. */
export function LivingStart() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop: (() => void) | undefined;
    let gone = false;
    const go = () => void import("./living").then((m) => { if (!gone) stop = m.startLiving(); });
    if (document.readyState === "complete" || "arrive" in document.documentElement.dataset) go();
    else addEventListener("load", go, { once: true });
    return () => {
      gone = true;
      removeEventListener("load", go);
      stop?.();
    };
  }, []);
  return null;
}
