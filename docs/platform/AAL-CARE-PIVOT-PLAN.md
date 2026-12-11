# Aal Care Pivot: Build Plan

Status: DRAFT for review, 11 December 2026
Scope: building only (code, data model, platform, website, deployment). Business, legal, tax and clinical work appears here only as **inputs the build waits on**.
Sources (copied into `docs/platform/inputs/aal-care/`):
- Website Positioning Brief (what the site says and shows)
- Part B: Agency Pitch (what agencies get: package, portal, people, pricing, money flow)
- Part A: Foundation (internal background, risks, open questions and owners)
- Aal Care Preventive Health Check (tests, rules, schedule, prices, report credibility)

The older "Preventive Health Check 50+" document is superseded and is **not** a source. It uses an age label, the Health Dossier and a 4-day schedule, all of which are now ruled out.

This plan replaces `PLAN.md` phases 5 to 8 and the Website (W.x) track. Phases 0 to 4 of the old plan stay built and are reused where noted.

---

## 1. What changes, in one page

| Area | Today (Aalmaram Health, on `feat/real-vendors-11-18`) | After the pivot (Aal Care) |
|---|---|---|
| Brand | Aalmaram Health | **Aal Care**. "Aalmaram" survives only as the banyan story |
| What we sell | A custom 40/30/30 health / wellness / culture mix | **One product first: the Aal Care Preventive Health Check**, which takes 3 health days, with the rest of the week spent in Kerala |
| Who buys | Travellers only, through us | **Two channels from day one:** UK travel agencies (white-label or co-branded) and direct travellers |
| Clinical side | Many hospitals, NABH/JCI language, health "core" blocks added by staff | **MediVision** is the single clinical partner (NABL lab). Consultations only, no procedures |
| Medical data | Health Dossier planned | **We hold no medical records.** MediVision collects the questionnaire and gives results directly. The portal shows only "questionnaire complete" |
| Prices | Euros with "≈ £", sample trip totals, "no markup" explanation | **GBP.** The site shows only the health check price and the UK comparison. Agencies see vendor cost and our fee shown separately in their portal and invoice |
| Portal users | Staff (admin) and clients | Staff (admin, case manager, assistant), **agency users**, and travellers |
| Trip building | Staff and the client build the itinerary, with AI drafts | **The agency builds the trip** (or staff, for direct travellers). The system drafts it and a person at the agency approves |
| Money | Payment seam planned, single client payer | **Model B:** the agency pays Aal Care once in GBP and receives one itemised invoice. Deposit and balance |
| Site | 6 pages, noindex, alpha domain | 11 pages plus legal pages, indexable on a proper domain, with the MicroStimuli cues |

**What we keep:** the Next.js / Prisma / Vercel stack, vendor profiles (`Vendor`, `Branch`, `Practitioner`, `Component`, photos), the 100 researched partners, `Trip` / `Itinerary` / `ItineraryItem` / `Booking`, the AI gateway with its fake provider, `AiRun`, `ActivityLog`, the auth patterns, the "Under the banyan" visual language, and the calm editorial portal kit.

**What we retire:** the 40/30/30 planner ("Your mix"), `TripModuleShare` in the UI, euro pricing, the "no markup" and fee copy, sample trip totals, the Health Dossier (P8.2), the NABH/JCI hospital emphasis, client-facing health "core" blocks built by hand, and treatment or procedure vendors in any client or agency view.

---

## 2. Build principles for the pivot (in addition to CLAUDE.md)

1. **Content rules are enforced by code, not by memory.** A copy guard test fails the build on banned wording (see AC0.4).
2. **Every unconfirmed claim has a holding line or stays hidden.** Copy carries a status (`approved`, `holding`, `hidden_until_confirmed`). Nothing that is FIGURE NEEDED or FACT NEEDED renders.
3. **No health data at rest.** No questionnaire answers, results or reports in our database, logs, AI prompts or blob storage. Age band and sex are the only health-adjacent inputs, and only to show the *indicative* test list.
4. **Agency data isolation is a security boundary.** Every query that touches clients, trips, invoices or prices is scoped by `agencyId` on the server, with integration tests for cross-agency leaks, the same way projection-leak tests work today.
5. **Three audiences, three projections.** Staff see everything. An agency sees its own clients, vendor costs and our fee. A traveller never sees vendor costs, our fee or the agency's margin (agency clients), or sees only their quote (direct clients).
6. **Human in the loop stays.** AI drafts trips. A person at the agency (or staff, for direct travellers) approves. Bookings go out only after client confirmation, agency approval and payment rules are met.
7. **Vendors are named only with consent.** No health or wellness vendor other than MediVision is named in any public or agency-facing view until `listingConsentAt` is set.
8. **Consultations only.** The data model makes "procedure" impossible to add to a package or trip.

---

## 3. Phase overview and milestones

| Phase | Name | Ends with | Needed for |
|---|---|---|---|
| **AC0** | Reset and guardrails | Branch, docs, copy guard and brand tokens in place | Everything |
| **AC1** | Public website rebuild | The site from the Positioning Brief, live on a proper domain, indexable | **Milestone A: outreach-ready (mid-January 2027)** |
| **AC2** | The package as a product | Health check package, test rules and health days in the data model, with the site reading from it | Phases 3 to 7 |
| **AC3** | Agencies: accounts, tenancy, branding | Agencies can be onboarded, log in and see only their own data | **Milestone B: first agency signed** |
| **AC4** | Agency trip builder and proposals | An agency builds, prices and sends a branded trip proposal | Milestone B |
| **AC5** | Booking and operations engine | Confirmed trips get booked, tracked live and run by case managers | **Milestone C: first pilot trip** |
| **AC6** | Money: invoices and payments (Model B) | Itemised invoice, deposit and balance, payments recorded | Milestone C |
| **AC7** | Traveller portal rework | The traveller's view of the week, co-branded, no costs leaked | Milestone C |
| **AC8** | During and after the trip | Live timeline, agency summary, feedback and proof capture | **Milestone D: pilot complete** |
| **AC9** | Standards and vetting surfaces | Vetting records and SOP summaries power the trust pages | As SOPs are written |
| **ACX** | Hardening | Security, email, observability, backups | Before real money and real clients |

