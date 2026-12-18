# Aal Care landing page · 01 · Creative direction

Status: draft v2 for review, 18 December 2026. Not committed. (v1, the single-platform story, is in `docs/website/landing-v1-aalthara/`.)

Read in order:
1. 01 Creative direction (this file)
2. [02 Storyboard](02-storyboard.md)
3. [03 Animation specification](03-animation-spec.md)
4. [04 Asset generation manifest](04-asset-manifest.md)
5. [05 Technical blueprint](05-technical-blueprint.md)
6. [06 Readiness checklist](06-readiness-checklist.md)

## Decisions this rests on

| Date | Decision | Choice | Consequence |
|---|---|---|---|
| 17 Dec | Direction | A, the Aalmaram | The banyan is the heart of the story |
| 17 Dec | Medium | ~~Places in cinematic realism; characters in stylised 3D~~ (replaced 18 Dec) | |
| 17 Dec | Protagonist | No traveller shown | Nobody stands in for the client. The coordinator's real photograph is the only real face |
| 17 Dec | Framing | Agency brochure over the positioning brief | Five trip stories, "the health check takes three days, Kerala takes the rest". Every figure still goes through `claims.ts` |
| 17 Dec | Ground | Light, warm daytime | Light paper by day; the page goes to night only at the end |
| 18 Dec | **Story** | **Kerala's beauty first**: hills, forest, backwaters, the old port and its history, the banyan, the coast, then the art forms | The single-platform story is replaced. The page becomes a journey across Kerala |
| 18 Dec | **Culture** | **More of Kerala's art forms**: Kathakali, Kalaripayattu, Mohiniyattam, mural painting | A night chapter (K8) with painted performers (see §5 for why this does not break "no traveller shown") |
| 18 Dec | **Style** | **Hyperrealist oil painting for every image**, as in the first hornbill test (approved; a cleaner TechDor-like version was tried and rejected as artificial). Depth of field and motion are done in code | One rendering for places, animals and performers. `AAL-00P_approved.webp` is the style reference |
| 18 Dec | Images (build) | Pre-built AVIF and WebP at fixed widths (`scripts/landing-images.mjs`) in a plain `<picture>`, not next/image static imports | Exact control of crops, alpha and portrait art direction; no image optimiser at runtime. Blur for depth is baked into the far and near layers |
| 18 Dec | Mist (build) | The black-backed cloud bank becomes real alpha at build time | No `mix-blend-mode` on a moving layer, which is costly on phones |
| 18 Dec | Display face (A2) | Newsreader, one static weight (400) | The variable file with the optical-size axis was 129 KB and slowed the hero on phones; the static file is 22 KB |
| 18 Dec | Motion libraries (build) | GSAP and Lenis load only off `/`, through a dynamic import (`motion-scenes.ts`) | The homepage ships no GSAP or Lenis; the other site pages keep their motion |
| 18 Dec | Tokens (build) | Landing tokens are scoped to `.landing`, not global | The rest of the site keeps its dark palette until each page moves over |
| 18 Dec | K1 call to action | "Free · 20 minutes · no obligation" sits beside the button, not under it | Under the button it fell on the dark trees and could not be read |
| 18 Dec | First-screen layers | The mist and the near tea load eagerly | Chrome does not count a full-screen image as LCP, so the near tea is measured; lazy loading cost about 2 s on a phone |

Hard rules, whatever the framing:
- The copy guard passes.
- No medical claims or promised outcomes. "We arrange. MediVision's doctors decide."
- No illness, hospital, needle, blood or scrubs imagery.
- No invented testimonials.
- One call to action per screen.

## 1. The central concept

**From the hills to the sea, in one day.**

Most of Kerala's rivers rise in the Western Ghats and run west to the Arabian Sea. The page follows that water:
- **Dawn:** mist on the tea hills.
- **Morning:** forest and falling water.
- **Midday:** the backwaters.
- **Afternoon:** Kochi, the port where travellers have arrived for two thousand years.

**In Kochi, under a great banyan,** the page tells you why we are called Aal Care: Aalmaram is the banyan. In its shade, it tells you how the health check works.

**Then back out:**
- the rest of the week
- the coast at sunset, where the river meets the sea
- after dark, Kerala's art forms by lamplight
- the same banyan at night, a lamp lit, and an invitation to sit and talk

Why this is the story for Aal Care:

