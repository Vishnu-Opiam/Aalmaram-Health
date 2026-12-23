"use client";

import { useEffect, useRef } from "react";
import "./journey.css";

type Clip = "arrivals" | "mornings" | "home" | "invitation";
const seeks = new WeakMap<HTMLElement, (progress: number) => void>();

export function scrubJourney(stage: HTMLElement, progress: number) {
  seeks.get(stage)?.(Math.max(0, Math.min(1, progress)));
}

export function Journey({ clip }: { clip: Clip }) {
  const ref = useRef<HTMLVideoElement>(null);
  const base = "/landing/journey/" + clip;

  useEffect(() => {
    const video = ref.current!;
    const stage = video.closest<HTMLElement>(".st");
    if (!document.documentElement.hasAttribute("data-story") || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const load = () => {
      if (!video.hasAttribute("src")) video.src = base + ".mp4";
    };

    // The invitation is a separate chapter after the FAQs. Let its camera
    // settle at the end without looping or resetting when the reader pauses.
    if (!stage) {
      const faq = document.getElementById("faq");
      // The FAQ slides above this sticky chapter. Intersection alone counts
      // the video as visible for a full screen before it is uncovered.
      const reveal = () => {
        if (faq && faq.getBoundingClientRect().bottom > video.clientHeight * 0.35) return;
        window.removeEventListener("scroll", reveal);
        if (!video.ended) void video.play().catch(() => {});
      };
      const view = new IntersectionObserver(([entry]) => {
        window.removeEventListener("scroll", reveal);
        if (entry.intersectionRatio < 0.3) return video.pause();
        load();
        window.addEventListener("scroll", reveal, { passive: true });
        reveal();
      }, { threshold: 0.3 });
      view.observe(video);
      return () => {
        view.disconnect();
        window.removeEventListener("scroll", reveal);
        video.pause();
      };
    }

    let target = 0;
    function seek() {
      if (!video.duration || video.seeking) return;
      const time = target * (video.duration - 1 / 60);
      if (Math.abs(time - video.currentTime) > 1 / 120) video.currentTime = time;
    }
    // Coalesce seeks while decoding, including reverse scroll. Load when
    // the existing engine warms this stage, before the first visible frame.
    const warm = () => { if (stage.classList.contains("st-near")) load(); };
    const observer = new MutationObserver(warm);
    observer.observe(stage, { attributes: true, attributeFilter: ["class"] });
    video.addEventListener("loadedmetadata", seek);
    video.addEventListener("seeked", seek);
    seeks.set(stage, (p) => { target = p; seek(); });
    warm();
    return () => {
      observer.disconnect();
      seeks.delete(stage);
      video.removeEventListener("loadedmetadata", seek);
      video.removeEventListener("seeked", seek);
    };
  }, [base]);

  return (
    <video ref={ref} className={"journey journey-" + clip} data-k={clip === "arrivals" ? "hall" : undefined}
      aria-hidden="true" muted playsInline preload="auto" poster={base + ".webp"} />
  );
}
