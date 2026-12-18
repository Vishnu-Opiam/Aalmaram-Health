# 07 · Build handoff (18 Dec 2026)

Handover from the planning session to the session that builds the page. Not committed.

## What we are building

We are rebuilding the whole Aal Care homepage (`/`) as one cinematic scroll, "from the hills to the sea". The page is for travellers first and UK travel agencies second.

The story runs:

1. Mist on the Munnar tea hills at dawn.
2. Forest and falling water.
3. The backwaters.
4. The old port of Kochi, with the ships of every era that traded here.
5. Under the great banyan (the Aalmaram, our name).
6. Three days in Kochi.
7. What you take home.
8. The rest of the week, in five stories.
9. Varkala at sunset.
10. After dark: the lamp is lit, then Kathakali, a mural curtain, Kalaripayattu and Mohiniyattam.
11. A band for agencies.
12. FAQ.
13. Lamplight under the banyan.
14. Footer.

A great hornbill is the guide that flies the reader through the chapters. No traveller is ever shown: the frame is a brochure looking at Kerala, not at a tourist.

The spec is in this folder. Read it in this order; it is the source of truth:

- `01-creative-direction.md`: story, motifs, palette, type, motion philosophy, decisions log.
- `02-storyboard.md`: every chapter (K1 to K11), copy, CTAs, and the new CLAIMs.
- `03-animation-spec.md`: every motion (M-*): guide flights, transitions, loops.
- `04-asset-manifest.md`: every asset ID, what it shows, its layer, and the consistency bible.
- `05-technical-blueprint.md`: architecture, CSS scroll-driven animation, image pipeline, budgets, build order.
- `06-readiness-checklist.md`: what is decided (A), what is waiting on content (B), and the build items (C).

## The style (approved, do not change without the user)

Every image is a hyperrealist oil painting: it reads as a photograph from a distance and as a painting up close. The reference is `incoming/AAL-00P_approved.webp`.

A cleaner, vector-like "TechDor" version was tried and rejected as artificial; its reference files are in `incoming/` but unused.

Assets were generated in focus on purpose. **You add depth of field (baked into the layers at build time), parallax and motion in code.**

## The assets

