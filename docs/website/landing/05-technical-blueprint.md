# Aal Care landing page · 05 · Technical implementation blueprint

Status: draft v2 for review, 18 December 2026. Not committed. Nothing is built yet.

**Principle: the page is HTML and CSS that happens to move.** Every chapter is server-rendered and complete without JavaScript. Motion is CSS, mostly scroll-driven on the compositor. About 1 KB of client JavaScript does four things: it observes chapters, detects lite mode, steps the header button aside, and fires the one-shot guide flights.

## 1. Where it lives (existing architecture, minimal change)

| Piece | Location | Change |
|---|---|---|
| Page | `src/app/(site)/page.tsx` | Rewritten as a list of chapter components. Still a Server Component with `revalidate = 300` and the same three loaders (`loadSitePackage`, `loadSiteTestimonials`, `loadSiteTrust`) |
| Chapters | `src/components/site/landing/` | One server component per chapter: `hills.tsx`, `falls.tsx`, `backwaters.tsx`, `old-port.tsx`, `aalmaram.tsx`, `three-days.tsx`, `take-home.tsx`, `the-week.tsx`, `coast.tsx`, `art-forms.tsx`, `agencies-band.tsx`, `lamplight.tsx`. Shared: `chapter.tsx` (sticky frame and layers), `leaf-edge.tsx`, `guide.tsx` (a hornbill flight) |
| Copy | `src/content/site/home.ts` | Replaced with the storyboard copy. Claims are read only through `claim()` |
| Claims | `src/content/claims.ts` | New entries, each `hidden` until sourced: `riversWest`, `kuttanadBelowSea`, `tradingCoast`, `healthyResultsLimit`, `ukTimeComparison`, `partnerCount`, `founders` |
| Styles | `src/app/(site)/landing.css`, imported by the page only | Chapter, layer and motion CSS. New colour tokens go in the site's `@theme` in `globals.css` |
| Client script | `src/components/site/landing/chapter-observer.tsx` (`"use client"`) | One IntersectionObserver for `[data-chapter]`, `[data-reveal]`, `[data-cta]` and `[data-guide]`. It sets `data-live` and `data-in`, and the header's `data-cta-visible` |
| Lite mode | Inline `<script>` in the page head (about 200 bytes) | Sets `html[data-lite]` before first paint |
| Images | `src/app/(site)/landing-images/` (static imports) | Web masters, served through Next's image optimiser (§5) |
| Tests | `tests/unit/copy-guard.test.ts` (unchanged, must pass); new `tests/e2e/landing.spec.ts`; a unit test that every new claim renders nothing while hidden | §10 |

**Keep the shared site motion off this page.** `SiteMotion` (GSAP, ScrollTrigger, SplitText, Lenis) is mounted in `(site)/layout.tsx`, so today it loads on the homepage. The fix is one small edit:
- import GSAP and Lenis lazily inside its effect (`await import("gsap")`)
- return early when `pathname === "/"`

The other pages keep their motion, and the homepage ships none of it.

## 2. Which animations use CSS, and which need JavaScript

| Kind | Technique | Examples (IDs from 03) |
|---|---|---|
| Camera moves, parallax, crossfades, masks, ships on the horizon, story steps, the time of day | CSS scroll-driven animations (`view()`, `scroll(root)`, `animation-range`) inside `@supports (animation-timeline: view())` | M-K*-*, M-T*, M-TIME, M-NAV-2 |
| Ambient loops | CSS `@keyframes`, played and paused through `[data-live]` | M-AMB-* |
| One-shot reveals and guide flights | CSS transitions and keyframes on `[data-in]`, set once by the observer | M-TXT-*, M-GUIDE-*, M-K5-2, M-T78 flame |
| Header behaviour | The existing passive scroll listener (refactored to write a data attribute), plus the observer | M-NAV-1, M-NAV-3 |
| Counting the two prices | Ten `setTimeout` steps on `[data-in]`, skipped for reduced motion | M-K5-3 |
| FAQ | Native `details`, `interpolate-size`, `::details-content` | M-FAQ |

**Sticky chapters** use:
- a frame: `position: sticky; top: 0; height: 100svh`
- a section whose height sets the scroll length, for example `min-height: 400svh` for K8

The section is the view timeline (`view-timeline: --k8`), and layers animate against `--k8` with `animation-range: contain 0% contain 100%`. Heights use `svh` so the mobile address bar never causes layout.

**Without scroll-timeline support** (check caniuse at build: Chromium yes, Safari 26 yes, verify Firefox), the `@supports` block is skipped:
- Chapters still pin.
- Each shows its main plate and text in the final composition.
- Multi-step chapters (K4 ships, K6 stories, K8 beats) show their **first** step's image, with all of their text visible as a list.
- One-shot reveals and guide flights still work.
- M-TIME is hidden.