Order: AC0 → AC1 (ships alone) → AC2 → AC3 → AC4 → AC5 and AC6 in parallel → AC7 → AC8. AC9 runs whenever SOPs arrive. ACX items are scheduled into the phase that first needs them (listed per phase).

**Milestone A is the only one with a date** (outreach in mid-January 2027), so AC0 and AC1 come first and must not wait on the portal work. Agencies will judge the site long before any of them logs in.

---

## 4. Branching and deployment

- **New trunk:** `feat/aal-care` cut from `feat/real-vendors-11-18` (production branch `feat/portal-experience` plus 4 commits: 100 partners and photos). Phase branches stack on it: `feat/ac0-reset`, `feat/ac1-site`, etc.
- **Production today** deploys from `feat/portal-experience` (aalmaram-health-alpha.vercel.app). CLAUDE.md says `main` deploys production. **Human decision:** pick the production branch for Aal Care and fix CLAUDE.md to match. Until then, agents push only to `feat/ac*` branches and use preview deployments.
- **Old open branches** (`feat/vendor-draft-from-website`, `feat/vendor-bulk-branches`, `feat/site-*`, `feat/portal-ux-redesign`, the two `claude/*` worktrees): a human decides whether to merge, port or close each. The plan assumes P1.5 (draft vendor from website) is ported into AC2 if wanted, and the others are closed.
- **Data:** production holds real partner imports and possibly real leads from `/talk`. Every migration preserves existing rows. Destructive drops (for example `TripModuleShare`) happen only after a human confirms production holds nothing worth keeping, the same rule used for `ChangeRequest`.

---

## AC0. Reset and guardrails

Goal: one clean base and automatic enforcement of the content rules before any page is written.

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC0.1 | Trunk branch | Create `feat/aal-care` from `feat/real-vendors-11-18`. Confirm typecheck, tests and build pass as the baseline and record the results | Baseline recorded in PROGRESS |
| AC0.2 | Docs rewrite | Rewrite CLAUDE.md §1 (product), PLAN.md (point to this file), PROGRESS.md (new AC sections; mark retired tasks `[-]` with the reason). Add the pivot rules to CLAUDE.md §4: no health data, agency isolation, vendor listing consent, consultations only | Docs reviewed by a human |
| AC0.3 | Brand tokens | One `src/lib/brand.ts`: `BRAND = "Aal Care"`, `PACKAGE_NAME = "Aal Care Preventive Health Check"`, `CLINICAL_PARTNER = "MediVision"`, accreditation `NABL`. Replace every hard-coded "Aalmaram Health" in titles, metadata, emails, the admin header and reports | `grep "Aalmaram Health" src` returns only the banyan story |
| AC0.4 | Copy guard test | Vitest test that scans user-facing strings (`src/app/(site)`, `src/components/site`, `src/app/trip`, email templates, content files) for banned wording: "medical tourism", "preventative", "Health Dossier", "50+", "no markup", "we send you clients", "your GP will accept", "NABH" (next to MediVision), "before it's too late", the em dash, "Aalmaram Health". Allow-list with a reason per exception | The test fails on a seeded violation and passes on clean copy |
| AC0.5 | Claim registry | `src/content/claims.ts`: every factual or health claim as `{ id, text, status: "approved" \| "holding" \| "hidden", holdingText?, waitingOn, source? }`. Seeded from Brief §3 (approved claims) and §9 (holding lines). Pages render claims only through `<Claim id>`, which hides `hidden` claims and shows the holding text for `holding` ones | Flipping a claim to `approved` changes the page with no other edit |
| AC0.6 | ~~Retire old surfaces (flags)~~ | **Dropped 11 Dec 2026.** The trunk is not production, so old pages reach no visitor during the rebuild; flags would be code written only to be deleted. Each old surface is deleted in the AC1 task that replaces it (AC1.26) | n/a |
| AC0.7 | Vendor scope audit | Script that lists the 100 partners by kind and flags procedure or treatment providers (cosmetic surgery, aesthetic, nail and lash, skin clinics, dental procedure centres, hospitals). Output for human review. No data change yet | Review list handed to Nivedith (blocking input for AC2.6) |

Tests: the copy guard, the claim registry render (unit), baseline e2e.

---

## AC1. Public website rebuild (Milestone A)

Goal: the site in the Positioning Brief, on a proper domain, earning an agency's trust in under a minute. It ships on its own, before any portal change.

### AC1.A Foundations

| ID | Task | Detail |
|---|---|---|
| AC1.1 | Information architecture | Routes: `/` Home, `/health-check`, `/your-week`, `/how-it-works`, `/is-it-safe` (redirect from `/safety`), `/why-kerala`, `/about`, `/for-travel-agencies`, `/talk` (Book a free conversation), `/privacy`, `/terms`. Navigation in this order: The Health Check · Your week · How it works · Is it safe? · Why Kerala · About · For travel agencies, then the "Book a free conversation" button and "My trip". 301 redirects for old anchors (`/#explore`, `/#pricing`) |
| AC1.2 | Content model | Move all copy out of `content.ts` into one file per page under `src/content/site/`, using the claim registry for anything factual. Health check tables come from AC2 data when AC2 lands; until then, from a typed constant taken from the package document |
| AC1.3 | Pricing display | Replace `domain/site/prices.ts` (EUR with ≈ £) with GBP only. One `HealthCheckPrice` value: `holding` ("From £[FIGURE NEEDED]" is never rendered; the block is hidden) until MediVision's international price is approved. Always rendered with the label "Health check price. Accommodation, transfers and trip planning are quoted separately." Delete sample trip totals, fee and "no markup" copy |
| AC1.4 | SEO and indexing | `SITE_INDEXABLE` env flag (default false). When true: remove `noindex`/`nofollow`, add `sitemap.xml`, `robots.txt`, canonical URLs on the production domain, Open Graph images per page, and `Organization` structured data (company details only once approved). Flip only at launch |
| AC1.5 | Domain | Configure the production domain on Vercel and redirect the `vercel.app` host to it. **Input needed:** the domain name, and a human to do the DNS and Vercel settings (agents never change project settings) |

### AC1.B Cue components (MicroStimuli, Brief §4)

All in `src/components/site/cues/`. Each is used wherever the Brief lists it.

