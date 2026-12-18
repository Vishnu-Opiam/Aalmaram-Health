# Aal Care landing page · 03 · Animation specification

Status: draft v2 for review, 18 December 2026. Not committed.

## Ground rules (apply to every row)

- **Compositor-only properties.** Animate only `transform` and `opacity`, plus (sparingly, on bounded elements) `clip-path` and `mask-position`. Never animate layout properties, `filter: blur` on large layers, `box-shadow`, or `background-color` on full-screen elements.
- **Scroll-driven means CSS.** Use `animation-timeline: view()` / `scroll()` inside `@supports (animation-timeline: view())`, which runs off the main thread. Where unsupported, layers sit in their finished composition (no polyfill). Check browser support on caniuse at build time.
- **Time-driven means CSS `@keyframes`.** They are played and paused by one shared IntersectionObserver that sets `data-live` on a chapter. Ambient loops run only while their chapter is at least 10% visible.
- **One-shot reveals** are CSS transitions on `data-in`, set once by the observer. They never replay on scroll back.
- **No `requestAnimationFrame`.**
- **Reduced motion:**
  - all scroll-driven and ambient motion is removed
  - reveals are instant
  - nothing pins
  - each chapter shows its main plate and text
  - the guide bird appears only where it rests (K5a, K11)
- **Lite mode** (`html[data-lite]`: `saveData`, or `deviceMemory <= 4`):
  - keeps the plate and one foreground layer per chapter
  - drops the mist layer's drift, the ships and the second performer pose
  - drops blend modes
  - keeps all text reveals
- **Easing tokens:**
  - `--ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1)` for arrivals
  - `--ease-in-out-film: cubic-bezier(0.65, 0, 0.35, 1)` for timed camera-like moves
  - `linear` whenever scroll drives (scroll is the easing)
- **Parallax ratios:** plate 1.0, midground 0.85, foreground 0.6. Maximum travel for any layer is 12% of viewport height per chapter.
- **Direction rule:** every transition moves the eye west (right to left), down or outward to the horizon, following the water.

Ranges use the CSS view-timeline vocabulary: `contain 0% 100%` is a sticky chapter's pinned stretch; `entry` and `exit` are its first and last viewport heights.

## Global

| ID | Trigger | What moves | How | Duration / range | Easing | Driver | Mobile | Performance |
|---|---|---|---|---|---|---|---|---|
| M-NAV-1 Header shows on scroll up | Scroll direction | Header | `translateY(-100%)` reading down past 400 px; back on scroll up or focus inside | 320 ms | ease-out-soft | Time (one passive listener writing a data attribute) | Same | No React re-render per scroll |
| M-NAV-2 Header backing | Leaving K1; entering night chapters | Header backing layer | Opacity 0 to 0.94; a `ground` backing by day, a `night` backing in K8 and K11 | K1 `exit 0% 30%` | linear | Scroll | Same | Opacity only |
| M-NAV-3 Header button steps aside | An in-page button at least 50% visible | Header "Book a free conversation" | Opacity 0, then `visibility: hidden` | 240 ms | ease-out-soft | IntersectionObserver | Same | Keeps one call to action per screen |
| M-TIME Time of day | Page scroll | A column of times (06:10, 08:00, 10:30, 13:00, 15:00, 16:30, 18:00, 19:30, 21:00) inside a one-line mask in the left margin | `translateY` keyed to each chapter's start | `scroll(root)` | stepped, with a short crossfade | Scroll | Hidden below 1024 px | One small layer; hidden without scroll timelines |
| M-TXT-1 Headline lift | Headline 15% in view | Each line | Lines authored per breakpoint, each in an `overflow: clip` span: `translateY(105%)` to 0, 90 ms stagger | 900 ms | ease-out-soft | Time, once | Same | No runtime text splitting |
| M-TXT-2 Text fade-up | Block 10% in view | Paragraphs, lists, buttons, captions | Opacity 0 to 1, `translateY(14px)` to 0, 60 ms stagger | 700 ms | ease-out-soft | Time, once | Same | |
| M-BTN / M-LINK | Pointer | Button, links | Button: `laterite-deep`, arrow +3 px, press scale 0.98. Links: underline offset 6 to 9 px, colour to `laterite` | 200 ms | ease-out-soft | Time | Press only | |

