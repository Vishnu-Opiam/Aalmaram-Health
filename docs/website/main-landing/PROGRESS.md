# Main landing page: progress

Branch `feat/main-landing`, folder `.claude/worktrees/main-landing`. Resume from this file after a context reset.

## State (2026-12-22)
- [x] Research: `research-conversion.md`, `research-seo.md` (search intent, supporting-page plan), `research-ai-crawlers.md`, `claim-sources.md`
- [x] Art direction (`ART-DIRECTION.md`), image style guide (`IMAGE-STYLE-GUIDE.md`)
- [x] Copy (`src/content/site/main.ts`), page (`src/app/(home)`, `src/components/site/home`)
- [x] robots.ts, sitemap.ts, llms.txt, canonical, social tags, structured data, `lang="en-GB"`
- [~] Images: modelled and rendered in Blender by `scripts/islands/`, encoded by `scripts/home-images.mjs` into `public/home`
- [~] Browser checks, tests
- [ ] Fresh critique and fixes  - [ ] Lighthouse  - [ ] Side by side with the experience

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