| ID | Component | Behaviour |
|---|---|---|
| AC1.6 | `BanyanMark` | SVG mark in three variants (package, report, trust strip). **Input needed:** final artwork. Build with a placeholder drawn from the existing banyan motif |
| AC1.7 | `TrustStrip` | "NABL-accredited lab: the same international standard (ISO 15189) NHS hospital laboratories are accredited to." plus "MediVision, Kochi" plus "Licensed providers, checked in person" and a "What this means" link to `/is-it-safe#nabl`. Placed next to the main CTA. The "checked in person" item is a claim: hidden until AC9 vetting records exist, or approved by a human |
| AC1.8 | `ThreePlusFourBar` | Two-colour bar: three days "Health", the rest "Kerala's history and culture". Accessible (text, not colour alone). Takes `totalDays` (default 7) |
| AC1.9 | `TwoNumbers` | Large, side by side: the UK price for the same tests (£2,560, sourced), then ours, with the source line underneath. Hidden while our price is `holding`. Reads from AC2 package data once it exists |
| AC1.10 | `TakeHomePack` | Image of an English report in UK units and the GP letter. **Input needed:** photo. Hidden until the GP-ready claim is approved (Brief §9) |
| AC1.11 | `RealFace` | Coordinator photo, first name only, "Free · 20 minutes · no obligation". Rendered next to every "Book a free conversation". **Input needed:** photo and first name. Falls back to no photo, not a stock face |
| AC1.12 | `CalmTraveller` hero | One hero image: a person in Kerala light, at ease, results in hand. **Input needed:** photo (licensed or commissioned). Image rules: no hospital, needle, blood or scrubs imagery |
| AC1.13 | One CTA per screen | A layout check in e2e: each viewport-height section holds at most one primary CTA. "Book a free conversation" for travellers, "Become a partner" on the agency page |

### AC1.C Pages

| ID | Page | Sections (Brief §6) | Notes |
|---|---|---|---|
| AC1.14 | Home | Hero, trust strip, what's tested at a glance (3 lines), the 3 + 4 week, two numbers, who does what ("We arrange. MediVision's doctors decide."), what you take home, is this right for you, Kerala's history and culture, for travel agencies (one line), FAQ, closing CTA with a real face | Replaces the homepage, removes "Your mix" and the journeys with prices |
| AC1.15 | The Health Check | What it is and who does it; essential, age and sex, and supporting tests in plain language; how the tests happen (hotel collection, one centre visit); three health days with a sample timetable not tied to the first days of the trip; take-home pack; optional consultations (heart, joints, dental, eyes, clearly secondary); price and UK comparison; health questions (fasting, questionnaire collected by MediVision, what happens if something needs a closer look) | Must not say it replaces the GP or guarantees anything. Package wording must follow the "guidelines" decision (open point 2): until then, avoid "built on UK and international screening guidelines" for the whole package |
| AC1.16 | Your week | History and culture (Kochi, Muziris, arts, festivals, food); Ayurveda (keep the "programmes, never outcomes" wording); retreats, backwaters, tea hills, coast; 2 or 3 sample weeks around the health days, no prices, only bookable experiences | Replaces Explore. Uses the existing photography. Sample weeks come from AC2 week templates |
| AC1.17 | How it works | Keep Talk, Plan, Decide, Travel and the trip page. The questionnaire is collected by MediVision. MediVision gives reports directly. Remove fee and markup text | |
| AC1.18 | Is it safe? | What we check before we suggest anyone (finished text, no "still being written up"); what NABL accreditation means (ISO 15189, NABL and UKAS, mutual recognition, links); we arrange, doctors decide; if something needs a closer look (holding line); our standards (hidden until SOPs exist); four things to do before you go; if something goes wrong; privacy link | `#nabl` anchor for the trust strip link |
| AC1.19 | Why Kerala | Why come here for a health check (access and cost at home, NABL lab, English spoken); Ayurveda; the place; **Kerala through the year** (best and monsoon months; year-round availability hidden until confirmed); practicalities (airports, flights, time difference, visa holding line) | Swap the NABH/JCI hospital emphasis for MediVision and NABL |
| AC1.20 | About (new) | What Aal Care is; the name (Aalmaram, the banyan); clinical partner MediVision (founding year and branches hidden until confirmed); how we work (link to standards); company details | No founder name or profile, no mention of Bibu. **Input needed:** registered name, number, address, phone, email |
| AC1.21 | For travel agencies (new) | Offer the package under your brand or co-branded; what you get (package, portal, team on the ground); why us; how it works in five steps; our standards (hidden until written); agency questions with the holding lines (risk, direct sales, results needing attention, when to travel, visa, trade terms); "We never market to your clients" as a visible line; offer of a sample report pack on request; portal screenshot (**input:** produced in AC4 from demo data); case manager face; **Become a partner** form | Must not say "we send you clients", anything about fees, or "we never undercut you" |
| AC1.22 | Become a partner form | Fields: agency name, contact name, role, work email, phone, website, ABTA number (optional), approximate client volume (choices), message, consent to be contacted. Creates an `AgencyEnquiry` row (new model, see below) and a staff notice. Rate-limited, honeypot, server validation | Reuses the `/talk` action pattern. No auto-reply email until ACX.1 |
| AC1.23 | Book a free conversation | Keep the page. Keep the "please don't include medical records" note. Add the privacy link. UK first in the country list | |
| AC1.24 | Privacy notice and terms | Pages that render approved text from `src/content/legal/`. **Input needed:** the text itself (a lawyer or template, not written by an agent). The page exists with a "being prepared" holding state, and **AC1.4 cannot be flipped until the text is approved** | Never claim compliance |
| AC1.25 | Footer | Banyan story, the disclaimer (Aal Care gives no medical advice, diagnosis or treatment), About, For travel agencies, Privacy, Terms, company details, photo credits, staff sign-in | |
| AC1.26 | Retire old site code | Delete `your-mix.tsx`, `domain/site/mix.ts`, `JOURNEYS`/`PRICING` content, euro price helpers and the `/#explore` list, now replaced | |

### AC1.D Data and admin for the site