- **It sells the reason to go.** The visitor's first question isn't "which tests?", it's "why Kerala?". The page answers that with the place itself, before a single fact.
- **The health check lands where it really happens.** MediVision is in Kochi. The brochure says "Three days in Kochi. The rest of the week in Kerala." The journey puts the health chapter in Kochi, under the tree that names us, so the most practical part of the page is also its emotional centre.
- **History gives trust a long horizon.** Roman, Arab, Chinese, Portuguese and Dutch ships passing the nets of Kochi say "this coast has always looked after travellers" more convincingly than any line of ours.
- **Culture is the climax, not a list.** Kathakali by lamplight is what foreign visitors remember. It comes at the end, at night, when the page is darkest and most intimate.
- **Specific and true.** Each chapter is a real place a visitor can see in January to March.

The line the whole page is built on (internal, not a tagline): **Kerala, from the hills to the sea, with someone looking after you.**

## 2. Visual identity

### What it should feel like
- A slow, beautiful nature film with a story inside it: the camera always moving west, downhill, toward the sea.
- Animals and performers look like they belong to a gentle animated feature, living in real places.
- Editorial, not promotional: big quiet type, one thing at a time, a lot of air.

### What it must never feel like
- A clinic, a spa, a tourism board, a travel agency.
- Palm-and-houseboat postcards, elephants, mandalas, gold on dark green, glossy pills of colour, glass cards, empty interiors.

### Recurring motifs (each has one job)

| Motif | Job | Where |
|---|---|---|
| Water flowing west | The route. The page's direction | K1 to K7 |
| The great hornbill | The guide and continuity. Kerala's state bird | Glides out of the mist (K1), crosses each seam, rests in the banyan (K5a), flies on (K5c), crosses the sun (K7), settles by the lamp (K11) |
| Ships of the eras | History, and trust in a long tradition of welcome | K4 |
| The banyan (Aalmaram) | The name, shelter, the brand | K5a, the K6 frame, K11 |
| Hanging aerial roots | Support. The line that carries the three health days | K5a, K5b timeline, K6 frame |
| The light | Time. One day from dawn to lamplight | Every transition |
| Lamps (kalivilakku, nilavilakku) | Culture and welcome | K8 and K11 |

## 3. Colour

### Where it comes from
Dry-season Kerala, up close:
- the lime-washed walls of old Kochi
- the off-white and gold of a kasavu mundu
- laterite, the red building stone (and the cliffs at Varkala)
- banyan bark
- the grey-green of backwater in the morning
- the brass and bronze of temple and theatre lamps

Green appears only in the photographs. The page's own colours stay warm and neutral, so the landscapes can be as green as they really are without a green-and-gold cliché.

### The system

| Token | HEX | Use | Contrast |
|---|---|---|---|
| `ground` (primary background) | `#F3EEE4` lime-wash | Paper interludes (K5b, K10) | Ink on it: 13.4 : 1 |
| `ground-2` (secondary background) | `#EAE1CF` kasavu cloth | K5c, the agency band | Ink 11.9 : 1; ink-2 5.8 : 1 |
| `surface` | `#FBF8F2` | Menu sheet, open FAQ answers, form fields | Ink 14.6 : 1 |
| `ink` (primary text) | `#2A231D` banyan bark | All text on light grounds | |
| `ink-2` (secondary text) | `#5E5348` | Captions, times of day | 6.5 : 1 on ground |
| `laterite` (primary accent) | `#8E3F25` | The one filled button by day; active states | White on it 7.3 : 1; it on ground 6.3 : 1 |
| `laterite-deep` (hover, pressed) | `#74321D` | Button hover and pressed | White 9.5 : 1 |
| `kasavu` (secondary accent) | `#A8822F` | Thin rules, the health segment of the 3 + 4 bar. Never body text | 3.1 : 1: graphics and 24 px+ type only |
| `backwater` (tertiary accent) | `#4A5E55` | The Kerala segment of the 3 + 4 bar; small labels | 6.0 : 1 on ground |
| `night` (night ground) | `#211A15` | K8, K11 and the footer | |
| `night-ink` | `#F3EADB` | Text on night | 14.4 : 1 |
| `night-ink-2` | `#C9BBA6` | Secondary text on night | 9.1 : 1 |
| `lamp` | `#E7B66B` | The button on night (with `night` text); flame glow | Night on it 9.2 : 1 |
| `scrim` (overlay) | `rgb(33 26 21 / 0.55)` | Soft vignette behind text on a photograph, never a box | |
| `light` (overlay) | `rgb(255 236 200 / 0 to 0.35)` | The warm wash animated across transitions | |
| `mist` (overlay) | `rgb(246 244 240 / 0 to 1)` | The white-out between K1 and K2 | |
| `focus` | `ink` on light, `lamp` on night | 2 px outline, 4 px offset | |