The user generated the assets. They are in `C:\Users\vishn\Downloads\aal\final asets\` (48 PNGs, named by GPT titles, not by ID). Treat them as the user's own work, copy them into the repo pipeline yourself, and ignore the rest of `Downloads\aal\` (the older `assets\` folder is a rejected direction).

This mapping is my reading of a contact sheet. Check it against the manifest before you rely on it.

| ID | File | Notes |
|---|---|---|
| AAL-01 hero | Munnar Tea Hills at Sunrise | One version only |
| AAL-01M | Sunrise Tea Hills and Mist | |
| AAL-02 mist | Luminous Painted Cloud Bank | On black, 2172×724 |
| AAL-03 | Painted Tea Bush and Silver Oak Branch | Transparent |
| AAL-04A/B | Great Hornbill in Flight | Side-on, wings spread, 1774×887. There is no separate three-quarter glide or wings-raised beat: **04B is missing** |
| AAL-04C | Realistic Great Hornbill on a Branch | Transparent, portrait |
| (extra) | Great Hornbill in a Sunlit Courtyard | A full plate of the hornbill in the banyan. Use it if it helps |
| AAL-06 | Golden Forest Waterfall in Mist | |
| AAL-06M | Sunlit Forest Waterfall and River | |
| AAL-07 | Pepper Vine and Cardamom Foliage | Transparent |
| AAL-08 | Misty Tropical Backwater at Dawn | |
| AAL-08M | Tropical Palms at Morning's Edge | The filename has a curly apostrophe |
| AAL-08b | Kerala Woven Canopy Boat | Transparent, 2172×724 |
| AAL-09A | White-Throated Kingfisher on Weathered Post | |
| AAL-09B | White-Throated Kingfisher Taking Flight | |
| AAL-10 | Golden-Hour Fishing Nets by the Sea | |
| AAL-10M | Golden Chinese Fishing Nets at Dusk | |
| AAL-11a Roman | Ancient Roman Merchant Sailing Ship | Crisp, not hazy: add the haze in code |
| AAL-11b dhow | Weathered Dhow Sailboat Illustration | |
| AAL-11c junk | Traditional Chinese Junk Ship with Ochre Sails | |
| AAL-11d carrack | Historic Wooden Galleon Under Full Sail | |
| AAL-11e East Indiaman | Gilded Three-Masted Galleon Profile | |
| AAL-12 | Sunlit Banyan Courtyard with Ringed Bench | |
| AAL-12M | Ancient Banyan in Warm Afternoon Light | |
| AAL-13 root curtain | Banyan Root and Leaf Arch, Arch-1, Banyan Roots and Sunlit Leaves-2, Painterly Banyan Root Frame-3 | Four options, transparent |
| AAL-14 Nature | Golden Path Through Tea Hills | |
| AAL-15 Fun | Golden Beach with Weathered Fishing Boats | |
| AAL-16 Ayurveda | Sunlit Kerala Courtyard Lotus Pond | |
| AAL-17 | Golden Coastal Cliffs at Sunset | **AAL-17M is missing** |
| AAL-18 | Lamplit Traditional Stage at Night | 1672×941 |
| AAL-18M | Kerala Pavilion by Lamplight / Kerala Temple Pavilion at Night | Two options |
| AAL-19 Kathakali | Ornate Kathakali Performer in Costume | Seated, three-quarter. Check the costume and pose against the spec |
| AAL-20P kalari | Lamps in the Empty Training Hall | |
| AAL-20A crouch | Warrior in Dynamic Martial Stance | |
| AAL-20B leap | Flying Martial Artist in Midair | |
| AAL-21 | Graceful Mohiniyattam Dancer | |
| AAL-22 night banyan | Banyan Courtyard Under Lamplight | |
| AAL-22M | Banyan Night with Kerala Lamp / Banyan Tree Deepam at Night-2 / Nilavilakku Beneath the Banyan Tree-1 | Three options |
| AAL-23 mural | Kerala Mural Hornbills Among Banyan Roots | |
| AAL-24 leaf edge | Black Leaf Canopy Border | To vectorise |
| AAL-25 flame | Painterly Golden Teardrop Flame | |
| AAL-26 texture | Warm Cream Stucco Wall Texture | |

Two other things to know about the files:

- **Resolution:** the files are native GPT size (about 1024 to 1536 px on the long side). The manifest assumed a 2× upscale that has not been done. Decide whether the plates need one (a faithful upscale with no added detail), or ask the user for it.
- **Never generated:** the real assets REAL-1 to REAL-5 (the coordinator's face, the take-home pack and the rest) are never generated. They come from the user, per checklist B.

## Regenerating assets: unlimited

The user says there is **no cap on retries or new assets**. If an asset feels off, is wrong (anatomy, costume, cultural accuracy, style drift, composition that fights the text), or the story would be better told with more images, ask the user and they will generate it.

When you ask, give them a copy-ready prompt in the manifest's format. That means:

- the ID and the size;
- whether the background is transparent;
- what to attach (always `AAL-00P_approved.webp` for style);
- the prompt itself, ending with the oil-painting finish from the bible;
- a file name starting with the ID.

Add each new asset to `04-asset-manifest.md`. `prompt-book.html` is generated from the manifest; regenerate it if you change prompts.

You may also redesign anything (chapters, layout, motion) if it makes the page better. Record the change and the reason in the decisions table in `01`.

## Guardrails (from CLAUDE.md and the brief)

**Git and deployment**

- **Production deploys from `feat/portal-experience`** (aalmaram-health-alpha.vercel.app) and from `main`. Never check out, commit to, push to, merge into or rebase either. Read them only with `git show origin/feat/portal-experience:<path>`.
- Build on `feat/landing-hills-to-sea`, branched from `origin/feat/portal-experience`, preferably in a worktree. Open a PR into `feat/portal-experience` and never merge it: the user or Nivedith merges it. No `vercel deploy --prod`, no env or project changes.
- `.env.local` points at a **remote DB**. The homepage needs no DB. Never run prisma commands, `npm test` or seeds unless `DATABASE_URL` is localhost.

**Copy and content**

- No medical advice and no promised outcomes. A human is always involved; AI only drafts.
- Every factual claim goes through `src/content/claims.ts`, and the copy guard test must pass: no em dashes, no "medical tourism", no "50+".
- Unsourced figures stay hidden claims.
- One CTA per screen.

**Imagery**

- No illness, hospital, needle, blood or scrubs imagery.
- No tourism clichés: elephants, houseboat stock shots, mandalas, gold on dark green.
- No Theyyam and no deities.

**Performance and privacy**

- Lighthouse 95+ desktop and 90+ mobile; LCP < 2.5 s, CLS < 0.1, INP < 200 ms.
- Respect prefers-reduced-motion, use progressive enhancement, and no heavy video or WebGL.
- No GSAP or Lenis on `/`: CSS scroll-driven animation plus one small IntersectionObserver, as in `05`.
- Byte budgets are in `05`. Painted detail costs bytes, so measure the first plates before you commit to the budget.
- No analytics or cookies beyond sign-in.

**Folders**

- `docs/website/cinematic/` and `docs/website/landing-v1-aalthara/` are rejected drafts. Ignore them.

## Open items before or while building

Check `06-readiness-checklist.md` A and B, and ask the user for anything only they can decide. The content items are:

- B1: the Refresh story lines, which conflict with the no-treatment rule.
- The founders.
- Bookable venues.
- The coordinator photo and the pack photo.
- The price and the £2,560 source.
- The GP format.

Build with honest gaps (no placeholder imagery) where content is still missing.

## Suggested first steps

1. Read 01 to 06, then look at every asset at full size and confirm or correct the mapping above.
2. Send the user one list of redo and new-asset requests with prompts: at least AAL-04B and AAL-17M, plus anything that looks off. Don't wait on it: start building.
3. Set up the branch and worktree, then build the image pipeline (rename to IDs, optional upscale, AVIF/WebP, baked depth of field, alpha checks).
4. Build K1 (hero, LCP) end to end first. Measure it, show the user, then go chapter by chapter in the build order in `05`.
5. Verify each chapter in the browser pane: desktop, narrow viewport, reduced motion and lite mode.