- `AgencyEnquiry` model: `id, agencyName, contactName, role, email, phone, website, abtaNumber?, clientVolume, message, consentAt, status (NEW, CONTACTED, QUALIFIED, DECLINED, CONVERTED), agencyId? (set in AC3), createdAt`. Admin list and detail at `/admin/agency-enquiries` with a status change. `ActivityLog` on status change.
- `/talk` enquiries keep creating LEAD clients with `channel = WEBSITE`, now tagged `source = DIRECT`.

### AC1 verification

- e2e: every page renders, navigation order, one CTA per screen, both forms submit and appear in admin, the price block is hidden while `holding`, redirects work.
- Copy guard passes. Lighthouse accessibility ≥ 95 and performance ≥ 90 on Home and The Health Check (mobile).
- Visual check at desktop, tablet and 375 px; reduced motion.
- **Launch checklist (Brief §8)** ticked in PROGRESS, item by item, with the human inputs still missing listed.

---

## AC2. The package as a product

Goal: the health check becomes structured data that the site, the agency builder, invoices and the traveller portal all read from. Today the health part of a trip is a few staff-added blocks.

### Data model (new)

```
HealthCheckPackage   id, code ("ACPHC"), name, version, status (DRAFT, ACTIVE, RETIRED),
                     clinicalPartnerVendorId -> Vendor (MediVision),
                     healthDays (3), summary, approvedByClinicalPartnerAt?
PackageTest          id, packageId, name, plainName, whatItTellsYou, tier
                     (ESSENTIAL, BY_AGE_SEX_HISTORY, SUPPORTING),
                     area (BLOOD, URINE_GUT, HEART, LUNGS, SENSES, SCANS, MEASURE),
                     place (HOTEL_COLLECTION, CENTRE_QUICK, CENTRE_SCAN, CENTRE_SECOND_DAY),
                     typicalMinutes?, preparation?, needsFasting (bool),
                     doctorAdvisedOnly (bool), sortOrder
PackageTestRule      id, testId, sex (ANY, MALE, FEMALE), minAge?, maxAge?,
                     needsHistoryFlag? ("HEAVY_SMOKER", "HIGHER_RISK"), note
                     -- history flags are never stored per traveller, only shown as "if your doctor advises"
PackageTestPrice     id, testId, ukPrivatePriceGbp, ukSourceUrl, ukSourceName,
                     partnerPriceInr, partnerPriceListedAt, partnerSourceUrl
PackagePrice         id, packageId, variant (CORE, MALE, FEMALE), partnerCostGbp
                     (MediVision international price), status (ASSUMED, CONFIRMED),
                     effectiveFrom
FeeSchedule          id, channel (DIRECT, TRADE), amountGbp, perTraveller (true),
                     status (ASSUMED, CONFIRMED), effectiveFrom, agencyId? (override)
HealthDayTemplate    id, packageId, dayNumber (1..3), title, description,
                     items: [{ time, place, what, durationMinutes }] (JSON)
WeekTemplate         id, name, totalDays, healthStartDay, description,
                     items: component ids per day (for "Your week" samples and AI drafts)
FxRate               id, base "GBP", quote "INR", rate, source, takenAt
```

Notes:
- **Prices are `Decimal`.** Partner prices in INR, client and agency prices in GBP, conversion through a stored `FxRate`, frozen on the trip at confirmation (AC6).
- Seed the 33 tests, their rules, the UK prices with sources and the MediVision INR prices from the package document. The ×2 international price is seeded with `status = ASSUMED`. **Assumed prices never render publicly** (the claim registry enforces it).
- `Component` currency moves from EUR to INR for Kerala vendors (data migration, values reviewed by a human; most real partners have no price yet).

### Tasks

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC2.1 | Schema and migration | Models above. Migration preserves existing data. `supabase-postgres-best-practices` loaded first | `migrate dev` clean, seed runs |
| AC2.2 | Domain: indicative test list | `src/domain/health-check/eligibility.ts`: given sex and age, returns the indicative list grouped by tier, with history-dependent tests as "if your doctor advises". Pure, unit-tested against every rule in the package document (PSA men 50+, HPV women to 64, mammogram women 50 to 71, DEXA women 65+, AAA men 65+, LDCT smokers) | Table-driven tests, including boundary ages |
| AC2.3 | Domain: package pricing | `src/domain/health-check/pricing.ts`: core, male and female totals from test prices; UK comparison total; partner cost at a given FX; check that the computed totals match the document (£2,560 / £2,645 / £2,865; ₹27,473 / ₹28,091 / ₹33,583) | Unit tests reproduce the document's figures |
| AC2.4 | Domain: health days scheduler | Places 3 health days in a trip: never on arrival day (rest first), day 1 fasting collection about 7am then the centre, day 2 for doctor-advised tests or free, day 3 results and consultation. Inputs: arrival date and time, departure, chosen start. Output: blocks for the itinerary. Rejects plans where day 3 falls on the departure day without time for the consultation | Unit tests for arrival times, short trips and departure clashes |
| AC2.5 | Admin: package editor | `/admin/health-check`: tests, rules, prices with sources, package price status (ASSUMED / CONFIRMED), health-day templates, fee schedule, FX rate. Changing a CONFIRMED price creates a new effective-dated row (history kept) | Editing flows covered by integration tests |
| AC2.6 | Consultations only | Add `Component.kind` enum: `EXPERIENCE`, `STAY`, `TRANSFER`, `WELLNESS`, `CONSULTATION`, `HEALTH_CHECK`. There is no PROCEDURE value. Optional consultations are `CONSULTATION` components with a `specialty` (HEART, JOINTS, DENTAL, EYES). Deactivate or recategorise the procedure and treatment partners flagged in AC0.7 per the human's review | No procedure can be added through any form or importer, tested |
| AC2.7 | Vendor listing consent | `Vendor.listingConsentAt DateTime?` and `Vendor.publicName` (a generic label such as "Ayurveda centre, Kochi"). Public and agency projections show the real name only if consent is set; MediVision is seeded with consent | Projection tests: without consent, no vendor name appears anywhere outside admin |
| AC2.8 | Week templates | Admin editor for `WeekTemplate` (2 or 3 sample weeks). The site's "Your week" page and the AI drafter read them | Sample weeks render on `/your-week` without prices |
| AC2.9 | Site reads the package | Swap AC1's constants for package data: test tables, timetable, two numbers (only if CONFIRMED), the 3 + 4 bar | Site unchanged visually; content now editable in admin |
| AC2.10 | Retire module mix | Trips no longer carry a 40/30/30 mix. `TripRequirements` keeps summary, pace, must-haves and avoid; add `interests` (history, culture, Ayurveda, backwaters, hills, coast, food). The planner drafts the non-health days from interests. `TripModuleShare` is kept read-only, then dropped after human confirmation | Planner tests updated; no UI shows percentages |
| AC2.11 | (Optional) Port P1.5 | Draft vendor profile from a website, from `feat/vendor-draft-from-website`, if the human wants it for onboarding the ~100 vendors | Only after the Must tasks |

