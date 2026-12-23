# Main landing page: progress

Branch `feat/main-landing`, folder `.claude/worktrees/main-landing`. Resume from this file after a context reset.

## State (2026-12-22, evening): finished apart from the founders' facts
- [x] Research, art direction, copy, page, crawl files, structured data
- [x] Artwork: 19 images modelled in Blender (`scripts/islands/`), encoded by `scripts/home-images.mjs`; social preview by `scripts/home-og.mjs`
- [x] Critique, two rounds, and fixes  - [x] Side by side with the experience: clearly different, same brand
- [x] Unit 409 of 409, browser tests 23 of 23, external links
- [x] Lighthouse mobile over HTTP/2: performance 98 to 99, main paint 2.1 to 2.3 s, CLS 0; accessibility, SEO, best practices 100
- [x] Scrolling: 60 frames a second in a phone-sized browser on the laptop
- [ ] Outside structured data validator and a real phone: both need a public address
- [ ] The "To come" labels on the page: `grep "\[\[" src/content/site/main.ts`

## Run it
`main-landing-dev` in the main checkout's `.claude/launch.json` (port 3040), local database `aalmaram_main_landing`.

## Decisions
- The animated experience ("Next year") at `/experience` is the redesign of 22 Dec (desk film, one plan on the iPad, plane
  window), copied on 23 Dec from uncommitted work in the `landing-v2` folder, which is unchanged. The 19 Dec version and its pictures
  are gone from this branch. That evening Codex's four films (car at arrivals, mornings, home, invitation) were copied over too.
  `landing-v2` is still being edited there, so changes reach `/experience` only when copied across. The three.js scene and scripts that baked the desk film stay in `landing-v2`: the page does not load them.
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

## Critique, round 2 (2026-12-22)
**Fixed:** headline showing through the menu, a tag over the MediVision line on tablets, the thank-you page's columns, stray corner
leaves, the boat on the water, clouds near text on small screens, labels on the GP letter, scan copies and the Refresh list.

**Left for the owner:** the wording of `/experience`. It counts the health days differently, says "conversation" and "coordinator"
for "call" and "case manager", sets headings in Newsreader, and its headline and closing line nearly repeat this page's.

**How speed was measured:** production build behind a local HTTP/2 and brotli proxy that adds the font preload Linux builds emit.
Plain `next start` over HTTP/1.1 reads about 1 s slower. The hero image is the main paint on phones: keep its 680 px file near 40 KB.

## Living islands (2026-12-23)
- **Water:** `living.ts` bends the picture's own reflections with six waves in one shared WebGL canvas, about 30 times a second, repeating
  every 12 s. No video. It goes still if the device drops frames, and is off for reduced motion or without a graphics chip.
- **Building:** the five story islands build with the scroll, from the ground coming into view until the island nears the top, and take
  themselves apart on the way back. Films load only when an island is within two and a half screens of view, and never on Save-Data or 2G. They play
  while they download, from the first third on. Chrome calls far-away servers "3g", so that label is ignored.
- **The hero** is on screen before anyone scrolls, so it builds itself once on arrival. On a slow connection the finished picture shows.
- **Weight:** phones take the small films (0.4 to 0.5 MB an island, 0.75 MB for the hero), wider screens the large ones (1 to 1.8 MB).
- **Checked 2026-12-23:** 420 unit and integration tests, 24 browser tests. Lighthouse mobile performance 97, LCP 2.1 to 2.4 s, CLS 0. Phone-size
  scrolling past the islands with the processor slowed 6 times: median 60 fps, 3 of 237 frames over 50 ms. Not checked: a real phone, Safari, Firefox.