### Interactive states
- **Primary button:**
  - Default: `laterite` with white text
  - Hover: `laterite-deep`, with the arrow nudged 3 px
  - Pressed: scale 0.98
  - Focus: 2 px ring, 4 px offset
  - On night: `lamp` with `night` text
- **Text links:** underlined at 6 px. On hover the offset goes to 9 px and the colour to `laterite`.
- **Disabled:** never shown.

### Usage rules
- One filled button per screen.
- Text over a photograph sits on sky, mist, shade or dark stage chosen in the composition, plus `scrim` where needed. Checked on the actual crop at 360 px and 1440 px.
- Colour never carries meaning alone.

## 4. Typography

### Faces
- **Display and storytelling: Newsreader** (Production Type, SIL Open Font License, self-hosted through `next/font/google`). It has an optical-size axis, so it is delicate at 120 px and sturdy at 20 px. Its true italic carries the times of day, the ship captions and the asides.
- **Body, interface and navigation: General Sans** 400 and 500 (Fontshare, ITF Free Font License). Already licensed and self-hosted by the live site.
- **Alternative with zero change:** keep Gambarino for display. It has no italic, so captions would move to General Sans. (Checklist A2.)

### Scale (fluid, 360 px to 1600 px)

| Role | Font | Size | Line height | Tracking |
|---|---|---|---|---|
| Display XL (hero line, "Kerala takes the rest", the invitation) | Newsreader, opsz 72, 350 | `clamp(2.75rem, 1.6rem + 5.2vw, 7.5rem)` | 0.95 | -0.025em |
| Display L (chapter headlines) | Newsreader, opsz 60, 380 | `clamp(2.25rem, 1.5rem + 3.4vw, 5rem)` | 1.0 | -0.02em |
| Head M (art forms, stories, answers) | Newsreader, opsz 36, 400 | `clamp(1.6rem, 1.3rem + 1.2vw, 2.4rem)` | 1.1 | -0.01em |
| Lead | General Sans 400 | `clamp(1.2rem, 1.1rem + 0.5vw, 1.5rem)` | 1.4 | 0 |
| Body | General Sans 400 | 18 px, 19 px from 768 px | 1.6 | 0 |
| Small, captions | General Sans 400 | 15 px (never smaller) | 1.5 | 0.005em |
| Time of day, ship captions | Newsreader italic, opsz 14 | 17 px | 1.2 | 0.01em, tabular figures |
| Eyebrow | General Sans 500 | 14 px | 1.2 | 0.08em, uppercase, at most twice on the page |
| Navigation | General Sans 500 | 16 px | 1 | 0.01em |
| Button | General Sans 500 | 17 px (16 px in the header) | 1 | 0.01em |

### Rules
- **Oversized type** only for the hero line, the "Kerala takes the rest" line and the invitation.
- **Measure:** body at most 34 rem; leads at most 28 rem.
- **Wrapping:** `text-wrap: balance` for headlines, `pretty` for body.
- **Placement:** type sits in the picture's negative space (sky, mist, shade, the dark of a stage), on the 12-column grid. It is left-aligned, except K5a, where the tree is centred and so is the text.
- **Mobile:** Display XL about 44 px at 360 px wide; body stays 18 px; 24 px side padding; no hyphenation.
- **Older readers:** nothing under 15 px; AA contrast for body; every control at least 48 px tall.

## 5. Imagery direction

