# Main landing page: progress

Branch `feat/main-landing`, folder `.claude/worktrees/main-landing`. Resume from this file after a context reset.

## State (2026-12-22)
- [x] Research: `research-conversion.md`, `research-seo.md` (search intent, supporting-page plan), `research-ai-crawlers.md`, `claim-sources.md`
- [x] Art direction (`ART-DIRECTION.md`), image style guide (`IMAGE-STYLE-GUIDE.md`)
- [x] Copy (`src/content/site/main.ts`), page (`src/app/(home)`, `src/components/site/home`)
- [x] robots.ts, sitemap.ts, llms.txt, canonical, social tags, structured data, `lang="en-GB"`
- [~] Images: modelled and rendered in Blender by `scripts/islands/`, encoded by `scripts/home-images.mjs` into `public/home`
- [~] Browser checks, tests
- [~] Fresh critique: first round (copy, trust, structure) done and fixed; second, visual round waits for the artwork
- [x] External links: all 9 answer (2026-12-22)
- [ ] Lighthouse with artwork  - [ ] Structured data validator  - [ ] Side by side with the experience
- [!] Artwork waits for the GPU: the Codex hotel film still holds the slot on `D:/f1/renders/GPU_BOARD.md`

## Run it
`main-landing-dev` in the main checkout's `.claude/launch.json` (port 3040), local database `aalmaram_main_landing`.

## Decisions
- The animated experience ("Next year") lives in the `landing-v2` folder with uncommitted edits. That folder is not
  touched. On this branch its page moves from `/` to `/experience` with its files unchanged; its newest edits
  arrive when `feat/landing-v2` is committed and merged.
- Brand on the page is **Aal Care**, as in the experience, the brief and the code. Aalmaram is explained once as
  the banyan behind the name. One constant (`src/lib/brand.ts`) if this changes.
- The brief of 10 Dec said no founder names yet. The newer request asks for a founders section, so it is in. To confirm.
- Main action: the free 20-minute call, through the existing request form action. WhatsApp shows only when `CONTACT_WHATSAPP` is set.
- Images: the plan was ChatGPT through the user's Chrome. The Chrome extension was not connected, so the islands are
  modelled in Blender instead: one light, one camera, true cut-out edges, no AI artefacts, nothing downloaded.
- Price and reviews come from the admin (confirmed package price, approved feedback). Until then: a labelled gap, and
  "we don't have reviews yet".
- Left off the page: the 2.5-week NHS wait, the £2,500 comparison, "~£500", the "3 days vs 2.5 weeks" pairing, ILAC (reasons in `claim-sources.md`).
- Left off the test list: DEXA, aortic ultrasound and low-dose CT (marked pending in the brochure); abdominal and pelvic
  ultrasound (in the package document but not the brochure).
- Training-only crawlers are not blocked or named; that is the owner's choice (`research-ai-crawlers.md`, section 4).
- On phones the header scrolls away and the bottom bar carries the call button, so only one follows you.

## Critique, round 1 (2026-12-22)
**Fixed:** "If a result needs attention" follows the tests; a safety item and "If you feel unwell"; MediVision is credited with
the health check only, and other appointments are named as other providers'; labels on the GP letter, scan copies, results by
day 3, sample collection, the doctor conversation before the tests, full names and a typical total; the form ends on
`/thank-you` in this page's look and goes to the first field to fix; phones get links to the tests, price and questions.

**Needs an answer:** the brief says arrive day 1, tests day 2, results day 3. `src/domain/health-check/schedule.ts` counts three
health days *after* arrival, so results fall on trip day 4. The page follows the brief, with a label for MediVision to confirm.

**Not taken:** folding away the wider test list on phones (people should see what they pay for); changing the country list
(shared with `/talk`; Austria and Slovenia are there from earlier work).

## Checks without artwork (2026-12-22)
- Unit 409 of 409, browser tests 23 of 23. No sideways scroll or console errors at 360, 768, 1024, 1440, 1920; nothing animates with reduced motion.
- Lighthouse mobile: performance 95 to 97, accessibility, SEO and best practices 100, CLS 0, main paint 2.5 to 2.7 s (target under 2.5 s: measure
  again with artwork). This laptop sometimes runs at a quarter of its speed: check `benchmarkIndex` in the report, and at about 600
  use `--throttling.cpuSlowdownMultiplier=1`, or the score reads 65 to 70.
- Next 15 leaves font preload tags out of Windows builds (its plugin matches a forward-slash path). The figures above add the tag
  through a proxy. Check the tag is there on the first Linux build.
- Scripts went from 121 kB to 107 kB: `not-found.tsx` is in every page's payload, so it uses a plain link; the logo and the form
  redirect have files of their own.
- Reviews marked "(demo)" are hidden when `SITE_INDEXABLE=true`.
- Structured data parses and matches the page; not yet run through an outside validator (needs a public address).
