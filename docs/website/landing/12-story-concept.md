# 12 · Story concept: "Next year" (draft for approval, 2026-12-19)

Replaces 11-offer-storyboard. That version was a set of single flat paintings with a
camera zooming on each. It had no character, no problem, no turn and no payoff, so it
told nothing.

## What TechDor did that we didn't

Read from `D:\Apna\landing` (index.html, js/story.js):

1. **One idea runs through every scene, and it is the product's name.** डोर means thread.
   A red thread is drawn live in SVG: she holds it at dawn, it ties the doors together,
   it runs from centre to state, and at the end it becomes a kite string. The brand, the
   product (one record) and the art are the same object.
2. **A person with a problem before the product.** "She tells her story five times." Five
   doors fly in one by one with "Tell us what happened." The answer only lands after you
   feel the problem: "Told once."
3. **Every scene is 5 to 10 separate layers, not one picture.** These include sky, sun,
   far hills, hill, woman, grass, branch and petals. Each layer has its own depth, blur
   and timing, and focus is pulled between them.
4. **Scenes hand over physically.** The near grass rises, blurs and covers the screen,
   and the next scene is uncovered under it. Nothing just fades.
5. **The product is shown, not described.** A glass phone card records, the transcript
   appears line by line, consent says हाँ, and the form fills. Action-plan steps tick.
   Each office chip changes state as the thread reaches it.
6. **Motifs from the culture carry meaning.** Phulkari stitching stands for "the law in
   every stitch", and the kite is what holds her up.
7. **The story stays pure.** Facts, roles, trust, contact and the form come after it, in
   plain readable bands.

## Our idea: the banyan's roots

Aalmaram means banyan. A banyan drops aerial roots from its branches. When a root
reaches the ground it thickens and holds the tree up. That is exactly how Aal Care works:
the hotel, the driver, the guides and the coordinator are roots we drop so the traveller
can stand on them. MediVision's doctors are the trunk.

**The device:** a gold root line, drawn live in SVG, that grows through the whole story.
It reaches down to each scattered piece of the trip and ties it in. By the end, the
lines we've drawn are the roots of the tree.

**The traveller:** one woman, the same in every scene, always seen from behind or far
away, never her face. She has a silver bob, a cream linen shirt and, in Kerala, a straw
hat. We follow her for one week.

## The story (7 chapters, then plain bands)

Each chapter has a one-word Malayalam title (to be checked by a native speaker), like
TechDor's Hindi titles, and one English line.

