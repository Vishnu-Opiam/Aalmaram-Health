# 09 · Build notes (feat/landing-v2, 2026-12-18)

The homepage was rebuilt from scratch on this branch, from 01–05 and the final assets.

## How it is put together

- `src/app/(site)/page.tsx` renders the chapters in order: Hills, Falls, Backwaters, Old port,
  Aalmaram, Three days (paper), Take home (paper), The week, Coast, Art forms, Agencies (paper),
  Questions (paper), Lamplight.
- Chapters: `src/components/site/landing/{day,paper,evening}.tsx`. Copy: `src/content/site/landing.ts`.
  Claims only through `claim()` (`src/content/claims.ts`).
- Motion is CSS only (`src/app/(site)/landing.css`), in three tiers: a still page (base), reveals and
  loops (motion allowed), and scroll timelines that pin and cross the chapters (`@supports
  (animation-timeline: view())`, screens 560px tall or more). No GSAP or Lenis on `/`; the old
  GSAP scenes still run on the other pages (`motion-scenes.ts`, loaded on demand).
- One small client observer (`observer.tsx`) sets the header tone, the time of day, one-shot
  reveals and hides the header button while the page's own is on screen.
- Images: `node scripts/landing-images.mjs "<final assets folder>" [ids…]` writes AVIF + WebP at
  fixed widths to `public/landing/` and `images.json`. The page uses plain `<picture>`.

## Decisions

- Each chapter's height is its own screen + its solo scroll + the cover by the next one. Arriving
  chapters overlap the previous by one screen and hold their stage still while they cross in
  (mist, current, fade, dark, or "under" a paper page).
- The timelines set `view-timeline-inset: 0`: the site's scroll padding for the fixed header
  would otherwise shorten every one of them.
- `<html suppressHydrationWarning>` in the root layout: the homepage marks `<html>` before paint
  (`data-js`, `data-lite`).
- Plate 18 (the lamp-lit stage) is mirrored so its lamp sits beside the performers.
- The Week pins only from 1024px; below that its stories stack on paper.

## Open

- Claims waiting on sources stay hidden (`riversWest`, `kuttanadBelowSea`, `tradingCoast`,
  `healthyResultsLimit`, and the gated numbers). Approving one is a one-line change in `claims.ts`.
- "Refresh", the fifth story of the week, waits on its painting (B1).
- Assets still missing: AAL-04B (the hornbill banking) and AAL-17M (coast, portrait).
- Worth redoing: AAL-19 Kathakali (seated and cut at the waist; 167–198 KB, over the 140 KB
  budget), AAL-23 mural (leaves read as peepal, and the edges do not tile).
- Not yet run: Lighthouse, and a pass with reduced motion turned on in the OS.
