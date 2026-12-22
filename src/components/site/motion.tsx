"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The site's GSAP motion (see motion-scenes.ts), loaded only when a page needs it.
 * The animated experience moves with CSS scroll timelines instead, so it never downloads
 * GSAP, ScrollTrigger, SplitText or Lenis (docs/website/landing/05 §1).
 */
export function SiteMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname === "/experience") return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("./motion-scenes").then(({ startSiteMotion }) => {
      if (!cancelled) stop = startSiteMotion();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [pathname]);

  return null;
}