Inputs the phase waits on (build continues with ASSUMED values and hidden claims):
MediVision international price and what it includes; tiers or guideline wording; all results by health day 3; missing prices (DEXA, LDCT, AAA, others); which branch serves international travellers.

---

## AC3. Agencies: accounts, tenancy and branding

Goal: an agency is a first-class tenant. Its staff log in, see only their clients and trips, and their clients see the agency's brand.

### Data model

```
Agency            id, name, tradingName, slug, abtaNumber?, website, country ("GB"),
                  status (PROSPECT, ONBOARDING, ACTIVE, PAUSED, ENDED),
                  brandingMode (OWN_BRAND, CO_BRANDED), logoKey?, brandColour?,
                  clientFacingName, replyToEmail?, enquiryId? -> AgencyEnquiry,
                  feeScheduleId? (trade fee override), createdAt
AgencyUser        id, agencyId, name, email (unique), passwordHash, role
                  (OWNER, AGENT), status, lastLoginAt
AgencyAgreement   id, agencyId, version, acceptedByAgencyUserId, acceptedAt,
                  documentKey (private blob)   -- terms text comes from the lawyer
Client            + ownerChannel (DIRECT, AGENCY), + agencyId? (required when AGENCY),
                  + marketingOptIn (false by default; always false and locked for AGENCY clients)
Trip              + agencyId? (denormalised from Client for scoping and indexes)
User (staff)      roles: ADMIN, CASE_MANAGER, ASSISTANT   (RELATIONSHIP_MANAGER renamed)
```

### Tasks

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC3.1 | Schema and migration | Models above; rename `RELATIONSHIP_MANAGER` to `CASE_MANAGER` with a data migration; existing clients become `DIRECT` | Migration clean, seed has 2 demo agencies with clients each |
| AC3.2 | Agency auth | `/agency/sign-in`, sessions in their own cookie (`AGENCY_COOKIE`), password set through a hashed-token invite link (reuse `access-token.ts`), password reset by staff-issued link, rate-limited sign-in. Separate guard `requireAgencyUser()` | Integration tests for every guard path |
| AC3.3 | Tenancy enforcement | All agency-side reads and writes go through `src/lib/services/agency-scope.ts`, which injects `agencyId` from the session. Ids from the browser are re-checked. A shared test helper runs every agency route and action as agency B against agency A's ids | Cross-tenant leak suite green, added to CI |
| AC3.4 | Onboarding flow (staff) | From an `AgencyEnquiry`: "Create agency" pre-fills `Agency`, invite the first OWNER, status ONBOARDING; the agency accepts the agreement version on first sign-in, then ACTIVE. Staff can pause an agency | e2e: enquiry → agency → invite → sign-in → accept → active |
| AC3.5 | Agency team management | OWNER invites and deactivates AGENTs. Every action is audited | Tests |
| AC3.6 | Branding | Agency settings: brand mode, logo upload (private Blob via the AC5.1 storage seam, served through a signed route), colour, client-facing name. A `BrandContext` resolved per trip: OWN_BRAND shows only the agency; CO_BRANDED shows "Agency, with Aal Care"; DIRECT shows Aal Care. Used by proposals, the traveller portal and system emails | Visual check of all three modes; contrast check on agency colours |
| AC3.7 | Channel protection | `marketingOptIn` cannot be set for AGENCY clients (schema check and form). Any future marketing export excludes them. Agency clients' contact details are visible to case managers only on trips in progress or upcoming | Unit and integration tests; written into the projection tests |
| AC3.8 | Admin views | `/admin/agencies` list and detail (users, clients, trips, agreement, fee override, status). Client and trip lists filter by channel and agency | |
| AC3.9 | Return-booking routing | If an AGENCY client contacts us directly (for example through `/talk` with the same email), the lead is linked to the agency, staff are told, and the agency is notified. No direct sale | Integration test |

Inputs the phase waits on: agreement text (lawyer), trade terms, direct fee vs trade fee decision (the model already holds both).

---

## AC4. Agency trip builder and proposals

Goal: an agency builds a client's week around the package, sees every price, sets its own selling price, and sends a branded proposal.

### Data model

```
Trip              + arrivalAt?, departureAt?, healthStartDate?, hotel/stay notes
ItineraryItem     + source (PACKAGE, CATALOGUE, AGENCY_SUPPLIER), + costGbp (frozen),
                  + costInr?, + agencySupplierName?, + bookedBy (AAL_CARE, AGENCY)
TripQuote         id, tripId, version, travellers, packageVariantPerTraveller,
                  partnerCostGbp, feeGbp, addOnsCostGbp, totalCostGbp, fxRateId,
                  createdAt, supersededAt?
AgencyPrice       id, tripId, agencyId, sellPriceGbp, notes   -- agency-only, never shown to the traveller as a breakdown
Proposal          id, tripId, quoteId, brandMode, shareTokenHash, expiresAt,
                  sentAt?, viewedAt?, clientConfirmedAt?, agencyApprovedAt?
```