The full consistency bible is in [04](04-asset-manifest.md#consistency-bible). In brief:

- **Every image is a hyperrealist oil painting,** in the style of the approved test (`incoming/AAL-00P_approved.webp`). That covers places, animals, ships, foreground layers and performers alike.
  - **From a normal distance it reads as a photograph.**
  - **Up close it is clearly hand-painted:** visible brushstrokes, glazes, impasto in the highlights, and a faint linen weave.
  - **Toward the outer edges it loosens** into freer strokes.
- **Depth of field and motion come from the page,** not the images: every asset is generated in focus, and I blur layers when preparing them.
- **Composition stays cinematic.** Frames are composed like a 35 mm or 50 mm film shot, at human height, in natural dry-season light, warm but not orange.
- **Why this fits Aal Care:**
  - A painting says "someone made this with care", which is the brand promise.
  - It is honest: nobody will mistake a painted view for a stock photo or a promise of exactly what they'll see.
  - It ties the page to Kerala's own painting tradition, which K8's murals bring in.
- **One rendering means no blend problem.** The hornbill, the ships and the performers are painted with the same brush as the hills, so they sit in the same world.

**People.** No traveller and no client stands in for the visitor; nobody is shown "having the experience". The only people in the art are the performers of Kerala's art forms (K8), painted with the same realism as everything else. This is deliberate:
- An art form cannot be shown without its performer.
- A painting is plainly a painting, so the performers are not presented as real individuals. Kathakali's make-up already turns the face into a character.
- They are performers on a stage, not testimonials.

The coordinator's real photograph is the only real face. (If you want K8 without any figures, the fallback is the costume and lamp details on their own: the crown on a stand, the face being painted in close-up of materials only. That's checklist A6.)

**Cultural care:**
- **Kathakali:** the costumes and make-up of each art form must be accurate (the details are in each prompt).
- **Religious imagery:** no deities, shrines, temple interiors or ritual objects. The murals show birds and trees, not gods.
- **Theyyam:** left out deliberately. It is a living ritual of worship, not a performance put on for visitors, and it happens in North Kerala, far from a week based in Kochi.
- **Elephants:** none, ever.

**Never:** clinic, hospital, needle, blood, scrubs, a white coat. No empty shops or empty interiors, no spa clichés, no houseboat stock compositions.

## 6. Motion philosophy

1. **The page is lit, not animated.** The main motion is light changing through one day, done with a few overlay layers changing opacity.
2. **The camera always travels west and downhill.** Transitions move with the water: down through mist, along the current, out to the horizon. Nothing moves against the journey.
3. **Depth from three planes, not dozens.** Plate 1.0×, midground 0.85×, foreground 0.6×. Parallax never exceeds 12% of the viewport over a chapter.
4. **Scroll moves the camera; time moves life.** Camera moves are scroll-driven. Small living things (mist drifting, a bird leaving its stake, a flame) run on their own clock, only while on screen.
5. **Text arrives once and stays.** Headlines lift line by line from a mask. Body text fades up. Nothing word by word.
6. **The finished page is the default.** Without JavaScript, with reduced motion or on a weak phone, every chapter is a beautiful still with all its text.

## 7. Layout principles

- **Two kinds of space alternate:**
  - **Scenes:** full-bleed, 100 svh, pinned, type placed into the picture.
  - **Interludes:** paper ground, editorial columns.

  The page is mostly scenes. The interludes are where the practical information lives (K5b, K5c, K10), which gives the eye rest exactly when the reader needs to concentrate.
- **Shaped edges.** Where a scene meets paper, the edge is a soft fringe of banyan leaves (one shared mask).
- **Grid.** 12 columns, 24 px gutter, margins of 24 px (mobile) and 5 vw (desktop).
- **One message and one action per screen.** The button appears four times: K1, end of K5b, end of K5c, and K11.
- **No cards, no three-up grids, no badges, no icons in circles.** Lists are set as typography.

## 8. References: what we take, what we leave

| Reference | We take | We leave |
|---|---|---|
| Unmapped (Klickpin 1067) | The alternation of full-bleed world and paper page; shaped edges between them; a numbered vertical line with stops (the three health days, the five stories) | Pink and lime palette, sticker chaos, vanity counters, cartoon maps, slab capitals, marquees |
| Shizuka (1090) | A calm, still composition with small living loops inside it (mist, ripples, a flame); one serif sentence with a quiet second link | Japanese and Zen motifs; a full-screen video as the default |
| Bloom Haven (6562) | Foreground very close to the lens and out of focus for depth (tea leaves, spice vines, roots); low golden light; a world you seem to look into | Petal storms, glass navigation, pink pill buttons, generic copy |
| Silent Cycle (9468) | Type that sits inside the picture; type clearing away as the scene changes | Condensed poster type, pack shots, particle dust |
| The grandmother still | Raking light, warm haze, foreground softness | Its domestic interior and its 3D rendering |
| The wing-mirror poster | A frame inside the picture showing somewhere else: the five stories seen through the banyan's roots (K6) | Brush lettering, saturated sunset palette |

## 9. Voice on the page

- Plain, warm, direct, very few words. The traveller is "you".
- Agencies get the header link from the first screen and their own band (K9).
- Times of day and ship captions are the only decoration in the copy.
- Every factual, historical or health sentence comes from `claim()`.