There is no polyfill.

**Text masks without SplitText.** Headlines are authored as lines in the content file, with a separate mobile set where the break differs. Each line is a span in an `overflow: clip` wrapper. No runtime splitting, no layout reads.

## 3. Is GSAP justified here?

**No, not on this page.**
- Every motion in 03 is `transform`, `opacity`, `clip-path` or `mask-position` along a scroll range or a fixed time.
- CSS scroll timelines run that off the main thread. ScrollTrigger runs it on the main thread, with layout reads on refresh.
- GSAP + ScrollTrigger + SplitText + Lenis is about 70 KB of gzipped JavaScript to parse on a cheap phone.
- Lenis's scroll hijacking delays scroll feedback, risks INP, and fights Android momentum.

GSAP stays installed for the other pages. If a later need goes beyond CSS, the Web Animations API (built in) comes before GSAP.

## 4. Chapter layering

Each chapter renders, bottom to top:
1. the plate (`<picture>`)
2. midground and characters
3. light overlays (opacity-only `div`s)
4. foreground
5. text

All layers are absolutely positioned in the sticky frame, and every image layer has `contain: paint`.

- **`will-change: transform`** is set only through `[data-live]`, so at most two chapters hold GPU layers at once.
- **Chapters beyond the next one** use `content-visibility: auto` with `contain-intrinsic-size: auto 100svh`.
- **Layer budget per chapter:** plate, midground, one light overlay, foreground, plus up to two small ambient or character layers. In lite mode: the plate and the foreground only. K8 holds at most two performers in memory (the current beat and the next).

## 5. Image and video loading

**No video.** Every motion is layered stills.

**Pipeline:**
1. Delivered PNG masters are reduced once by me to web masters: JPEG q90 for plates; PNG for alpha layers; capped at 2880 px wide.
2. They are statically imported from `src/app/(site)/landing-images/`, which gives width, height and `blurDataURL`.
3. Next's optimiser serves AVIF, then WebP, both with alpha.
4. Add to `next.config.ts`: `images.formats: ["image/avif", "image/webp"]`, plus `images.qualities` if non-default qualities are used.

No new dependency.

**Art direction:** separate portrait plates for phones via `getImageProps` and `<picture>` with `<source media="(orientation: portrait)">`, so a phone never downloads a landscape plate.

**Priorities:**

| Asset | Loading |
|---|---|
| K1 plate (the LCP) | `priority`, no fade-in |
| K1 mist and foreground | Eager, `fetchpriority="low"` |
| The first hornbill | Lazy, decoded after load |
| Every later chapter | `loading="lazy"`. The observer adds `<link rel="preload">` for the next chapter's plate when the current one is 50% scrolled |
| Multi-step chapters | Preload one step ahead |

**Byte budgets (measured on the built page):**

| | Mobile (360 × 800, DPR 2) | Desktop (1440 × 900) |
|---|---|---|
| Hero plate | ≤ 90 KB AVIF | ≤ 180 KB |
| First screen total (plate, mist, foreground, fonts, CSS, JS) | ≤ 320 KB | ≤ 520 KB |
| Any other plate | ≤ 120 KB | ≤ 220 KB |
| A performer layer | ≤ 80 KB | ≤ 140 KB |
| Other transparent layers | ≤ 50 KB | ≤ 100 KB |
| Whole page after a full scroll | ≤ 2.8 MB | ≤ 4.5 MB |
| Page JavaScript beyond the Next runtime | ≤ 5 KB | same |

**Painted images cost more bytes.** Brushwork is fine detail, and fine detail compresses worse than smooth surfaces. Two consequences:
- The first real plates get measured against these budgets before more are processed. If they overshoot, plate quality drops a step before any budget moves.
- Desktop plates keep 2880 px, so the strokes stay visible up close on large screens. Phones get the painting's overall effect, which is the point at that size.

**Exact `sizes`:**
- plates: `100vw`
- K6 places: `(min-width: 1024px) 44vw, 100vw`
- performers: `(min-width: 1024px) 45vw, 90vw`
- ships: `(min-width: 1024px) 18vw, 30vw`

## 6. Fonts

- **Newsreader** via `next/font/google`: self-hosted at build, Latin subset, `axes: ["opsz"]`, roman and italic, `display: "swap"`. Preload only the roman.
- **General Sans** 400 and 500 via `next/font/local`, as today.
- `next/font`'s automatic `size-adjust` fallback keeps CLS at zero.
- Gambarino is not loaded on this page (unless A2 keeps it).

## 7. Responsive behaviour

