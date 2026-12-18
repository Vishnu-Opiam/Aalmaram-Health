# Aal Care landing page · 06 · Implementation readiness checklist

Status: draft v2, 18 December 2026. Not committed. Building starts when every **A** item is ticked. **B** items can arrive during the build, because their sections are gated and the page reads correctly without them.

## A · Needed before building

- [ ] **A1 · Direction signed off.** You approve the hills-to-sea spine, the painted performers in K8, and the hornbill as the guide.
- [ ] **A2 · Display font.** Newsreader (recommended, has an italic) or Gambarino (no change, captions move to General Sans).
- [x] **A3 · The look.** Hyperrealist oil painting. The first hornbill test was approved on 18 Dec (`incoming/AAL-00P_approved.webp`); assets are generated in focus and depth of field is added in code.
- [ ] **A4 · Priority 1 assets generated and chosen.**
  - Hills: AAL-01, 01M, 02, 03
  - Hornbill: AAL-04A, B, C
  - Falls: AAL-06, 06M, 07
  - Backwaters: AAL-08, 08M, 08b, 09A, 09B
  - Banyan: AAL-12, 12M, 13
  - Art forms: AAL-18, 18M, 19
  - Shared: AAL-24, 25, 26

  AAL-00P is approved, so these can start now.
- [ ] **A5 · Priority 2 assets.**
  - Old port: AAL-10, 10M, 11a to 11e
  - The week: AAL-14, 15, 16
  - Coast: AAL-17, 17M
  - Art forms: AAL-20P, 20A, 20B, 21, 23
  - Night banyan: AAL-22, 22M

  These can follow while K1 to K3 are built.
- [ ] **A6 · Performers.** Confirm painted performers are fine in K8. The fallback, if not, is costume-and-lamp still lifes (crown on a stand, the lamp, the chenda).
- [ ] **A7 · Branch.** OK to branch `feat/landing-hills-to-sea` from `origin/feat/portal-experience` and open a PR into it. You or Nivedith merge; I never do.

## B · Needed before launch (gated sections)

| ID | What | Who | Without it |
|---|---|---|---|
| B1 | The Refresh story's lines (dental, hair and skin, ENT and eye, tailoring?) and whether it belongs on the homepage at all, given the no-treatment rule | Nivedith | Story shows "Optional, booked around your health days" with no list, or is dropped to four |
| B2 | Founders: names, photos, permission | Nivedith | Founders block hidden |
| B3 | Bookable venues for the Kathakali evening, Kalaripayattu and Mohiniyattam, so every art form shown can really be booked | Nivedith | That art form's "you can see it" line is dropped; the art form stays as culture |
| B4 | Coordinator photo and first name (REAL-1) | Nivedith | "Talk to us" without a name; no face |
| B5 | Take-home pack photograph (REAL-2) | Bibu / MediVision | K5c is typographic |
| B6 | Banyan mark as vector (REAL-3) | Designer | The current placeholder mark |
| B7 | Health check price | Nivedith | The two numbers hidden |
| B8 | Source for the UK £2,560 comparison | Nivedith | The two numbers hidden |
| B9 | GP-ready format confirmation (`gpReadyFormat`) | MediVision | Line hidden |

### New claims to add as `hidden` and source

| ID | Text | Source needed |
|---|---|---|
| `riversWest` | Most of Kerala's 44 rivers run west from these hills to the sea | Kerala government water resources figure |
| `kuttanadBelowSea` | In Kuttanad, people farm below sea level | Kerala Tourism or the FAO GIAHS listing |
| `tradingCoast` | Kerala has welcomed travellers for two thousand years, with the per-era captions | Muziris Heritage Project or Kerala Tourism |
| `healthyResultsLimit` | Healthy results mean the main risks are low. No health check can rule out every condition | The preventive-health-check doc (Bibu's wording) |
| `ukTimeComparison` | The brochure's time comparison | A source, or it stays hidden |

## C · Done once building starts (in the blueprint's build order)

- [ ] Tokens, fonts, `chapter` wrapper, observer, leaf-edge mask, lite mode
- [ ] `SiteMotion` lazy-loads GSAP and skips `/`
- [ ] K1 passes Lighthouse mobile ≥ 90 and the real-phone check before any other chapter is built
- [ ] Each chapter checked at 360, 768, 1024, 1440 and 1920 px, in reduced motion, lite mode and without JavaScript
- [ ] One call to action per screen (Playwright)
- [ ] Copy guard and hidden-claims test green
- [ ] Byte budgets (05 §5) met after a full scroll
- [ ] The art forms read by someone from Kerala for accuracy before launch (costume, names, respect)
- [ ] PR with screenshots and measured numbers