| # | Chapter | What you see as you scroll | What it says | Product shown |
|---|---------|----------------------------|--------------|---------------|
| 1 | **നാളെ · Next year** | A rainy kitchen window in England, late afternoon. She sits at the table from behind, holding a mug. On the wall calendar, a note reading "Health check" slides from March to June to September to "next year" as you scroll. On the sill is a Kerala postcard. The camera pushes into the postcard and it opens into a sunlit backwater: the hand-over. | Screen 1 carries the offer: "A thorough health check, inside a week in Kerala." Then: "Every year it moves to next year." | Facts, trust line and CTA on screen 1 (brief §6). |
| 2 | **പലത് · Too many pieces** | The same table from above. The pieces of planning it alone fly in as paper cut-outs, one by one, each turning as it lands (TechDor's five doors). They are: a clinic leaflet you can't vet, a hotel booking, a taxi number on a napkin, a flight itinerary, a sealed results envelope in another language, and a phone showing a 2 a.m. call to nobody. | One question per piece: "Who checked the clinic?" "Who meets you at 2 a.m.?" "Who explains the results?" | None. This is the problem. |
| 3 | **ഒരാൾ · One plan** (rebuilt 2026-12-22, replaces the folder) | The camera pulls back from the desk, words and all: the whole frame was a picture on an iPad lying on her kitchen table. The six items fly into the six lines of one plan. The button presses itself and the lines tick. The camera dives into the plan's cover picture, which is chapter 4's plane window. | "Say yes once. We book all of it." | The trip page as a sample screen, with "Confirm my week" (never "Book": nothing is booked until the traveller confirms). No price. Built in `story/pad.ts`; pictures from `scripts/bake-ipad.mjs`. |
| 4 | **പുലരി · Dawn arrival** | Her window seat at dawn: the plane window frame in front, then the wing, then the clouds. We descend through three cloud layers that pass the lens with blur. The Kerala coast, palms, and the arrivals hall come up. A name board in two hands spells her name. | "Someone is waiting, and your coordinator knows you've landed." | A notification card: "Ravi (demo) is at arrivals, gate 3." |
| 5 | **മൂന്ന് പ്രഭാതം · Three mornings** | One hotel room built in layers: a sheer curtain that breathes, a shaft of light that moves across the floor as the hours pass, and the door. 07:00, a tray at the door (the nurse, seen only as a hand). 09:00, the car. By lunchtime, the camera slips out of the window to the pool. The morning repeats three times with variations, counting 1/3, 2/3, 3/3. On day 3 a folder passes across a desk. | "Three mornings, then the day is yours." | The "Today" card from the trip page, with items checking off as the light moves. Small text: "MediVision gives you your results directly." |
| 6 | **വേരുകൾ · Roots** | The gold line we've drawn all along pulls back and becomes the aerial roots of a great banyan. The tree is in layers: canopy, trunk, roots and a hornbill. Each root lands on a small vignette and its chip lights up: hotel, driver, guides, coordinator. The trunk is MediVision's doctors. | "We arrange. MediVision's doctors decide." | Role chips, plus the NABL line. |
| 7 | **വീട് · Home** | A bookend: the same rainy English window. The results folder is on the table, a Munnar tea tin beside it, and a backwater photo on the fridge. The calendar note now says "Done". She stands at the window, calm. The lamp light warms. | "Next year is already sorted. We'll remember you." The trip history carries into the next visit. | CTA and the coordinator's REAL photo (a real asset, never generated). |

**After the story, plain bands (TechDor's `.after`):**
- What's tested and what it costs (the two numbers).
- How a week runs: 3 + 4.
- Who does what, in full.
- What you take home.
- Is this right for you.
- The other four days (real photos).
- Evenings.
- For travel agencies.
- FAQ.
- Contact.

The facts are all still on the page; they just no longer interrupt the story.

## Craft

- **Engine:** a fixed `#world` plus `#track` spacers. Each layer has keyframe tracks
  (x, y, scale, rotate, blur, opacity, clip) on three channels: entrance, progress and
  exit. It runs in one small client component with requestAnimationFrame. The brief
  rules out GSAP and Lenis. With reduced motion, each scene is shown as a still.
- **Depth of field:** blur is the layer's distance from a focus plane that moves. Blur is
  switched off on touch phones, which keep the parallax (TechDor's rule).
- **Hand-overs:** each scene ends with a physical wipe. In order: into the postcard,
  scraps blowing off the table, the folder closing, clouds through the plane window, the
  curtain, the roots, and the rain returning.
- **Assets:** about 45 layers, each generated separately and in focus, on flat green or
  transparent. The traveller and the coordinator's hands come from one character anchor
  so they match in every scene. The style stays the approved oil painting (AAL-00P). No
  faces.
- **Live drawing:** the gold root (SVG path, stroke-dashoffset), the rain (the canvas we
  already have), the light shaft, the calendar note and the UI cards are all made in
  code.

## Asset list per chapter (prompts go in the prompt book once approved)

1. Kitchen: back wall and calendar, window frame and rain glass, garden beyond, the
   traveller at the table, mug steam, postcard on the sill. The calendar note is drawn in
   code.
2. Scraps: six paper cut-outs on transparent, plus the table top from above.
3. The coordinator's hands (two poses), the folder open and closed.
4. Plane window frame, wing, three cloud layers, coast at dawn, arrivals hall, the hands
   holding the name board.
5. Hotel room (back wall, bed and window, curtain, door), the tray hand, the car at the
   porch, the pool, the desk hands with the folder.
6. Banyan canopy, trunk, root tips, ground and mist, hornbill perched, four root
   vignettes.
7. The kitchen again with the bookend props (folder, tea tin, fridge photo); this reuses
   chapter 1's layers.