| Width | Behaviour |
|---|---|
| < 768 px | Portrait plates. Shorter pins (02). K6 stacks. K8 performers centred with the text beneath. Mural curtain is a vertical wipe. M-TIME hidden |
| 768 to 1023 px | Landscape plates with per-plate focus points (`object-position`). All pins. M-TIME hidden |
| ≥ 1024 px | Everything in 03 |
| Height < 560 px (phones held sideways) | Pinning off; chapters stack as in reduced motion |

Text-over-plate safe areas are per-plate CSS variables, checked at 360, 768, 1024, 1440 and 1920 px.

## 8. Low-end mobile strategy

- **No main-thread animation on scroll.** With scroll timelines it runs on the compositor. Without them, nothing animates on scroll at all.
- **Lite mode** (`saveData` or `deviceMemory ≤ 4`), decided once at load:
  - two layers per chapter
  - no blend modes
  - no ships, spray or ripple
  - one pose per performer
  - only the resting hornbills
- **About 500 DOM elements in total.**
- **No React work during scroll.** Only `chapter-observer` hydrates.
- **GPU memory:** two live chapters at most; plates capped at 2880 px.
- **Network:** one-chapter look-ahead; first screen under 320 KB on mobile.

## 9. Accessibility

- **Semantics:**
  - one `h1` (K1), `h2` per chapter, `h3` for art forms, stories and answers
  - each chapter is a `section` with `aria-labelledby`
  - plates and layers are decorative (`alt=""`); every piece of information lives in text
- **Reading order** follows the DOM. In multi-step chapters all steps' text is in the DOM in order. Steps not currently shown are visually faded, not removed, so screen readers and keyboard users get every story, ship and art form.
- **Reduced motion and no JavaScript** give a complete, still page (03).
- **Contrast** is checked on the final crops; `scrim` is used where a crop falls below 4.5 : 1. The night chapters use `night-ink` on near-black lamp-lit plates.
- **Targets and type:** controls are at least 48 × 48 px. Body is 18 to 19 px. Nothing is under 15 px.
- **Focus:** always visible. The header never hides with focus inside it. A hidden header button is `visibility: hidden`, so it is never focusable.
- **Zoom:** works to 400%. At high zoom, the height rule turns pinning off.
- **Language:** `lang="en-GB"`. Malayalam words (Aalmaram, Kathakali, Kalaripayattu, Mohiniyattam, kalivilakku) are part of the English copy, as is normal in English writing about Kerala.

## 10. Performance monitoring

No analytics and no cookies beyond sign-in, so measurement is lab and device testing only. Results go into PROGRESS.md for every chapter merged.

| What | How | Pass |
|---|---|---|
| Lighthouse mobile | `next build && next start`, mobile preset (Moto G Power, 4× CPU, slow 4G), median of 5 | Performance ≥ 90, LCP < 2.5 s, CLS < 0.1, TBT < 200 ms |
| Lighthouse desktop | Desktop preset, median of 5 | ≥ 95 |
| Real low-end Android | Chrome remote debugging on a budget Android phone over USB: Performance panel while scrolling the whole page | No long tasks over 50 ms while scrolling; steady frames through each pinned chapter; INP < 200 ms on the menu, FAQ and button |
| Throttled DevTools | 6× CPU, Fast 4G, cache off | First screen readable < 2.5 s; no shift on font load |
| Bundle | `next build` output for `/` | ≤ 5 KB page JavaScript; no GSAP or Lenis in `/`'s chunks |
| Bytes | Network panel after a full scroll | Within §5 |
| Reduced motion, no JavaScript, lite mode | Playwright in each mode | All copy, buttons, trust strip, FAQ, every story, ship caption and art form present in the DOM and reachable |
| One call to action per screen | Playwright: scroll in 50 svh steps, count visible `[data-cta]` plus the header button | Never more than 1 |
| Copy and claims | Copy guard; the new hidden-claims unit test | Green |

Optional, development only: `useReportWebVitals` logging to the console. Nothing is ever sent.

## 11. Build order (once assets arrive)

1. Tokens, fonts, the `chapter` wrapper, the observer, the leaf-edge mask, lite mode, and the `SiteMotion` lazy-load change.
2. K1 end to end, with Lighthouse and the phone check. It is the reference for every other chapter.
3. K2 and K3, then K4.
4. K5a, K5b, K5c (the information heart).
5. K6, K7, then K8 (performers).
6. K9, K10, K11, and the footer.
7. The guide flights, M-TIME and M-NAV-3.
8. Full e2e, the phone pass, and a PR.

The work happens on a branch from `origin/feat/portal-experience` (for example `feat/landing-hills-to-sea`). That branch deploys production, so the PR is for you and Nivedith to merge.