## The guide: the great hornbill

The hornbill is not one continuous fixed element (that would fight every chapter's composition). It is a **short flight at each seam**: one image layer per appearance, fired once when that seam is crossed, then gone. Poses (04): **A** gliding, **B** wings raised mid-beat, **C** perched.

| ID | Where | What | How | Duration | Easing | Mobile |
|---|---|---|---|---|---|---|
| M-GUIDE-1 | K1, 2 s after load | Pose A emerges from the mist, crossing from right to lower left | Opacity 0 to 1 over the first 400 ms (out of the mist), `translate` along a shallow arc, scale 0.7 to 1.0 (coming toward us), then out of frame | 3.2 s | ease-in-out-film | Same, smaller |
| M-GUIDE-2 | K2 to K3 seam | Pose B then A, crossing right to left at the seam | Pose swap at 40% (a wing beat), translate across | 1.6 s | ease-in-out-film | Same |
| M-GUIDE-3 | K3, 60% of the pin | The kingfisher (not the hornbill) leaves its stake | Perched to flight pose swap, translate up-left out of frame | 900 ms | ease-in-out-film | Same |
| M-GUIDE-4 | K5a, as the pin begins | Pose A glides in and is replaced by pose C on a high branch | Translate in and settle; an instant swap A to C at landing, with a 3 px settle bounce | 1.8 s | ease-out-soft | Same |
| M-GUIDE-5 | K5c to K6 seam | Pose B leaves the branch, right to left | Translate out | 1.2 s | ease-in-out-film | Same |
| M-GUIDE-6 | K7, mid-pin | Pose A tiny, crossing the sun | Translate across the sun disc on a level line | 2.4 s | linear | Same |
| M-GUIDE-7 | K11 enter | Pose C (night grade) on a low branch at the edge of the lamplight | Fade in, then a 2 px vertical settle | 1 s | ease-out-soft | Same |

**Performance:** each appearance is one AVIF under 30 KB, lazy-loaded one chapter ahead. All are dropped in lite mode except M-GUIDE-4 and M-GUIDE-7 (static, resting).

## Chapters

| ID | Trigger | What moves | How | Duration / range | Easing | Driver | Mobile | Performance |
|---|---|---|---|---|---|---|---|---|
| M-K1-1 Dawn on load | Hero plate painted | `light` overlay (pale dawn wash) | Opacity 0.35 to 0 | 1800 ms, starting 100 ms after load | ease-in-out-film | Time, once | Same | The plate is the LCP and is visible from the first frame |
| M-K1-2 Push-in | K1 pinned | Plate | Scale 1.00 to 1.05 | `contain 0% 100%` | linear | Scroll | Same | `will-change` only while live |
| M-AMB-MIST Mist drift | K1 live | Mist layer (AAL-02) | `translateX(0)` to `-3%`, 24 s loop, alternate | 24 s | ease-in-out | Time | Same | One layer |
| M-K1-3 Mist thins, tea passes | K1 pinned | Mist opacity 1 to 0.5; foreground tea (AAL-03) `translateY(0)` to `12svh` | | `contain 0% 100%` | linear | Scroll | Same | |
| M-K1-4 Hero text leaves | K1 last third | Text block | `translateY(-40px)`, opacity to 0 | `contain 66% 100%` | linear | Scroll | Same | |
| M-T12 Down through the mist | K1 exit to K2 entry | `mist` overlay; the plates | Mist overlay opacity 0 to 1 (white-out) while the K1 plate scales 1.05 to 1.15; K2 plate opacity 0 to 1 beneath; then the mist overlay clears with a top-to-bottom `mask-position` gradient | K1 `exit 0% 60%`, K2 `entry 40% 100%` | linear | Scroll | Same | One overlay div; a mask gradient, no image |
| M-K2-1 Descend with the water | K2 pinned | Falls plate (overscanned 1.12× tall) | `translateY(0)` to `-10%` | `contain 0% 100%` | linear | Scroll | Same | |
| M-K2-2 Vines pass | K2 pinned | Spice vines (AAL-07) | `translateY(0)` to `-14svh` | `contain` | linear | Scroll | Top edge only | |
| M-AMB-SPRAY Spray shimmer | K2 live | A soft spray layer cut from the plate's spray zone (derived, not generated) | Opacity 0.6 to 1, 3 s loop | 3 s | ease-in-out | Time | Same | Small bounded layer; off in lite mode |
| M-T23 Along the current | K2 exit | Soft-edged mask on the K3 chapter | `mask-position-x` 100% to 0% (K3 slides in from the right, moving left, west) | K3 `entry 0% 100%` | linear | Scroll | Same | |
| M-K3-1 Boat drift | K3 pinned | Boat layer (AAL-08b) | `translateX(0)` to `-6vw` | `contain` | linear | Scroll | Same | |
| M-AMB-RIPPLE Reflection | K3 live | A reflection strip (derived from the plate's lower third) | `translateX` ±2 px, 12 s loop | 12 s | ease-in-out | Time | Same | Off in lite mode |
| M-T34 To Kochi | K3 exit | K4 plate fades in over the K3 plate; warm `light` overlay 0 to 0.2 and back | The horizon lines of both plates are composed at the same height (an asset rule), so the water line never breaks | K3 `exit 0% 100%` | linear | Scroll | Same | |
| M-K4-1 Ships of the eras | K4 pinned, five steps | AAL-11a to e on the horizon; captions | Each ship `translateX(+20vw)` to `-60vw` across its step, opacity 0 to 1 to 0 at its ends; its caption crossfades in the middle 60% of the step | Each `contain 20n% to 20n+20%` | linear | Scroll | Five quicker steps, ships on the upper horizon | Only the current and next ship are decoded. Lite mode: the ships are omitted and the five captions show as a list |
| M-T45 Into the shade | K4 exit | A foreground leaf layer (AAL-13, cropped) scales in from the left edge; a green-shade overlay 0 to 0.3; K5a plate fades in | | K4 `exit 0% 100%` | linear | Scroll | Same | |
| M-K5a-1 Under the canopy | K5a pinned | Plate scale 1.00 to 1.08; roots left `translateX(-8%)`, right `+8%` | The roots part as we walk between them | `contain` | linear | Scroll | 4% parting | |
| M-AMB-1 Leaves breathing | K5a, K6 live | Leaf clusters on the root layers | `rotate` ±1.2° about the stem, plus `translateX(4px)`; 7 s, alternate | 7 s | ease-in-out | Time | Same | Paused off-screen |
| M-T5b Shade to paper | K5a exit | Leaf-edge mask (AAL-24) on K5b's top | `mask-position-y` 100% to 0% | K5b `entry` | linear | Scroll | Same | One shared SVG mask under 3 KB |
| M-K5-1 Root timeline grows | K5b scroll | 2 px line | `scaleY(0)` to 1 from the top | K5b `cover 10% 80%` | linear | Scroll | Same | |
| M-K5-2 3 + 4 bar | Bar 30% in view | Seven blocks | `scaleX(0)` to 1 from the left, 70 ms stagger; the words are always in the HTML | 600 ms each | ease-out-soft | Time, once | Two rows | |
| M-K5-3 Two numbers | Numbers in view (only if shown) | Numerals | Ten `setTimeout` steps to the final value, which is server-rendered | 1200 ms | stepped | Time, once | Same | Skipped for reduced motion |
| M-T56 Back out into Kerala | K5c exit | Leaf-edge mask on K5c's bottom slides up, uncovering K6 | | K5c `exit` | linear | Scroll | Same | |
| M-K6-1 Stories through the roots | K6 pinned, five steps | Places in the central gap; story text | Incoming `clip-path: inset(100% 0 0 0)` to `inset(0)`; outgoing scale 1.0 to 1.04 and fade; text crossfade | Each `contain 20n% to 20n+20%`, the reveal in the first 35% of its step | linear | Scroll | Stacked blocks, each revealing once | Only the current, previous and next places decoded; preload one ahead |
| M-K6-2 Story index | K6 pinned | Numerals 01 to 05 | Current 1, others 0.35 | Same steps | linear | Scroll | Hidden | |
| M-T67 Roots part to the sea | K6 exit | Root frame halves | Left `translateX(-60%)`, right `+60%`; K7 plate visible behind | K6 `exit` | linear | Scroll | Last block hands over | |
| M-K7-1 Sunset deepens | K7 pinned | Plate scale 1.00 to 1.05; dusk overlay from the top, 0 to 0.35 | | `contain` | linear | Scroll | Same | |
| M-T78 Night, a lamp is lit | K7 exit to K8 entry | Night overlay 0 to 1; then the K8 stage plate fades in from black; the flame (AAL-25) ignites | Flame scale 0.2 to 1 from its base, glow opacity 0 to 1 | Scroll to black; then flame 900 ms, time, once | ease-out-soft | Scroll then time | Same | |
| M-K8-1 Kathakali emerges | K8 beat 2 | Performer layer (AAL-19) | Opacity 0 to 1, scale 0.96 to 1.0, from the dark | Beat `contain 25% to 40%` | linear | Scroll | Same | One large transparent layer (under 140 KB desktop) |
| M-AMB-LAMP Lamplight breath | K8, K11 live | A warm light layer over the performer or the stone | Opacity 0.9 to 1.0 in irregular 5-step keyframes | 2.8 s | ease-in-out | Time | Same | |
| M-K8-2 Mural curtain | Between beats 2 and 3, and 3 and 4 | Mural band (AAL-23, wider than the viewport) | `translateX(100%)` to `-100%` across the frame, revealing the next beat behind its trailing edge | 30 svh of scroll each | linear | Scroll | Vertical wipe (`translateY`) | One image, reused twice |
| M-K8-3 Kalaripayattu leap | K8 beat 3 | Fighter poses AAL-20A then B | Pose A to B swap at the beat's midpoint (the peak of the leap); B rises 4 svh while shown | Beat `contain` | linear, with an instant swap | Scroll | Same | Lite mode: pose B only |
| M-AMB-SWAY Mohiniyattam | K8 beat 4 live | Dancer layer (AAL-21) | `rotate` ±1.5° about the feet | 6 s, alternate | ease-in-out | Time | Same | |
| M-K8-4 Lamps go down | K8 exit | Light layers | Opacity steps to 0, one lamp at a time; one remains | K8 `exit 0% 60%` | linear | Scroll | Same | |
| M-T89 Paper by lamplight | K8 exit | Leaf-edge mask in `ground-2` rising | | K9 `entry` | linear | Scroll | Same | |
| M-FAQ Answer opens | Click | `details` content | `interpolate-size` and `::details-content` height transition; chevron rotates | 280 ms | ease-out-soft | Time | Same | Instant where unsupported |
| M-T1011 Back to the banyan | K10 exit | `night` leaf-edge rising; then the nilavilakku flame (AAL-25) ignites over the K11 plate | As M-T78's flame | 900 ms | ease-out-soft | Scroll then time | Same | Same flame asset |
| M-AMB-5 Flame | K11 live | Flame layer | `scaleY` 0.96 to 1.04, `skewX` ±1.5°, irregular steps | 2.8 s | ease-in-out | Time | Same | |
| M-K11-1 Last push | K11 pinned | Plate | Scale 1.00 to 1.04 | `contain` | linear | Scroll | Same | |

## What is deliberately not animated

- Body text word by word, letters tipping up, blur-ins.
- A continuously following bird, cursor effects or custom cursors.
- Smooth-scroll hijacking (no Lenis on this page).
- Particles: mist, dust and spray are painted layers, not simulations.
- Performers' bodies. They hold one pose (two for the Kalaripayattu leap); life comes from the lamplight, not from fake animation of a dancer.
- Anything on the 3 + 4 bar after it fills.