### Tasks

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC4.1 | Agency portal shell | `/agency`: Dashboard (trips by status, what needs approval), Clients, Trips, Package (the full package: tests, where, how, cost; read-only), Settings. Dense, like admin, but with the Aal Care look | Navigation e2e |
| AC4.2 | Client and trip creation | Agency adds a client (name, email, phone, sex and age band only for the indicative test list, travellers, dates, interests, notes). No health details collected (form copy says so) | Validation tests; copy guard covers the form |
| AC4.3 | Builder | Reuse `src/components/builder/` with an agency mode. The 3 health days are placed by AC2.4 and locked. The agency adds components (stays, transfers, wellness, culture, optional consultations) from the vetted catalogue, each with its vendor price visible; or adds an **own-supplier line** (name, description, date, cost entered by the agency, marked "booked by agency"). Flights are a note only | e2e: build a 7-day trip with an own-supplier stay |
| AC4.4 | AI draft | "Draft the week": the existing planner (`domain/ai/planner.ts` + `generateStructured`) reworked to fill non-health days from interests, pace and week templates, never suggesting clinical components. Output is a draft the agency user must approve item by item or in one action. `AiRun` recorded; new prompt version; fake provider fixtures; medical-claims assertions | Planner unit tests; fake-provider integration test |
| AC4.5 | Live pricing panel | Per traveller and per trip: MediVision cost, Aal Care fee (shown separately), each add-on at vendor cost, agency-supplier lines (not invoiced by us), total cost to the agency. The agency enters its selling price; margin is shown to the agency only. Recalculated while PLANNING; frozen into a `TripQuote` on approval | Domain unit tests for every combination; projection tests: no fee or cost reaches traveller views |
| AC4.6 | Proposal | Branded web proposal (agency brand mode) with day-by-day plan, what's included, the health days explained, and **only the agency's selling price** (or no price, as the agency chooses). Shared by a token link the agency sends itself (we send nothing to the agency's client at this stage). Print-friendly CSS for PDF | Leak tests on the proposal page |
| AC4.7 | Confirm and approve | The client confirms on the proposal (terms checkbox with versioned text); the agency gets a notice and approves; the trip moves PLANNING → AWAITING_PAYMENT (AC6). Direct travellers follow the same path, with staff as the approver | Status machine tests; e2e golden path |
| AC4.8 | Portal screenshot for the site | Capture the builder with demo data for AC1.21 (Brief §10 asset) | Image committed with demo data only |

---

## AC5. Booking and operations engine

Goal: once a trip is approved and paid as required, bookings go out, are tracked to confirmation, and the case manager runs the trip. The agency sees every step live.

### Data model

```
Booking           (exists) + bookedBy, + vendorCancellationTermsSnapshot (JSON),
                  + dueBy?, + caseManagerId?
BookingEvent      id, bookingId, type (DRAFTED, SENT, VENDOR_REPLIED, CONFIRMED,
                  DECLINED, CHANGED, CANCELLED, NOTE), actorUserId?, at, metadata (ids only)
TripEvent         id, tripId, type, visibleToAgency (bool), visibleToTraveller (bool),
                  title, at, actor   -- the live timeline
Task              id, tripId?, bookingId?, assigneeId, kind, dueAt, doneAt?, note
Vendor            + cancellationTerms (text, structured later), + bookingContactEmail (internal)
StoredFile        id, ownerType, ownerId, key, contentType, size, purpose
                  (AGENCY_LOGO, TRAVEL_DOCUMENT, VENDOR_CONFIRMATION, INVOICE_PDF), createdAt
                  -- never medical documents
```

### Tasks

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC5.1 | File storage seam | Local disk in dev, private Vercel Blob in production (env-gated), signed download route, size and type limits, no medical document purposes allowed (old P8.1) | Integration tests with the local driver |
| AC5.2 | Booking creation | On BOOKING, one `Booking` per Aal Care-booked item; agency-supplier items are skipped and shown as "booked by agency". Health days create MediVision bookings (hotel collection slot, centre visit, consultation) | Integration test |
| AC5.3 | Vendor requests | AI-drafted booking emails (fake provider in tests), a person sends them (`EMAIL_TRANSPORT=log` until ACX.1), `BookingEvent`s recorded, `BOOKING_AUTO_SEND` stays off (old P6.3) | Tests and prompt fixtures |
| AC5.4 | Vendor replies | Staff record replies and confirmation references; declines open a task to replace the item and notify the agency (old P6.4, P6.7) | |
| AC5.5 | Ops board | `/admin/ops`: every live trip by stage, overdue bookings, tasks per case manager and assistant, the day's health-day appointments. Daily cron flags overdue items (flags only) | e2e |
| AC5.6 | Case manager assignment | Each trip gets a named case manager (required before BOOKING) plus optional assistants; shown to the agency as its single contact | |
| AC5.7 | Live timeline for agencies | `TripEvent` feed on the agency trip page: booking confirmed, traveller arrived, health day 1 done, consultation done (no results), etc. Real-time is not required: refresh on load plus a light polling interval | Projection tests: no internal notes, no health content |
| AC5.8 | Trip READY | All Aal Care bookings confirmed → READY; agency and traveller notified (old P6.8) | Status machine tests |
| AC5.9 | Questionnaire status | Case manager or MediVision (later, by API) sets "questionnaire complete" on the trip. The only field is a boolean with a timestamp; the questionnaire link points to MediVision | Schema has no field able to hold answers |

---

## AC6. Money: invoices and payments (Model B)

Goal: the agency pays Aal Care once, in GBP, against one invoice that shows vendor costs at actual cost and our fee separately. Direct travellers pay against the same kind of invoice with the direct fee. Built as seams; the real payment provider and tax treatment wait on the CA.

### Data model

```
Invoice           id, number (sequential, per year), tripId, billTo (AGENCY | CLIENT),
                  agencyId?, clientId?, currency "GBP", fxRateId, status
                  (DRAFT, ISSUED, PART_PAID, PAID, VOID, CREDITED), issuedAt, dueAt
InvoiceLine       id, invoiceId, kind (PACKAGE_PARTNER_COST, ADDON_VENDOR_COST, FEE,
                  ADJUSTMENT), description, vendorId?, quantity, unitCostInr?, unitAmountGbp,
                  amountGbp, isPureAgentCost (bool)
PaymentSchedule   id, invoiceId, kind (DEPOSIT, BALANCE), amountGbp, dueAt
Payment           id, invoiceId, amountGbp, method (BANK_TRANSFER, CARD, OTHER),
                  provider, providerReference, receivedAt, recordedById
CancellationQuote id, tripId, computedAt, lines (JSON from vendor terms), totalGbp
Settings          depositPercent, balanceWeeksBeforeTravel, invoice prefix and company details
```

### Tasks

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC6.1 | Schema and invoice numbering | Gap-free numbering in a transaction; `Decimal` throughout | Concurrency test |
| AC6.2 | Invoice builder | From the frozen `TripQuote`: vendor costs itemised at actual cost (with INR and the FX used), fee as its own line, agency-supplier lines excluded. PDF and web view, agency-branded "bill to", Aal Care company details | Domain unit tests; snapshot of the PDF layout |
| AC6.3 | Deposit and balance | Schedule from settings (deposit at booking, balance N weeks before travel). Trip status gate: BOOKING starts only when the deposit is recorded (configurable per trip by an admin, with an audit entry) | Status machine tests |
| AC6.4 | Payment seam | `PaymentProvider` interface: `fake` (tests), `manual` (staff record bank transfers). A real provider later behind an env var. No provider provisioned by an agent | Tests for both drivers |
| AC6.5 | Agency billing area | `/agency/billing`: invoices, due dates, payment status, downloadable PDFs | Tenancy leak tests |
| AC6.6 | Cancellations | Snapshot each vendor's cancellation terms on booking; a cancellation quote computes what is refundable; staff approve; a credit note is issued | Unit tests on the terms calculator |
| AC6.7 | Client-money flag | Each payment is tagged to the trip's client-money ledger; a report shows held vs paid-out per trip, to support the separate account. Bank integration is out of scope | Report test |
| AC6.8 | Fee decision switch | Direct and trade fee from `FeeSchedule` by channel with an agency override. Both values `ASSUMED` until decided; changing them never alters issued invoices | Tests |

Inputs the phase waits on: CA advice (pure agent conditions, invoice wording, GST registration and LUT, receiving GBP), the fee amounts, the deposit percentage and balance timing, the payment provider choice.

---

## AC7. Traveller portal rework

Goal: the traveller's view of their week, calm and editorial, in the right brand, with nothing internal leaking.

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC7.1 | Brand-aware shell | `/trip` reads `BrandContext` (AC3.6). OWN_BRAND hides Aal Care except on the legally required footer line (wording to confirm); CO_BRANDED shows both | Visual check of three modes |
| AC7.2 | My trip home | Around the 3 + 4 week: what happens next, your health days (dates, the hotel collection time, fasting instructions, the centre address, the consultation time), your case manager (name, face, contact), the rest of the week, travel guide | |
| AC7.3 | Health days page | Indicative test list (AC2.2) labelled "Your MediVision doctor confirms your final list"; preparation; "Questionnaire: complete / still to do", with a link to MediVision; what you take home (approved claims only); what happens if something needs a closer look (holding line) | Copy guard plus a medical-claims check |
| AC7.4 | Day by day | Keep the existing day list. Health-day items are locked. For AGENCY trips the traveller cannot add or remove items; they send a change request to the agency. DIRECT travellers keep add and change before confirmation | Permission tests |
| AC7.5 | Prices in the portal | AGENCY travellers: no prices at all (the agency owns the price). DIRECT travellers: the confirmed total and their invoice, never vendor costs or the fee | Projection-leak tests extended to every new field |
| AC7.6 | Documents | Itinerary PDF, vouchers, travel documents (StoredFile, non-medical only). A visible line: "Your medical reports come directly from MediVision." | |
| AC7.7 | Ask us | Case manager first; the AI assistant answers trip logistics only; safety rules updated (no interpretation of tests, no suggestions of clinical services, escalates anything health-related to "ask your MediVision doctor") | Eval fixtures, safety unit tests |
| AC7.8 | Kerala feed | Decide: keep as "Your week" inspiration (staff-curated only) or remove. Default: keep, curated, Instagram ingestion stays off | Decision recorded |
| AC7.9 | Accessibility | Formal pass on the portal: 18 px type, 48 px targets, keyboard paths, screen reader labels (closes P3.7) | Axe checks in e2e |

---

## AC8. During and after the trip

| ID | Task | Detail | Done when |
|---|---|---|---|
| AC8.1 | In-trip transitions | READY → IN_PROGRESS on arrival (case manager action or date), → COMPLETED after departure (old P7.1) | Status tests |
| AC8.2 | Today view | Traveller: today's plan, pickup times, who to call. Case manager: today across all travellers (old P7.2, P7.4) | |
| AC8.3 | Incidents (non-medical) | Case manager logs logistics incidents (late transfer, room change) with resolution; agency sees a summary line. A medical matter is never recorded beyond "referred to MediVision" | Schema has no free-text medical field; review in code |
| AC8.4 | Agency trip summary | After the trip: what was delivered, bookings, incidents and resolution, feedback score. No results or medical content. PDF plus a portal view | Projection tests |
| AC8.5 | Feedback and proof | Traveller feedback form; separate, explicit consent to quote their words, with photos (the Part B "first completed trip" proof); optional "how did your GP respond" free text with consent. Admin marks items as approved testimonials; the site shows only approved ones, never invented ones | Consent is versioned and audited |
| AC8.6 | Return and repeat | For AGENCY clients, "plan another trip" goes to the agency. For DIRECT clients, a staff task only; no automated marketing until consent and email rules are settled | |
| AC8.7 | Business reports | Trips by channel and agency, conversion from proposal to confirmed, fee revenue, bookings on time, health days rescheduled (old P8.5, minus the AI keep rate unless still wanted) | |

---

## AC9. Standards and vetting surfaces

Runs whenever the SOP conversation produces text. The build makes the trust pages data-driven so they switch on without a redesign.

| ID | Task | Detail |
|---|---|---|
| AC9.1 | Vetting records | `VendorVetting`: vendorId, visitedInPersonAt, visitedBy, licenceChecked (bool), licenceReference (internal), insuranceSeen, notes (internal), nextReviewDue. Admin form on the vendor page. Vendors without a current vetting record cannot be added to new trips |
| AC9.2 | "Checked in person" claim | The trust strip item turns on when every ACTIVE bookable vendor has a current vetting record (or a human approves the claim) |
| AC9.3 | Standards pages | `StandardSummary` (title, summary, version, publishedAt) for the six SOPs: partner onboarding, provider vetting, client journey, serious findings, data handling, complaints. Shown on Is it safe?, For travel agencies and in the agency portal once published |
| AC9.4 | Serious-findings flow | Once the protocol exists: a case-manager checklist on the trip (referral letter given by MediVision: yes/no, agency informed: yes/no). Holds no clinical detail |
| AC9.5 | Complaints | Complaint record with status, owner and response deadline, visible to the agency for its trips |

---

## ACX. Hardening (scheduled into the phases above)

| ID | Task | Needed by |
|---|---|---|
| ACX.1 | Real email: a provider behind `EMAIL_TRANSPORT=smtp` (or an API), `NotificationLog`, templates per brand mode, bounce handling. Provider chosen and provisioned by a human | AC3 (agency invites) |
| ACX.2 | Security: per-tenant authorisation suite in CI, rate limits shared across instances (old X.3), CSRF and session hardening for three cookie types, dependency audit, secrets review | AC3 |
| ACX.3 | Privacy engineering: data inventory (what personal data each table holds), retention jobs, export and erasure for a client on request, logger redaction for new fields. Build the mechanics; never claim compliance (old X.2) | Before real clients (AC5) |
| ACX.4 | Observability: structured logs, error tracking, AI cost view, Vercel metrics on bookings and payments (old X.4) | AC5 |
| ACX.5 | Backups and restore drill for the production database; documented restore steps | Before real money (AC6) |
| ACX.6 | Pagination and performance on admin, agency and ops lists (old X.5) | AC5 |
| ACX.7 | Cookie and analytics: if analytics are added, cookie-free or with a consent banner that defaults to essential only | AC1, if analytics are wanted |
| ACX.8 | Staff review gate for AI drafts (old X.6): resolved by the agency approval step for agency trips; a staff approval step for direct trips | AC4 |

---

## 5. What every phase must leave behind (definition of done)

Same as CLAUDE.md §6, plus for the pivot:
- The copy guard passes and the claim registry has no claim rendered without `approved` or `holding` status.
- Projection-leak tests cover every new field, with three projections: staff, agency, traveller.
- The cross-tenant suite covers every new agency route and action.
- Seed data demonstrates the phase with 2 demo agencies, 3 demo clients (one direct) and fictional vendors suffixed `(demo)`. Real partner data stays in `data/partners/` and is imported only by production builds.
- e2e golden path for the phase, plus empty, error and 375 px views checked in the browser pane.
- PROGRESS.md updated, with inputs still missing listed under Blockers.

---

## 6. Inputs the build waits on (who and when)

| Input | Owner (Part A) | Blocks | Build workaround |
|---|---|---|---|
| Production branch decision; domain name, DNS and Vercel settings | Vishnu / Nivedith | AC1.5, launch | Preview deployments |
| Company details (registered name, number, address, phone, email) | Nivedith | AC1.20, AC1.25, AC6.2 | Hidden block |
| Privacy notice and terms text | Nivedith with a lawyer | AC1.24, indexing (AC1.4) | "Being prepared" holding page; indexing stays off |
| Photos: calm traveller hero, coordinator face, take-home pack; banyan artwork | Nivedith | AC1.6, AC1.10 to AC1.12 | Placeholder art; no stock faces |
| MediVision international price and what it includes | Bibu | AC1.9, AC2, AC4.5, AC6 | ASSUMED values, never public |
| Tiers or guideline wording | Bibu and MediVision doctors | AC1.15, AC2 | Neutral wording, no "guideline-based" for the whole package |
| Results by health day 3; year-round availability; branch for international travellers | Bibu | AC2.4, AC1.19 | Hidden claims; scheduler configurable |
| GP-ready format (UK units, GP letter, scan copies) | Bibu | AC1.10, AC7.3 | Claim hidden |
| MediVision facts (founding year, branches, NABL certificate and scope) | Bibu | AC1.20 | Hidden |
| Procedure and treatment vendor review (AC0.7 list) | Nivedith | AC2.6 | Flagged vendors hidden from agency and traveller views |
| Vendor listing consent, vendor agreements (8 to 12 for the first package) | Nivedith | AC2.7, AC4 | Generic public names |
| Direct fee vs trade fee, fee amounts | Nivedith | AC6.8, agency copy | Both stored as ASSUMED |
| Agreement text, risk and insurance position | Nivedith with a lawyer | AC3.4 | Versioned placeholder agreement, demo only |
| CA advice: invoicing, pure agent, GST, receiving GBP | CA | AC6 go-live | Fake and manual payment drivers |
| SOPs | Nivedith | AC9 | Sections hidden |
| Serious-findings protocol | Bibu | AC7.3, AC9.4 | Holding line |
| Email provider choice | Vishnu / Nivedith | ACX.1 | `log` transport |
| Visa guidance | Immigration adviser | Site holding line | Holding line |

---

## 7. Risks to the build

1. **Scope versus the January date.** AC1 must ship alone. If the portal phases start first, the site misses outreach. Mitigation: AC1 has its own branch and PR, and nothing in AC1 depends on AC2 to AC9.
2. **Tenancy bugs leak one agency's clients or margins to another.** Mitigation: scoped service layer, cross-tenant suite in CI, no direct Prisma calls from agency routes (lint rule).
3. **Health data creeping in** through free-text fields (notes, chat, incidents). Mitigation: labels say "no health details", logger redaction, AI chat safety rules, review of every free-text field in AC phases.
4. **Assumed prices leaking** into public copy or a proposal. Mitigation: price status on every price row; the public and proposal renderers refuse ASSUMED values.
5. **Too many old branches and worktrees.** Mitigation: the AC0 branch decision closes or ports each one.
6. **Two production paths** (`main` per CLAUDE.md, `feat/portal-experience` in practice). Mitigation: resolve in AC0 before the first AC merge.

---

## 8. Suggested first sprint (AC0 plus the start of AC1)

1. AC0.1 to AC0.7: trunk, docs, brand tokens, copy guard, claim registry, vendor scope audit.
2. AC1.1 to AC1.3: routes and navigation, content files, GBP price block (hidden).
3. AC1.6 to AC1.13: the cue components with placeholders.
4. AC1.14, AC1.15, AC1.21, AC1.22: Home, The Health Check, For travel agencies and the partner form (the pages an agency sees first).
5. Then the remaining pages, legal holding pages and the launch checklist.
