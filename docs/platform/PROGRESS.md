# Platform Build — Progress Tracker

> Maintained by the implementing agent. Update this file in the same commit as the work.
> Status keys: `[ ]` todo · `[~]` in progress · `[x]` done · `[!]` blocked (see Blockers)
> Full task descriptions and acceptance criteria: `docs/platform/PLAN.md`.
> Domain model: `docs/platform/class-diagram.md` (v1, 15 Oct 2026).

## Current focus

- **Aal Care pivot** (agreed 10 Dec 2026). Plan: `docs/platform/AAL-CARE-PIVOT-PLAN.md`. Sources: `inputs/aal-care/` (local only).
- Phase: AC2 to AC6 built on `feat/ac2-package` (stacked on `feat/ac1-site`): the package as data; agencies as
  tenants with their own portal at `/agency`; agency trips, pricing and proposals; booking and operations; invoices
  and payments; the traveller portal rework (AC7); during and after the trip (AC8). AC9 (standards and vetting)
  on `feat/ac9-standards`, stacked on `feat/ac2-package`. Next: ACX (hardening)
- Branch: `feat/aal-care` (trunk, cut from `feat/real-vendors-11-18` at `51b7b63`); AC1 on `feat/ac1-site`; AC2 to AC8
  on `feat/ac2-package` (PR #18); AC9 on `feat/ac9-standards`
- Last updated: 2026-12-15

## Aal Care pivot (phases AC0 to AC9, ACX; tasks and acceptance criteria in `AAL-CARE-PIVOT-PLAN.md`)

Pre-pivot Phases 5 to 8 and the Website track below are **superseded**: their remaining work moves into the AC phases
(payment → AC6, booking → AC5, in-trip and post-trip → AC8, website → AC1). P8.2 Health dossier is dropped
(no medical records). Phases 0 to 4 stay as built and are reused.

### AC0 — Reset and guardrails
- [x] AC0.1 Trunk `feat/aal-care` + baseline (below)
- [x] AC0.2 Docs: CLAUDE.md (product, branch rule, pivot rules), PLAN.md marked pre-pivot, this file
- [x] AC0.3 Brand: `src/lib/brand.ts`; "Aalmaram Health" → "Aal Care" in titles, metadata, portal, admin, reports, errors, AI prompts (versions bumped), email sender default
- [x] AC0.4 Copy guard `tests/unit/copy-guard.test.ts` + shrinking baseline (`copy-guard.baseline.json`: 27 em dashes, 4 markup, 3 NABH, 3 JCI, 2 euro, in 10 files; AC1 clears them)
- [x] AC0.5 Claim registry `src/content/claims.ts` + `claim()` + tests
- [-] AC0.6 Legacy flags — dropped (Decisions, 2026-12-11)
- [x] AC0.7 Vendor scope audit `scripts/vendor-scope-audit.mjs` → `vendor-scope-audit.md` (for Nivedith's review)

### AC1 — Public website rebuild (Milestone A)
- [x] AC1.1 Routes and navigation (`/safety` 301 to `/is-it-safe`). Old `/#explore` and `/#pricing` anchors cannot be
  redirected: the part after `#` never reaches the server; they now land on the homepage top
- [x] AC1.2 Copy in `src/content/site/` (photos, health-check tables, shared, home, pages); facts through `claim()`
- [x] AC1.3 Price block: GBP only, hidden while `healthCheckPrice` is not approved; euro helpers and "no markup" gone
- [~] AC1.4 `SITE_INDEXABLE` (default false), `robots.ts`, `sitemap.ts`, `metadataBase`. Open Graph images, canonical
  URLs and `Organization` data wait for the domain and company details
- [!] AC1.5 Domain (human: name, DNS, Vercel settings)
- [x] AC1.6–AC1.11 Cues in `src/components/site/cues.tsx`: BanyanMark (placeholder art), TrustStrip (vetting item
  hidden), ThreePlusFourBar, TwoNumbers (hidden), TakeHomePack (hidden), RealFace (line only until name and photo)
- [!] AC1.12 Calm-traveller hero: the lake photo stays until the photograph arrives
- [x] AC1.13 One primary CTA per section (`data-cta="primary"`, checked in e2e)
- [x] AC1.14–AC1.21, AC1.23, AC1.25 Pages and footer: Home, The Health Check, Your week, How it works, Is it safe?,
  Why Kerala, About, For travel agencies, Book a free conversation (privacy link), footer (company block hidden until
  `COMPANY` is set)
- [x] AC1.22 Become a partner: `AgencyEnquiry` model + migration, rate limit, honeypot, staff notice, ActivityLog,
  `/admin/agency-enquiries` with status changes, integration test
- [~] AC1.24 Privacy and terms: "being prepared" holding pages; the text is a human input
- [x] AC1.26 Retired: `your-mix`, `explore-list`, `why-chapters`, `domain/site/mix.ts`, `prices.ts`, `(site)/content.ts`
  and their tests
- [x] AC1.D `/talk` leads tagged DIRECT (`Client.ownerChannel`, AC3)
- [ ] AC1 launch checks: Lighthouse (mobile), tablet and reduced-motion pass, Brief §8 launch checklist

### AC2 — The package as a product
- [x] AC2.1 Schema + migration `health_check_package` (package, tests, rules, test prices, effective-dated package
  prices and fees, health-day templates, week templates, FX rates; `Component.kind`/`specialty`,
  `Vendor.listingConsentAt`/`publicName`, `TripRequirements.interests`). Existing components get a kind from their
  module in the migration. `prisma/seed-package.ts` loads the package document (create-only; also runs on Vercel
  production builds so production gets the package without demo data)
- [x] AC2.2 `domain/health-check/eligibility.ts`: indicative list by sex and age (or age band), history tests as "if
  your doctor advises"; table-driven tests with boundary ages
- [x] AC2.3 `domain/health-check/pricing.ts`: totals reproduce the document (£2,560 / £2,645 / £2,865;
  ₹27,473 / ₹28,091 / ₹33,583); FX conversion; price in force by date
- [x] AC2.4 `domain/health-check/schedule.ts`: never on arrival day; day 3 on departure day only with 5 hours after
  the consultation; tests for arrival, short trips and departure clashes
- [x] AC2.5 `/admin/health-check`: prices (new effective-dated rows, ASSUMED / CONFIRMED), fees per channel (agency
  override), FX rates, tests (`/tests/[id]`: wording, prices with sources, rules), health days, settings; integration
  tests for the editing flows
- [~] AC2.6 `Component.kind` without a PROCEDURE value; consultations carry a specialty; schema, form and DB reject a
  procedure (tested). Deactivating the flagged partners waits on Nivedith's review (Blockers)
- [x] AC2.7 Listing consent: masked vendors show a generic label and an opaque `p-<id>` slug, lose description,
  highlights and website, and their feed posts are hidden; consent set on the vendor page (logged). Projection tests
- [x] AC2.8 Sample weeks in `/admin/health-check/weeks` (health components refused, health days dropped, a photo per
  day); `/your-week` renders them without prices, falling back to its own two weeks when none are set up
- [x] AC2.9 Site reads the package through `services/site-package.ts` (cached, 5-minute refresh; falls back to the
  package document if the database is unreachable): test tables, timetable, and the two numbers only when both the
  core price and the direct fee are CONFIRMED
- [~] AC2.10 Module mix retired from the UI (requirements form and builder); `interests` recorded instead.
  `TripModuleShare` kept read-only. The AI extraction and planner still use the old mix until AC4.7 redrafts them
  from interests and sample weeks
- [ ] AC2.11 (Optional) Port P1.5

### AC3 — Agencies: accounts, tenancy, branding
- [x] AC3.1 Schema and migration `agencies`: `Agency`, `AgencyUser`, `AgencyAgreement`, `Client.ownerChannel /
  agencyId / marketingOptIn`, `Trip.agencyId`, `FeeSchedule.agency` FK; `RELATIONSHIP_MANAGER` renamed in place to
  `CASE_MANAGER` (`ALTER TYPE … RENAME VALUE`, no data rewrite) plus `ASSISTANT`; database checks for channel ↔ agency,
  no marketing for agency clients, and brand colour format. Seed: two demo agencies with travellers and trips
- [x] AC3.2 Agency auth: `/agency/sign-in` (rate-limited per IP and per account, one generic error), own cookie and
  audience, invite and reset by single-use hashed link (72 h), `getCurrentAgencyUser` / `requireAgencyUser` /
  `requireAgencyOwner` / `requireAgencyPage`; a password reset, deactivation or a paused agency signs people out
- [x] AC3.3 Tenancy: agency-side reads through `agency-scope.ts` (agency from the session, explicit selects, other
  agencies' ids → not found); writes check the agency in the service. Leak suite in `tests/integration/agencies.test.ts`
- [x] AC3.4 Onboarding: "Create agency" on a qualified request (prefill, owner invited, request CONVERTED); agreement
  page on first sign-in activates the agency; staff pause, resume, end
- [x] AC3.5 Team: owners invite and deactivate agents (not owners, not themselves); staff cannot remove the last owner
- [~] AC3.6 Branding: mode, client-facing name, colour (4.5:1 contrast checked), reply-to, logo upload to private
  storage served by `/agency-logo/[id]` to staff, the agency and its travellers only; `BrandContext` built. Its use in
  proposals, the traveller portal and emails lands with AC4 and AC7
- [x] AC3.7 Channel protection: marketing consent refused for agency travellers (form, action, database); staff see
  their contact details only while a trip is upcoming or under way (list, detail, portal panel; edit page closed)
- [x] AC3.8 Admin: `/admin/agencies` list and detail (people, travellers, trips, agreement, own fee rate, status);
  client and trip lists filter by owner
- [x] AC3.9 Return-booking routing: a `/talk` request from an agency's traveller stays theirs, staff are warned not to
  sell, the agency is emailed, `client.agency_client_contacted_us` logged; new website leads are DIRECT

### AC4 — Agency trip builder and proposals
- [x] AC4.1 Agency portal shell: Home (what waits for approval), Trips, Travellers, Package (tests, how the days run,
  cost per variant; read-only), Team, Brand
- [x] AC4.2 Traveller and trip creation: name, email, phone, country, sex and age band only (form says no health
  details); trip dates, flight times (a note), travellers, interests, stay notes
- [x] AC4.3 Builder in agency mode: health days placed by the AC2.4 scheduler and locked (server refuses moving,
  removing or adding health-check blocks); catalogue add-ons at vendor price; own-supplier lines (not invoiced by us)
- [x] AC4.4 AI "Draft the free days": fills only days that are neither arrival nor health days, from interests and
  pace, never clinical; new prompt `week-draft-2026-12-14.1`, fake provider, `AiRun` recorded; suggestions must be kept
  (one action) or removed before a proposal can be shared
- [x] AC4.5 Live pricing: clinic cost and our fee per traveller, add-ons converted at today's rate, own suppliers,
  what the agency pays us, all-in cost, selling price, margin; frozen into a versioned `TripQuote` when shared
- [x] AC4.6 Proposal: `/proposal/<token>` in the agency's brand (logo by link), day by day, health days explained,
  only the selling price or none; noindex, no-referrer, no-store; print-friendly
- [x] AC4.7 Confirm and approve: traveller accepts versioned terms; agency notified and approves; plan locks and the
  trip moves to awaiting payment. Direct travellers: staff place health days, share and approve on the admin trip page
- [x] AC4.8 Builder screenshot with demo data: `docs/platform/screenshots/agency-builder-demo.png`

### AC5 — Booking and operations engine
- [x] AC5.1 File storage: `StoredFile` (purposes AGENCY_LOGO, TRAVEL_DOCUMENT, VENDOR_CONFIRMATION, INVOICE_PDF; none
  medical) over the AC3 storage seam; PDF or image by first bytes, ≤ 5 MB, our own keys; staff-only download route
  `/admin/files/<id>` (always an attachment)
- [x] AC5.2 Booking creation: "Payment received: start booking" moves AWAITING_PAYMENT → BOOKING and creates one
  booking per item with a due date and the vendor's cancellation terms copied; agency supplier lines are never booked
  and show as "Booked by your agency"; health-day items become MediVision bookings
- [x] AC5.3 Vendor requests: AI drafts (prompt `booking-request-2026-12-14.1`, fake provider, `AiRun` with lengths
  only); the model never sees the guest's name (`{{guest}}` filled in at send); a person edits and sends to the
  vendor's booking email (`EMAIL_TRANSPORT=log`); medical wording refused; nothing is sent automatically
- [x] AC5.4 Vendor replies: confirmed (reference, optional file), declined (task to the case manager, agency emailed),
  cancelled, or an internal note; each a `BookingEvent`
- [x] AC5.5 Ops board `/admin/ops` and daily `/api/cron/ops` (flags overdue bookings once, opens a follow-up task,
  sends nothing)
- [x] AC5.6 Case manager (required before booking) and assistants; shown to the agency as its contact
- [x] AC5.7 Agency timeline: `TripEvent` titles written by code from fixed wording; agency page polls every minute
  while booking or travelling
- [x] AC5.8 READY when every live booking is confirmed; agency (or a direct traveller) emailed
- [x] AC5.9 Questionnaire: `Trip.questionnaireCompletedAt` only; link from `MEDIVISION_QUESTIONNAIRE_URL`

### AC6 — Money: invoices and payments (Model B)
- [x] AC6.1 Migration `invoices_payments`: invoices, lines, schedule, payments, money out, cancellation quotes,
  billing settings; numbers `AAL-YYYY-0001` from a per-year counter row taken inside the issuing transaction (no gaps,
  no reuse; void invoices keep their number); amount, currency and credit-note checks in SQL
- [x] AC6.2 Invoice builder from the proposal's frozen quote breakdown: package (partner) and add-ons at cost (local
  currency and the rate copied), our fee on its own line, agency suppliers never invoiced; refused if the plan or total
  no longer matches. Web view and PDF (`pdf-lib`) for staff and the agency; bill-to and company details copied at issue
- [x] AC6.3 Deposit and balance from Billing settings (30% now, balance 6 weeks before travel, planning figures).
  Booking needs the invoice and the deposit; it starts by itself when the deposit is recorded. An admin can start
  without it (audited)
- [x] AC6.4 `PaymentProvider` seam (`PAYMENT_PROVIDER`): `manual` (bank transfer instructions, staff record payments)
  and `fake` (tests; refused in production). A provider's confirmation is counted once (`provider` + reference)
- [x] AC6.5 `/agency/billing`: invoices, next due date, status, invoice page and PDF; scoped to the agency
- [x] AC6.6 Whole-trip cancellation: numeric vendor terms (free hours, late charge %) copied onto each booking; the
  quote shows a refund per line with its reason; staff approve or discard; approval cancels trip and bookings, opens
  a task per vendor booking and issues a credit note
- [x] AC6.7 Client money: payments in, vendor payouts and refunds out per trip; report on `/admin/billing`
- [x] AC6.8 Fees stay in `FeeSchedule` (channel + agency override, ASSUMED); issued invoices copy their amounts and
  never change (tested)

### AC7 Traveller portal rework
- [x] AC7.1 Brand-aware shell: header name (and logo), "with Aal Care" when co-branded, page titles and the footer
  line from the traveller's agency; Aal Care is named only in the footer line under an own brand
- [x] AC7.2 My trip: the trip's case manager first (else the relationship manager); "Where we are" and the next step
  never offer shaping or confirming to an agency's traveller; links to Health days and Documents
- [x] AC7.3 Health days page `/trip/health`: each day's times and places (hotel collection, centre address), fasting,
  indicative tests for the traveller's sex and age band labelled "Your MediVision doctor confirms your final list",
  preparation, questionnaire status and link, take-home items, the approved holding line for a closer look
- [x] AC7.4 Day by day: health-day items stay locked; an agency's traveller cannot add, move, remove, confirm or
  draft (refused in the services, tested) and sends their agency a change request instead; direct travellers keep
  shaping until they confirm
- [x] AC7.5 Prices: none for an agency's traveller (projection nulls `price` and `total`; no catalogue sent to the
  page); a direct traveller sees the total and their own invoices (`/trip/invoices/<id>`, PDF), never vendor costs
- [x] AC7.6 Documents `/trip/documents`: itinerary PDF (no prices), travel documents staff upload on the trip
  (`StoredFile` purpose `TRAVEL_DOCUMENT`, downloads scoped to the trip's traveller), direct invoices, and "Your
  medical reports come directly from MediVision."
- [x] AC7.7 Ask us: case manager first; health questions (now also specialists, extra tests and scans) get "ask your
  MediVision doctor" before any model call; prompt `client-chat-2026-12-14.2` is logistics only, names no company,
  suggests nothing for agency travellers. No eval harness on this branch: the cases are a fixture table in
  `tests/unit/traveller-portal.test.ts`
- [x] AC7.8 Kerala feed kept, staff-curated; Instagram ingestion stays off (Decisions)
- [x] AC7.9 Accessibility: 18 px body, 48 px targets on new controls, labelled forms and regions; axe (WCAG 2 A/AA)
  on the portal pages in `tests/e2e/portal.spec.ts`

### AC8 During and after the trip
- [x] AC8.1 In-trip transitions: the daily ops run moves READY → IN_PROGRESS on the first day and IN_PROGRESS →
  COMPLETED after the last (Kerala calendar, catches up if a run is missed); milestones still do it by hand. Both
  write a fixed-wording timeline line and an `ActivityLog` row
- [x] AC8.2 Today: `/trip/today` (the day's items, pickups first-class, first thing tomorrow, who to call; health
  questions to MediVision); `/admin/ops` "Today" lists every traveller's items with phone, case manager, pickup and
  health-day flags, with an "Only my trips" filter
- [x] AC8.3 Incidents on the admin trip page: logistics kinds only, staff note refused if it carries health wording,
  a referral to MediVision has no note (also a SQL check). The agency timeline gets one fixed line
  ("Late transfer on day 3: being handled", "Referred to MediVision on day 4")
- [x] AC8.4 Agency trip summary `/agency/trips/<id>/summary` and PDF once completed: what was delivered by day,
  booking counts, incident lines, milestones, feedback score, and the line that results go to the traveller only
- [x] AC8.5 Feedback `/trip/feedback` from the last day: score, words, the GP's response (staff only), photos (up to
  three, images only). Three separate consents stamped with wording version `2026-12-holding`, each withdrawable;
  a changed comment or withdrawn quote consent takes the quote off the site. Staff approve with an attribution at
  `/admin/feedback`; the homepage shows approved, consented quotes only
- [x] AC8.6 "Plan another trip": an agency traveller's request goes to the agency inbox; a direct traveller's makes
  one open staff task (`PLAN_NEXT_TRIP`, deduplicated), assigned to the relationship manager or case manager
- [x] AC8.7 `/admin/reports`: trips by channel and stage, proposal → approved, fee revenue (issued less credit
  notes, void left out), bookings confirmed on time, health days placed and placed again

### AC9 Standards and vetting surfaces
- [x] AC9.1 `VendorVetting` (visit date, who, licence checked, licence reference and notes internal, insurance seen,
  next review). Recorded on the vendor page (`#vetting`); the vendor list has a Vetting column. A vendor is checked
  while its latest record has the licence checked and the review date has not passed. Unchecked vendors' items cannot
  be added to a trip (staff builder, traveller, agency health days) and drop out of the library, Explore and the AI
  planner; items already on a trip stay
- [x] AC9.2 The trust strip's "Licensed providers, checked in person" turns on when every active vendor with an active
  item is checked (or when the claim is approved in `claims.ts`); `/admin/standards` says whether it shows and who is
  missing
- [x] AC9.3 `StandardSummary` for the six procedures, edited and published at `/admin/standards`; shown on Is it
  safe?, For travel agencies and the agency's package page once published. Saving refuses medical and compliance claims
- [x] AC9.4 Serious-findings checklist on the admin trip page (in progress or completed trips): referral letter given,
  agency informed (agency trips only). Two yes/no answers and no text; staff only
- [x] AC9.5 Complaints on the admin trip page: who raised it, owner, respond-by date (5 days by default), status
  OPEN → RESPONDED → CLOSED with a response. Health wording refused. Ops lists open ones (overdue first); the agency
  sees its own trips' complaints, owner, date and our response

### ACX Hardening
- [x] ACX.2 Security: rate limits now live in Postgres (`RateLimitBucket`, one atomic upsert, hashed keys, purged by
  the daily run), shared by every instance. GitHub Actions `CI` runs typecheck plus unit and integration tests
  (the cross-tenant suite included) against a throwaway Postgres on every push and PR. `npm audit fix`: Next
  15.5.29 (image-optimiser RCE and cache poisoning), cross-spawn, sharp, source-map-js; Zod 4.6.7 forced for nested
  copies. Secrets sweep of tracked files and history: clean. CSRF and sessions reviewed (Decisions)
- [x] ACX.6 Pagination (50 a page, `?page=`, filters kept) on admin clients, trips, components, billing and feedback,
  and the agency's trips, travellers and billing. Invoices and feedback were silently capped at 200 before. Ops,
  modules, catalogues, vendors, agencies and enquiries stay unpaged (bounded by live work or small)
- [x] ACX.3 Privacy engineering: `docs/platform/data-inventory.md` (what each table holds, who sees it, what happens
  to it). Client page → Privacy: "Download their data" (JSON, any staff) and "Erase personal data" (admins, with
  confirmation; refused while a trip is being paid for, booked or travelled). The daily run erases website leads with
  no trip and drops agency enquiries that never became an agency, 24 months after the last change (holding period).
  Logger redaction now covers contact details and the AC5 to AC9 free text. Mechanics only: no compliance claim
- [x] ACX.8 Staff review gate for AI drafts: on a direct trip the traveller cannot confirm while an AI-suggested
  activity is newer than the last staff approval (`Itinerary.aiReviewedAt`). The trip page shows "AI suggestions need
  your check" with "Approve suggestions"; approving emails the traveller ("Ready to confirm"). Agency trips keep the
  agency's own approval (AC7). Golden-path e2e now includes the approval
- [~] ACX.1 Real email: every send now writes a `NotificationLog` row (message kind, transport, SENT/FAILED, SHA-256
  of the recipient; no address or words), kept 24 months. The provider, per-brand templates and bounce handling wait
  for the provider choice (Blockers); `EMAIL_TRANSPORT` stays `log`
- [~] ACX.4 Observability: logs were already structured JSON with redaction; `src/instrumentation.ts` now logs every
  unhandled server error (route pattern, never the URL, which can carry tokens). `/admin/ai-runs` shows usage over 30
  days by task and model (calls, failures, tokens). An error tracker and booking/payment metrics wait for a human
  choice (Blockers)
- [!] ACX.5 Backups and restore: `docs/platform/restore-runbook.md` (Neon point-in-time branch, check, delete; a
  real restore; what a restore does not bring back) and `npm run db:restore-check`, a read-only check of a restored
  database (last migration, newest audit and payment rows, every table's count), tried on the local database. The
  production drill needs a person with Neon access (Blockers)
- [x] ACX.7 Cookies and analytics: none added. Three httpOnly session cookies, set at sign-in only; one
  sessionStorage key for the portal intro; Unsplash and feed photo hosts see visitors' IPs (written up in
  `data-inventory.md`). A homepage e2e fails if a public page ever sets a cookie or calls an unknown host
- [x] P0.1 Baseline health check (typecheck / test / build / e2e results recorded below)
- [x] P0.2 AI gateway module `src/lib/ai/` with fake provider default
- [x] P0.3 `AiRun` model + `/admin/ai-runs`
- [!] P0.4 Evals harness `npm run eval` — not built: no gateway key yet (Blockers)

## Phase 1 — What we offer: vendor profile (BUILD FIRST · MVP)
- [x] P1.1 Schema + migration (Vendor profile fields, `accreditations[]`, Branch, Practitioner, Component duration / recovery time / price unit)
- [x] P1.2 Domain: validation, missing-fields list, client + planner projections (client projection = `src/domain/trips/builder-view.ts`)
- [x] P1.3 Admin vendor profile editor (+ branches, practitioners)
- [x] P1.4 Component editor additions + practitioner links
- [ ] P1.5 Draft vendor profile from website (AI, suggestions only) — needs P0.2–P0.4
- [x] P1.6 Client-facing provider info in portal + leak tests
- [x] P1.7 Seed data (blood test · Swedish massage · Fort Kochi walking tour · multi-branch vendor · restaurant)
- [~] P1.8 First real vendors — 50 real partners in `data/partners/` (16 from the researchers, 14 verified on 20 Nov, 20 on 27 Nov); production builds import them; Nivedith to review
- [x] P1.9 Vendor list filters + branch / practitioner / missing-field counts

## Phase 2 — Clients & trips (MVP)
- [~] P2.1 Staff roles ADMIN / RELATIONSHIP_MANAGER + client's relationship manager
- [x] P2.2 Schema + migration + backfill (Trip, TripRequirements, Conversation, Itinerary 1:1 Trip, blocks)
- [x] P2.3 Domain: trip status machine, module mix, block rules, block pricing
- [x] P2.4 Admin UI: trips, requirements, conversations, health core
- [x] P2.5 Retire proposal / approval / change-request flow
- [x] P2.6 Privacy (transcripts, summaries, leak tests)
- [x] P2.7 Seed

## Phase 3 — Client portal: Feed + itinerary builder (MVP)
- [x] P3.1 FeedPost + admin feed manager (add / hide / import)
- [~] P3.2 Automated feed ingestion — vendors' Instagram built (Graph API + Haiku curation, daily cron); needs Meta credentials on Vercel; tourism / news sources still open
- [x] P3.3 Portal shell + Feed page
- [x] P3.4 Drag-and-drop itinerary builder with running cost
- [x] P3.5 Block detail (component + provider)
- [x] P3.6 Prices shown to the client
- [~] P3.7 50+ accessibility pass (UX plan + stress test in `docs/platform/portal-ux.md`; 18 px type, ≥ 48 px targets, no drag, Back closes panels; no formal audit yet)
- [x] P3.8 Tests

## Phase 4 — AI: conversation → requirements → itinerary (MVP)
- [x] P4.1 Requirements extraction + conversation summary
- [x] P4.2 Draft itinerary (`AI` blocks around the health core)
- [x] P4.3 Slot suggestions (`ItineraryRecommendationService`)
- [x] P4.4 Client AI chat + "talk to a person"
- [!] P4.5 Evals fixtures — waits for P0.4 and a key; unit tests cover the deterministic planner and safety checks
- [x] P4.6 Privacy (chat visibility, leak tests)
- [ ] P4.7 (optional) pgvector retrieval

## Phase 5 — Confirm, lock & pay
- [ ] P5.1 Schema + payment status machine
- [~] P5.2 Confirm & lock — confirm/lock/reopen built in Phase 3; terms acceptance pending
- [!] P5.3 Payment seam (fake + manual recording) — build now; real provider and service fee pending
- [ ] P5.4 Admin payments + staff edits after confirm
- [ ] P5.5 What-to-Expect from the confirmed itinerary
- [ ] P5.6 Tests

## Phase 6 — Booking
- [~] P6.1 Schema + booking status machine — `Booking` + status machine built; `BookingEvent` waits for P6.3
- [ ] P6.2 One booking per block when the trip enters BOOKING
- [ ] P6.3 AI-drafted vendor emails, staff send, BookingEvents (`BOOKING_AUTO_SEND` off)
- [~] P6.4 Vendor replies recorded by staff (optional AI parse) — status recorded per block on the admin trip page; no reply text or AI parse yet
- [ ] P6.5 Booking board + overdue cron (flags only)
- [x] P6.6 Client calendar / green tick — on the itinerary board itself (✓✓ confirmed, green ✓ booked)
- [ ] P6.7 Declines and changes via the relationship manager
- [ ] P6.8 Trip READY + client notified
- [ ] P6.9 Tests

## Phase 7 — In-trip
- [ ] P7.1 Trip transitions READY → IN_PROGRESS → COMPLETED
- [ ] P7.2 Client "Today" view
- [ ] P7.3 Changes during the trip via the relationship manager
- [ ] P7.4 Staff live board
- [ ] P7.5 Tests

## Phase 8 — Post-trip & continuity
- [ ] P8.1 File storage seam (local + Vercel Blob private)
- [!] P8.2 Health dossier — build the shell now; contents, owner and consent pending
- [ ] P8.3 Client preferences (staff + AI suggestions; migrate `generalPreferences`)
- [ ] P8.4 Client history + plan next trip
- [ ] P8.5 Business reports (incl. AI block keep rate)
- [ ] P8.6 Tests

## Website — public site (Nivedith, 2 Nov 2026; notes in `inputs/2026-11-02-website-call-notes.md`)
- [x] W.1 Homepage / landing page at `/` (placeholder copy; one CTA: a free call)
- [x] W.1b Redesign "Under the banyan" + `/talk` free-conversation request (direction: `website/DESIGN_DIRECTION.md`)
- [x] W.1d Whole public site rebuilt photography-first after the 3 Nov review (direction: `website/DESIGN_DIRECTION.md` §11)
- [~] W.2 Why Kerala page (a full, beautiful page: Kerala's beauty + quality of care) — built at `/why-kerala` with placeholder copy; needs Nivedith's review and our own photos
- [~] W.3 Safety & quality page with the formal vetting process — built at `/safety`; the vetting checklist is placeholder until Nivedith's formal process exists
- [~] W.4 How it works, About / our network & team pages — `/how-it-works` built; About waits for names and photos
- [~] W.5 Explore on the website (interactive, by need) and a services chatbot — "Your mix" on the homepage done; chatbot not started
- [ ] W.6 Practical guide, journeys & stories, guides & articles
- [ ] W.7 (later) Country selector that personalises waits, costs, travel time and shared history

## Phase X — Hardening (before real clients)
- [ ] X.1 Real email + NotificationLog
- [ ] X.2 Consent, retention, export/erasure (needs legal review — do not claim compliance)
- [ ] X.3 Shared rate limiter
- [ ] X.4 Observability + AI cost view
- [ ] X.5 Pagination
- [x] X.6 Decide on a staff review gate for AI itineraries (built as ACX.8)

---

## AC1 results

2026-12-11, `feat/ac1-site`, local Postgres (:5434): typecheck clean · `npm test` 20 files / 190 tests passed ·
`npm run build` ok · copy guard: zero banned terms on the public site (baseline now covers only portal files, 11 em
dashes and 1 euro, for AC5/AC8) · e2e `homepage.spec.ts` 7/7 passed. **Pre-existing e2e failures, not from AC1:**
`golden-path.spec.ts` waits for a portal "What happens next" region removed by the portal rebuild in `a626b6d`
(before this trunk); `inventory.spec.ts` stalls opening a component from the admin list (admin code untouched by AC1
apart from a nav link; not confirmed on the base commit). Browser check at 1280 px and 375 px: no overflow, no console
errors.

## Baseline results (AC0.1)

2026-12-11, `feat/aal-care` at `51b7b63`, local embedded Postgres (:5434): no pending migrations · `npm run typecheck`
clean · `npm test` 18 files / 186 tests passed · `npm run build` ok. E2E not run at the AC0 baseline (first run at the
end of AC1).

## Baseline results (P0.1)

2026-10-22, `d8e4885` (docs-only commit on top of `main` 022921b), fresh local embedded Postgres:
`prisma migrate deploy` ok · `npm run typecheck` clean · `npm test` 7 files / 103 tests passed ·
`npm run build` ok. E2E not run at baseline (first run at the end of Phase 1).

## Eval results

| Date | Task | Model | Prompt version | Score / notes |
| --- | --- | --- | --- | --- |

## Decisions

Record every non-obvious choice: date, decision, why, alternatives rejected.

| Date | Decision | Why |
| --- | --- | --- |
| 2026-12-15 | **AI review gate sits at confirm, not at display**: a direct traveller sees AI suggestions straight away (marked "Suggested") and may edit them, but confirming waits for a staff approval newer than every AI item. Approval is a timestamp, not a change of `addedBy`, so the traveller can still move or remove the items. | ACX.8. Hiding drafts until approved would break the chat flow the demo relies on; the confirm step is where money and bookings start, so a person checks there. |
| 2026-12-15 | **Erasure anonymises, it does not delete the client row**: name "Erased client", `erased-<id>@erased.invalid`, contact fields nulled; conversations, change requests, reports, travel documents and feedback photos deleted; trip shells, scores, bookings and **invoices and payments kept** (money records, with the bill-to name on the invoice). Refused while a trip is being paid for, booked or travelled. Admins only. | ACX.3. Trips, bookings and invoices are tied to money and vendors; deleting them would break the accounts. What must stay is a lawyer's call (Blockers). |
| 2026-12-15 | **Retention: one holding period of 24 months** for website leads with no trip (erased) and agency enquiries that never became an agency (deleted), run daily. Nothing else is purged yet. | ACX.3 needs the mechanics now; the periods per record type are a policy decision. |
| 2026-12-15 | **Offset paging with a look-ahead row** (`pageRequest`/`pageOf`, 50 a page), no total count; every paged order ends in `id` so pages never repeat or skip a row. | ACX.6. A count query per list doubles the work for a number nobody uses; offset is fine at our sizes (hundreds to low thousands). Keyset paging is the upgrade if a list reaches tens of thousands. |
| 2026-12-15 | **Rate limits in Postgres, not Redis**: one `INSERT … ON CONFLICT DO UPDATE` per attempt, database clock, SHA-256 keys. | ACX.2 needs limits shared across instances; Postgres is already there, so no new service. One round trip per login is cheap. Keys are hashed so the table holds no emails or IPs. |
| 2026-12-15 | **No CSRF tokens**: every write is a Server Action (Next rejects a cross-origin Origin), there are no POST/PUT/DELETE route handlers, and session cookies are SameSite=Lax, httpOnly and Secure in production. A new write route handler must check Origin itself. | ACX.2 review. Tokens would add nothing the framework check does not already give. |
| 2026-12-15 | **Sessions stay stateless JWTs** (three cookies, separate audiences). Client and agency sessions die when the password is (re)set; staff sessions when the account is deactivated (staff cannot change passwords in the app). Sign-out deletes the cookie; a copied token lives until expiry (staff 8 h, agency 12 h, client 14 days). No `__Host-` prefix: `*.vercel.app` is a public suffix, so no sibling site can set our cookies. | ACX.2 review. A server-side session table is the upgrade if a stolen-cookie case ever needs instant revocation. |
| 2026-12-15 | **Audit leftovers accepted**: Prisma's CLI config loader (`deepmerge-ts`, `effect`) and Next's bundled PostCSS need Prisma 7 and Next 16 (majors). Both run at build time on our own files only, never on user input. | ACX.2. Upgrade with the next planned major bump, not inside hardening. |
| 2026-12-15 | **A vendor is checked** while its latest vetting record has the licence checked and the review date is today or later (Kerala calendar). A review defaults to a year after the visit and may be at most two years out; the visit cannot be in the future (also SQL checks). | AC9.1. Insurance is recorded but does not decide it: the plan names the licence as the check. |
| 2026-12-15 | **Unchecked vendors are refused only for new additions**; items already on a trip stay when a record lapses. Library, Explore, places and the AI planner list checked vendors' items only; a place stays visible with nothing to add. | Pulling confirmed items off live trips would be worse than a lapsed review. |
| 2026-12-15 | **The "checked in person" claim turns on by itself** once every bookable vendor (active, with an active item) is checked; approving it in `claims.ts` still forces it on. | AC9.2 offers either; the data route keeps the claim true without a deploy. |
| 2026-12-15 | **Standards are data, not claims**: the `ourStandards` holding claim is removed; `StandardSummary` rows are published one by one. Saving refuses medical claims and the words GDPR, DPDP, HIPAA, compliant, compliance, certified. | CLAUDE.md §4 forbids compliance claims; staff write the text. |
| 2026-12-15 | **Complaint deadline 5 days** by default (holding, `DEFAULT_RESPONSE_DAYS`), editable per complaint. The complaint wording guard is narrower than the incident guard ("doctor", "clinic", "results" allowed) because agencies read complaints. | The complaints SOP is not written yet. |
| 2026-12-15 | **The serious-findings checklist holds two booleans and no text**, staff only, never in agency or traveller projections. | AC9.4; the protocol with MediVision is still being agreed. |
| 2026-12-15 | **Seed standards are published only in the full local seed**, never in content-only seeds. | Demo text must not appear on a deployed site. |
| 2026-12-14 | Component prices stay in their own currency (EUR for the older inventory, INR for new); quotes convert to GBP with the newest `FxRate` (EUR and INR rows seeded). No mass migration of prices. | Rewriting every price is lossy and irreversible; conversion at quote time is what AC4 needs anyway. |
| 2026-12-14 | New module "Stays & Transfers" for STAY and TRANSFER components; one `SalesChannel` enum (DIRECT, AGENCY) serves fees now and the client channel in AC3. | Keeps the module list meaning "what kind of thing", and one channel vocabulary. |
| 2026-12-14 | Listing consent: every module except Heritage & Culture (public places) needs consent to be named. A masked vendor also loses its slug (opaque `p-<id>`), description, highlights and website, and its feed posts are hidden. | Any of those would name the vendor by another route. |
| 2026-12-14 | Package data is seeded create-only from `package-document.ts` and also on Vercel production builds; staff edits are never overwritten. Health-day components are owned by the clinical partner and named in the template items. | Production needs the package without demo data; re-running a seed must not undo staff work. |
| 2026-12-14 | Health-day times are read-only in admin (title and description editable); the scheduler owns the times. | The times encode the fasting and scan order agreed with MediVision; free editing would break the rules the scheduler checks. |
| 2026-12-14 | The site shows the two numbers only when the core package price **and** the direct fee are CONFIRMED in admin; the `healthCheckPrice` claim remains the fallback when the database is unreachable. | One number alone, or an assumed one, must never be public (pivot rule). |
| 2026-12-14 | `ActionForm` submits through a transition rather than `<form action>`. | React resets action forms after submit; a failed save must keep what staff typed. |
| 2026-12-14 | AC2.10 done in the UI only; AI extraction and planning still produce and read a module mix until AC4.7 rewrites them around interests and sample weeks. | AC4.7 reworks both prompts anyway; doing it twice would cost two prompt versions and evals. |
| 2026-12-11 | **Aal Care pivot adopted** as the plan of record (`AAL-CARE-PIVOT-PLAN.md`); work moves to the trunk `feat/aal-care`, cut from `feat/real-vendors-11-18` (the production branch plus the 100 partners), with phase branches `feat/ac<n>-<slug>`. | The newest code; the pivot reuses vendors, trips, builder, AI and portal kit. |
| 2026-12-11 | The full header menu shows from 1536 px (`2xl`); narrower screens use the Menu button. | Seven items plus My trip and the button wrapped onto two lines at 1280 px. |
| 2026-12-11 | Why Kerala compares with the NHS Health Check and Bupa's published £929 to £1,199, with links. | Part A cites UK cost without a source; a linked public price is checkable, and our own price stays hidden. |
| 2026-12-11 | Agency enquiries are their own table, never LEAD clients. | An agency is a business contact, not a traveller; AC3 turns a qualified enquiry into an `Agency`. |
| 2026-12-11 | Demo seed vendors lose the two clinical stock photos (ECG, knee exam). | The no-clinical-imagery rule; the photos were removed from the shared set. |
| 2026-12-11 | AC0.6 (feature flags to hide old surfaces) dropped; each old surface is deleted by the AC1 task that replaces it. | The trunk is not production, so nothing old reaches a visitor during the rebuild; flags would be written only to be deleted. |
| 2026-12-11 | Copy guard uses a per-file baseline that may only shrink, and skips whole-line comments. | The old site has 39 banned hits that AC1 removes page by page; a hard zero would block AC0, while the ratchet stops new ones today. |
| 2026-12-11 | "50+" is banned outright in user-facing source; test rules are written "aged 50 and over". | Brief §3: no age label for the package; one rule is simpler than telling labels from rules. |
| 2026-12-11 | Brand names live in `src/lib/brand.ts` (plan said `src/config/`); existing copy uses the literal "Aal Care". | `src/lib` is where shared modules already live; the copy guard catches the old name either way. |
| 2026-12-11 | AI prompts: brand renamed and "50+" / "over 50" replaced with "older traveller"; all four `PROMPT_VERSION`s bumped to `*-2026-12-11.1`. | Prompt text changed (CLAUDE.md AI conventions). Behaviour otherwise unchanged; the prompts are reworked in AC4 and AC7. |
| 2026-11-03 | Public site rebuilt from the ground up after Vishnu's second review ("looks AI generated, sloppy, not premium"): the 3D backwater, glass panels, eyebrow labels and cream/gold palette are gone. Real Kerala photography carries every page (18 Unsplash-licence photos, one dawn/dusk light, credited in the footer); a night ground with a monsoon-mist field for practical sections and lamp brass on the one button; Gambarino + General Sans (Fontshare ITF Free Font License, self-hosted). three.js removed. Direction dealt by the taste-skill ("The place carries it") and checked with its inspector (0 FAIL on every inner page). | References (Vita Travel, WattBank, Stepout, Tourvia, Explore) share one thing: a real photograph does the selling, type is large and sparse, nothing decorative. Procedural 3D and ornament were what read as generated. |
| 2026-09-17 | The four platform lifecycle parts are called **Stages**, not Modules. | `Module` already means Health / Wellness / Heritage content category. |
| 2026-09-17 | Vendor profile questions are data (`ProfileQuestion`), not hard-coded fields. **Superseded 2026-10-15** (simple fields, below). | Nivedith's question document is pending and will evolve. |
| 2026-09-17 | AI via Vercel AI Gateway + AI SDK, fake provider default. | App is on Vercel; tests/dev must run offline and deterministically. |
| 2026-10-15 | PLAN.md and this file rewritten to the class diagram v1 (`class-diagram.md`), which is now the domain source of truth. Existing columns the diagram doesn't mention (`tags`, `costStatus`, notes…) stay. | Agreed with Nivedith on 15 Oct (notebook §12). The diagram lists the domain minimum; dropping working columns would be churn. |
| 2026-10-15 | **Journey and JourneyEntry dropped; Trip replaces Journey.** Client 1→\* Trip, Trip 1→1 Itinerary. Lifecycle on `TripStatus` (PLANNING → AWAITING_PAYMENT → BOOKING → READY → IN_PROGRESS → COMPLETED; CANCELLED); the itinerary locks with `confirmedAt`. | Notebook §12.1 #2–4: a confirmed itinerary already is the journey; one itinerary per trip, built in place. |
| 2026-10-15 | Phases restructured: 0 Foundations · 1 Vendor profile · 2 Clients & trips · 3 Client portal (Feed + builder) · 4 AI · 5 Confirm & pay · 6 Booking · 7 In-trip · 8 Post-trip. MVP = Phases 1–4 plus P0.1–P0.4. Task IDs renumbered. | Nivedith's MVP and build order (§12.1 #16–17). Renumbering is free while no task has started. |
| 2026-10-15 | Sept Phase 4 (proposal versions/diff, change-request threads, client alternatives, templates) dropped. Publish/approve flow and `ChangeRequest` retired; its table is dropped only after a human confirms production holds nothing worth keeping. | One itinerary edited in place; after confirm, changes go through the relationship manager (§12.1 #4, #14). Rejected keeping versions: nothing to diff when the client edits directly. |
| 2026-10-15 | Stages 3–4 renamed In-Journey / Post-Journey → **In-Trip / Post-Trip**. | Trip is the concept now; Journey is gone. |
| 2026-10-15 | **Simple vendor/component fields, no question bank.** `ProfileQuestion`, `VendorProfileAnswer`, the starter bank, question admin and import CLI (Sept P1.3, P1.7, P1.8) dropped; moved to the backlog. | Nivedith gave the questions (§6.1) and the fields (§12.1 #11) and asked to start simple; the bank existed only because his document was pending. |
| 2026-10-15 | `VendorCredential` folded into `Vendor.accreditations String[]`; verification status and evidence uploads dropped. | §12.1 #7. |
| 2026-10-15 | **Branch** added: the vendor keeps an HQ address, branches carry their own address, the client picks a branch per block. | §12.1 #8 — a diagnostics chain with ~100 branches. |
| 2026-10-15 | **Practitioner** added, linked to components by a plain many-to-many (no per-link role); a component's practitioners must belong to its vendor. | §12.1 #9. Per-link roles (performs / reviews results…) are more than "simple fields first" needs. |
| 2026-10-15 | Component gains `durationMinutes` (required), `recoveryTimeMinutes?` and `priceUnit` (PER_PERSON / FOR_TWO / PER_GROUP, replaces free-text `unit`). Existing `clientFacingDescription` and `clientDeliverable` serve as description and deliverable (no rename). Durations are stored in minutes. | §12.1 #11. One unit avoids conversions; renames would be churn. |
| 2026-10-15 | Sept planner attributes dropped: VendorType, ServiceTier, amenities, coordinates, booking channel/lead time, component intensity / time of day / group size, `ComponentDependency`. | Not in the agreed fields. Add back when data or AI evals show the need. |
| 2026-10-15 | Vendor contact person, email, phone and notes are internal; the rest of the vendor profile is client-visible. | We coordinate every booking; the client's contact is their relationship manager. |
| 2026-10-15 | Staff = the existing `User` model (not renamed). Roles become `roles StaffRole[]` with ADMIN / RELATIONSHIP_MANAGER (replaces ADMIN / CURATOR / OPS); moved from P0.5 to P2.1 with `Client.relationshipManager`. | Class diagram `Staff.roles`. Renaming the table is churn for no behaviour. |
| 2026-10-15 | File storage seam moved from P0.6 to P8.1. | Its Sept users (credential evidence, in-journey uploads) are gone; health-dossier documents are the first need. |
| 2026-10-15 | **TripRequirements** (0..1 per trip, edited in place, no versions or evidence quotes) replaces RequirementProfile / RequirementModuleWeight / RequirementInterest. Module mix = `TripModuleShare` rows summing to 100. **ClientPreference** (lasting, across trips) arrives in Phase 8. | §12.1 #12: preferences ≠ requirements. The diagram has one requirements record per trip. |
| 2026-10-15 | `Conversation` replaces `ClientConversation`: channels AI_CHAT / STAFF_CHAT / CALL / EMAIL / WHATSAPP / IN_PERSON, optional link to a trip, `summary` = the brief for the human. | Class diagram; notebook §3 (AI-led first conversation). |
| 2026-10-15 | Health core = blocks with `addedBy = TEAM`; the client can't move or remove them in the builder. **Assumption** — see Blockers. | Notebook §10 question still open; locked is the safe default for health items. |
| 2026-10-15 | Builder = a day-by-day timeline with "+" between blocks and drag to move, not a free-form node canvas. | Keeps Nivedith's "plus between two events" (the n8n idea) in a form 50+ users can manage (notebook §10). |
| 2026-10-15 | Prices are shown to clients (`SHOW_PRICES_TO_CLIENT` on in P3.6). Block price = component price × price unit × travellers, recomputed while PLANNING, frozen at confirm. | "They see the cost of their trip" (§12.1 #16); diagram note on Itinerary. |
| 2026-10-15 | **Payment in scope** (Phase 5): after confirm, before any booking. Fake provider + manual staff recording until a real provider is chosen. | §12.1 #14. The agent provisions no paid services (CLAUDE.md §4). |
| 2026-10-15 | **One Booking per block**, vendor derived through the component; `BookingEvent` internal, the client sees only the status (green tick). Vendor action link and vendor accounts (Sept P5.4) dropped; staff record vendor replies. `BOOKING_AUTO_SEND` stays off. | §12.1 #6; no vendor view until ~100 clients a month per vendor (notebook §2). |
| 2026-10-15 | MVP chatbot itinerary is created instantly as a **draft**: `AI` blocks labelled "Suggested", health core untouched, relationship manager notified, nothing paid or booked before the client confirms. A staff review gate before real clients is X.6. | Resolves the §12.2 conflict between Nivedith's demo ("auto-create acceptable") and the human-in-the-loop guardrail: the client's Confirm is the explicit human action. |
| 2026-10-15 | MVP Feed is filled by staff (add / import `FeedPost`); automated Instagram / news ingestion is a seam, blocked on a sourcing decision. | Scraping Instagram raises terms-of-use questions a human must decide. |
| 2026-10-15 | In-trip capture (`JourneyEntry`: check-ins, photos, ratings, incidents) and the vendor-deliverable upload flow dropped. Documents go into the **HealthDossier**, shared with the client only by an explicit staff action. | Not in the class diagram v1 (§12.1 #3); the dossier is the post-trip continuity (§12.1 #2). |
| 2026-10-15 | Vendor website drafting (P1.5): admin-triggered fetch of a public URL or pasted text; suggestions only; tests use fixtures, never the network. | Notebook §6.3 (scrape → structured output); tests must run offline. |
| 2026-10-15 | Refinements beyond the diagram: Address stored as columns; `FeedPost.externalId` / `hiddenAt`; `Payment.providerReference`; `BookingEvent.actorUserId`; `Conversation.createdById`; `HealthDossier.documents` hold private storage keys, not public URLs. | Needed for de-duplication, moderation, reconciliation, audit and privacy; none changes the diagram's meaning. |
| 2026-10-15 | Backlog, not planned: vendor view, commission tracking, phone app, landing page and translations, two-way human chat, in-trip capture, question bank. | Nivedith, 14–15 Oct: not now. |
| 2026-10-22 | Phase 1 migration drops `Vendor.location`, `Vendor.accreditation` and `Component.unit` in the same migration that data-migrates them (not a follow-up). Unrecognised units → `PER_PERSON`; existing components get a 60-minute duration. | Every reader moved in the same commit, so nothing reads the old columns; a second migration would be ceremony. Old values are all demo seed rows. |
| 2026-10-22 | Branches and practitioners are edited inline on the vendor page (expandable rows), not on separate pages; deactivate via the status field. | Fewer screens for the admin flow module → catalogue → vendor → component; matches "simple fields first". |
| 2026-10-22 | Vendor phone is required by the form (diagram `phone 1..1`), column stays nullable. | Old rows may lack it; the form enforces it on the next save. |
| 2026-10-22 | Work happens in the git worktree `.claude/worktrees/mvp`, not the main checkout. | The main checkout holds untracked older copies of CLAUDE.md / docs and a `.env.local` with a remote `DATABASE_URL`; a separate worktree keeps the local DB the only one in reach. |
| 2026-10-22 | Block times are Kerala wall-clock times stored as "floating" UTC timestamps (09:30 → `09:30Z`, always formatted in UTC). | No server or browser zone can shift a block; Kerala has no DST. A real zone column is only needed if trips ever span zones. |
| 2026-10-22 | Block prices are stored at add time (`blockPrice` = unit price × per person / per two (rounded up) / per group) and recomputed when travellers change while unconfirmed. Staff price overrides (`priceOverride`) dropped. | Diagram: price on the block, frozen at confirm. Overrides can return as a field if the team needs them. |
| 2026-10-22 | One builder component (`src/components/builder/`) serves both the admin trip page (staff add `TEAM` blocks) and the portal (client adds `CLIENT` blocks); permissions are decided server-side in `src/lib/services/itinerary-blocks.ts` and arrive as `block.canEdit`. | One timeline to maintain; the client-safe view model (`builder-view.ts`) is the only shape either screen renders. |
| 2026-10-22 | Staff roles stored (`roles StaffRole[]`) and the relationship manager is assignable, but every staff member can still do everything (no permission split yet). P2.1 stays `[~]`. | MVP has one or two staff; the split needs a decision on what an RM may not do. |
| 2026-10-22 | The What-to-Expect report is shared with the client by "Save and share" on the report page (no longer tied to publishing a proposal). | The publish flow is retired. |
| 2026-10-22 | The migration gives clients that had intake text or trip dates but no itinerary a placeholder trip "First trip (dates to confirm)" so their intake survives as requirements. | Data preservation over neatness; staff can rename or cancel it. |
| 2026-10-22 | Confirm & lock (P5.2) pulled into the MVP: the client's "Confirm my itinerary" reprices once, freezes prices, sets `confirmedAt` and moves the trip to AWAITING_PAYMENT; staff can "Reopen for changes". Payment itself stays Phase 5. | The demo ends at "the final itinerary with its cost" (§12.1 #16); confirm is the explicit human action the AI-draft guardrail relies on. |
| 2026-10-22 | Portal sections live in the route group `src/app/trip/(portal)/`: Feed (`/trip`), Itinerary, Calendar (activities with "Not booked yet" until Booking exists), Chat (Phase 4). The trip is chosen by `?trip=`, defaulting to the next unfinished trip. | Keeps sign-in/access routes outside the portal chrome. |
| 2026-10-22 | Feed posts without an image show a source-coloured placeholder; external images use a plain `<img>`. | `next/image` would need every social CDN host allow-listed; images are optional in the import. |
| 2026-10-22 | `AI_PROVIDER` defaults to `fake` even when a key is present; real models run only with `AI_PROVIDER=gateway` set explicitly (e.g. on the Vercel deployment). Models via AI Gateway: `anthropic/claude-sonnet-5.5` (reasoning), `anthropic/claude-haiku-5.5` (fast), from env. | CLAUDE.md §4: dev and tests never call a real model; the demo deployment can opt in. |
| 2026-10-22 | The fake provider is not a canned fixture but a deterministic implementation: keyword extraction for requirements, the rule-based planner for drafts, a short discovery script for chat. | The demo works offline with sensible results; the same code is the model's fallback and its validation baseline. |
| 2026-10-22 | Itinerary drafting: the planner proposes, the model may re-pick from the same candidates and gaps, `validatePicks` drops anything invalid, and an empty result falls back to the planner. Slot suggestions are deterministic (no model call). | Bounded, testable AI; the "+" stays instant and free. |
| 2026-10-22 | An AI block's one-line reason is stored as its client-facing note ("You asked for Kathakali."), shown to the client; it passes the medical-claims check first. | Explains a suggestion where the client decides on it. PLAN P4.6 said reasons are staff-only; reasons contain no client data, so showing them is safe. |
| 2026-10-22 | "Build my itinerary" from the chat writes requirements only if none exist (never overwrites the team's), then replaces earlier AI blocks only. Staff's "Draft with AI" on the trip page does overwrite requirements (explicit staff action, editable after). | Staff-written requirements are the source of truth. |
| 2026-10-22 | `AiRun.output` holds ids, counts and flags only (no summaries, reasons or transcript text); the logger now also redacts `transcript`, `summary`, `prompt`, `reply`. | CLAUDE.md §4 privacy rules. |
| 2026-10-22 | AI drafts choose a provider's first active branch (by city); the client can change it with "Change time". | The client picks the branch near where they stay; the AI doesn't know that yet. |
| 2026-10-22 | `src/lib/services/itinerary-recommendation.ts` (null stub) removed; suggestions live in `ai-planning.ts` + `domain/ai/planner.ts`. | Dead code once P4.3 landed. |
| 2026-10-23 | Client itinerary is a board: a column per day, short cards, details in a side sheet; Calendar and Chat tabs fold into it (`/trip/calendar`, `/trip/chat` redirect). | Vishnu: see everything in one look, not a long PDF-like report; status and chat belong on the same page. |
| 2026-10-23 | The client sees three booking states only: planned (nothing), ✓✓ (itinerary confirmed), green ✓ (booking CONFIRMED). REQUESTED and DECLINED read as ✓✓. | Vishnu's double tick / big green tick; booking detail stays internal (P6.6). |
| 2026-10-23 | `Booking` lands now (P6.1 shape, no `BookingEvent`); staff set its status per block; the row is created on the first recorded outcome, not on entering BOOKING. Not gated on payment yet. | The green tick needs real data; payment (Phase 5) and the agent (P6.3) are not built. Gate on `Trip.status = BOOKING` when payments land. |
| 2026-10-23 | Client-side AI ideas (rail, chat) never include Health & Medical components; matching uses the client's words plus a small synonym map ("art" → performance, Kathakali). | The team arranges the health core; suggesting clinical services from what someone says about themselves edges toward medical advice. |
| 2026-10-23 | Dropping an idea on a day: the server picks the first gap that suits its time of day (else after the day's last block) and the provider's first branch; both editable on the card. | No time picker in a drag; matches the AI-draft branch decision of 22 Oct. |
| 2026-10-23 | **Client portal restructured** around four labelled tabs: **My trip** (home: what happens next, health appointments, contact, note, travel guide, Kerala teaser), **Day by day** (vertical day list), **Ask us** (relationship manager, then assistant), **Kerala** (the Feed, moved to `/trip/kerala`). Supersedes the 23 Oct board (day columns, ideas rail, docked chat). | Vishnu's review: the board was "inefficient … confusing" for older clients. Reasoning and a 15-scenario stress test in `docs/platform/portal-ux.md`; rejected v1 (bigger board) and v2 (list + docked chat). |
| 2026-10-23 | **No drag-and-drop in the client portal.** Add = guided panel (ideas for the day → kind → option → Morning / Afternoon / Evening or an exact time); move = "Change day or time" with day buttons; remove asks in place. Staff builder unchanged. | Older adults' touch errors (missing, slipping off targets); Nivedith's "big items, as simple as possible". |
| 2026-10-23 | Detail and add panels are kept in the URL (`?item=` / `?add=`) through the history API, so the browser's Back button closes them. | Back is the "undo" older users reach for; leaving the page by accident was the likeliest error. |
| 2026-10-23 | Confirm happens on a review page (`/trip/itinerary/confirm`: every activity and price, what happens next), not in a browser pop-up; it then lands on My trip at step 3 "Payment". | One deliberate decision with the whole picture; `window.confirm` is easy to miss or misread. |
| 2026-10-23 | The relationship manager is shown as a person (name, initials, email, "Ask … to get in touch" = the existing talk-to-person action) on My trip and Ask us. No staff phone or photo yet — see Blockers. | Trust is the top factor in medical travel; a premium, relationship-led service. |
| 2026-11-02 | Homepage lives in an `(site)` route group at `/`; `/` no longer redirects to `/admin` or `/login` (staff sign-in moves to the footer, clients use "My trip"). Copy sits in `content.ts`. | Nivedith: homepage doubles as the landing page; content will be rewritten, so keep it in one file. |
| 2026-11-02 | Site keeps `noindex` (root layout) for now. | Copy and prices are placeholders; switch indexing on when Nivedith signs off the content. |
| 2026-11-02 | "Book a free call" opens a `mailto:` to `CONTACT_EMAIL`; unset, it shows "Call booking opens soon". No scheduler or CRM. | No inbox or booking tool chosen yet; no paid services provisioned by the agent. |
| 2026-11-02 | Tiles use icons, not provider photos; the safety box mentions GDPR only as "our privacy notice … is being prepared", not as a compliance claim. | Copyright concerns raised in the call; CLAUDE.md §4 forbids claiming compliance. |
| 2026-11-03 | After Vishnu's review ("generic", "no parallax, no storytelling", no 2D illustrations): the homepage opens with a real-time 3D backwater (three.js 0.186.1, all geometry generated in code, no downloaded models) travelled by scroll from dawn to night, with the story chapters over it. Motion moved from CSS scroll timelines (unsupported in Firefox/older Safari) to GSAP 3.15 ScrollTrigger: pinned checklist, horizontal journey, resizing mix panels, parallax photos. The 3D chunk loads after first paint; software WebGL or slow frames drop resolution and draw only on scroll; reduced motion holds the camera still. All 2D vector art removed. | References studied frame by frame: one continuous world, camera moving through it, type set in the scene. |
| 2026-11-03 | Site redesign "Under the banyan" approved by Vishnu with the recommended defaults: original layered hero art + Unsplash-licence place photos (credited in the footer) until we have our own; motion in scroll-driven CSS only (no GSAP/Framer), off for reduced motion, parallax desktop-only. | Lighthouse target, zero JS for motion, no licence risk in the hero. |
| 2026-11-03 | Every "book" button goes to `/talk`, a short form that creates a LEAD client plus a `WEBSITE` conversation (new `Channel` value) and a staff notice with name + link only. An existing client's record is never changed from the public form. The `mailto:` stays as "or email us". No calendar tool. | Approved default; reuses the admin the team already has; no new service. |
| 2026-11-03 | Prices are set in euros and shown with "≈ £" at a fixed 0.86 rate, rounded to £5 (`domain/site/prices.ts`). Plain numbers, not `Decimal`: orientation figures, never a quote or a charge. | UK is the biggest market; Decimal is for money we bill. |
| 2026-11-03 | People section not built: no names or photos yet, and fictional people on the public site would mislead. Learn section hidden until the first article exists ("coming soon" cards read as unfinished). `CONTACT_PHONE` added; phone lines appear only once it is set. | 2 Nov call said skip "who stands behind it"; NN/g "current content". |
| 2026-10-23 | Portal tabs are plain links (full page loads); other portal links stay `AppLink`. | A tab click right after a page load sometimes did nothing in the e2e run (1 in 4) — the client-router flakiness the README already notes. Tabs must always work. |
| 2026-10-23 | Portal look: Figtree body at 18 px and Fraunces headings (`next/font`), pill buttons ≥ 52 px, tokens forest / lagoon (health) / leaf (wellness) / marigold (culture), no text lighter than ink-600; an original SVG Kerala scene instead of stock photos; short, reduced-motion-aware animations. Admin styling unchanged. | Vishnu's reference designs for fonts, colour and motion; legibility for 50+ readers; no licensing questions. |
| 2026-10-23 | The "Ideas for you" rail and its `boardIdeas` / `tripIdeas` are removed; ideas now come per day (slot suggestions in "Add something") and from the chat. `client-chat` prompt bumped to `.2` for the new button names. | Three competing "add" paths were part of the confusion; dead code otherwise. |
| 2026-11-03 | **Client login = email + a password staff set** (Vishnu's request), replacing the emailed token link. `accessToken*` columns dropped; `Client.passwordHash` / `passwordSetAt`; a reset rejects sessions issued before it. The password is never emailed. | The link was easy to lose and forward. Rejected: client self-service sign-up and reset (no email provider yet, and staff own the relationship). |
| 2026-11-03 | **Explore tab** in the portal (`/trip/explore`): every active component by module, searchable, with a detail sheet (what's included, locations, provider). It links to Day by day rather than adding blocks itself. | Vishnu: a nice interactive way for clients to explore the components. One add path stays (the 23 Oct lesson that competing add paths confused older clients). |
| 2026-11-03 | **P3.2 vendor Instagram → Feed**: daily cron + "Fetch new posts now" on /admin/feed; Haiku (`AI_MODEL_FAST`) features or hides each **new** post with a reason; hidden ones are stored so staff can flip them; stored posts are never re-judged. | Vishnu asked for Haiku to choose what to display, so featuring is automatic, a deliberate exception to the human-in-the-loop guardrail. It's bounded: the prompt hides selling and health claims and hides when unsure, and staff can overrule any post. Official Graph API, not scraping (Instagram's terms; scrapers break). The model judges captions only, not images. |
| 2026-12-14 | **Role rename in place:** `StaffRole.RELATIONSHIP_MANAGER` → `CASE_MANAGER` with `ALTER TYPE … RENAME VALUE`; the `Client.relationshipManagerId` column keeps its name. | No data rewrite and no lock-heavy enum swap; renaming the column touches every query for no user-visible gain. |
| 2026-12-14 | **Client email stays globally unique**, so one person cannot be a direct client and an agency's traveller at once; `/talk` with an agency traveller's email routes to the agency (AC3.9). | Simplest consistent rule with today's sign-in by email; revisit if an agency asks to share a traveller. |
| 2026-12-14 | **Agency users are a separate table, not staff `User`s**; audit rows carry their name in `actorLabel` and their id in metadata. | Keeps staff guards and agency guards from ever overlapping; `ActivityLog.actor` is a staff FK. |
| 2026-12-14 | **Agency travellers' contact details hidden from staff** unless a trip is upcoming or under way (applies to all staff roles); their edit page is closed meanwhile. | AC3.7 says "case managers"; applying it to every role is the stricter reading and needs no role check. Staff fix mistakes while a trip is live, or ask the agency. |
| 2026-12-14 | **Agreement text is a holding summary** (`2026-12-holding`); accepting it activates the agency. Bumping `AGREEMENT_VERSION` asks every agency to accept again. | The lawyer's text is a human input (blocker below). |
| 2026-12-14 | **File storage seam** `src/lib/storage.ts`: private Vercel Blob when `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` is set, `.storage/` in development, uploads refused in production without a store. Images checked by their bytes (PNG, JPEG, WebP; no SVG), ≤ 512 KB, keys generated by us. | No paid service provisioned by us; a disk on serverless would lose files. |
| 2026-12-14 | **Package health-day items are `source = PACKAGE`, `addedBy = TEAM`**, rebuilt from templates on every placement. Own-supplier lines are their own table (`AgencySupplierLine`) rather than component-less itinerary items. | Travellers already see TEAM blocks as "arranged for you"; a separate table keeps `ItineraryItem.componentId` required and keeps supplier costs out of every itinerary query. Refines the PLAN.md sketch. |
| 2026-12-14 | **Approval re-prices the trip and refuses if the total, supplier cost or selling price changed since sharing.** A swap between items of equal cost is not detected. | Keeps the traveller's confirmation honest without blocking edits while a proposal is open; an itinerary fingerprint can be added if that gap matters. |
| 2026-12-14 | **Planning-figure (ASSUMED) prices:** agencies see them, labelled, and their proposal shows only their own price; a direct traveller's proposal is refused until the package price and fee are CONFIRMED. | AC2 rule "assumed figures never on a proposal". |
| 2026-12-14 | **Proposal terms are holding text** (`PROPOSAL_TERMS_VERSION = 2026-12-holding`, `src/domain/quotes/terms.ts`). | Lawyer's text is a human input (blocker below). |
| 2026-12-14 | **Booking starts by hand until AC6**: staff press "Payment received: start booking"; AC6 will run the same `startBooking` when the required payment is recorded. Booking statuses on a block can be changed only after booking starts. | AC5 and AC6 run in parallel; this keeps one entry point. **Superseded by AC6**: the button is "Start booking" and needs the deposit (or an admin waiver); recording the deposit starts booking by itself. |
| 2026-12-14 | **Invoices are issued, never drafted.** No DRAFT status: issuing takes the number; a mistake is voided (only before any payment) and re-issued with the next number. | Gap-free numbering stays simple; the builder refuses anything that doesn't match the approved proposal. |
| 2026-12-14 | **Invoices are built from a breakdown frozen on `TripQuote` at share time** (travellers, add-ons, rates), not by re-pricing. Each add-on is rounded to the penny on its own, so the lines add up to the quote. Proposals shared before AC6 have no breakdown: share again. | An invoice must equal what the agency approved. |
| 2026-12-14 | **Invoice lines carry `unitCostLocal` + `costCurrency`, and the invoice a `rates` copy**, instead of the plan's `unitCostInr` and `fxRateId`. | Add-ons can be priced in EUR too; a copy can't change under us. Refines the plan sketch. |
| 2026-12-14 | **Booking waits for the deposit, then starts by itself** (actor: the staff member who recorded it, or the case manager for a provider's confirmation). Deposit 100% or travel inside the balance window: one payment due now. | AC6.3; keeps one entry point (`startBooking`). |
| 2026-12-14 | **Cancellation is whole-trip only**; refunds follow numeric terms copied at booking; no terms means £0 with "check with the vendor"; **our fee is kept once booking has started** (planning assumption). Single-item cancellation is a staff task for now. | The commonest case first; the fee rule needs a human decision (blocker below). |
| 2026-12-14 | **Client money is a ledger, not a bank account**: `Payment` in, `MoneyOut` (vendor payment or refund) out; held = in − out per trip; paying out more than is held is refused. | AC6.7; bank integration is out of scope. |
| 2026-12-14 | **Every agency user sees Billing** (owners and agents). | Agents run the trips; invoices hold no data an agent can't already see. |
| 2026-12-14 | **A direct traveller's invoice is not emailed or shown on `/trip` yet**; staff see it. | Traveller-facing surfaces belong to AC7. |
| 2026-12-14 | **Timeline titles are code-written** (`tripEventTitle`), never staff text, so nothing internal or medical can reach an agency. Milestones (arrived, health day n done, consultation done, left) are recorded by staff; ARRIVED moves READY → IN_PROGRESS and DEPARTED moves IN_PROGRESS → COMPLETED. | AC5.7 asks for no internal notes or health content; fixed wording guarantees it. |
| 2026-12-14 | **A ready trip's agency traveller is not emailed by us yet**; the agency is. Direct travellers are. | Branded traveller emails belong to AC7; an Aal Care email to an agency's traveller would break AC3 channel rules. |
| 2026-12-14 | **Booking due dates**: three days, or two days before the item, never under twelve hours. Overdue flags happen once per booking. | Simple and testable; tune with the first real vendors. |
| 2026-12-14 | **`StoredFile` is polymorphic** (`ownerType`, `ownerId`) and deleted with its owner by the service; agency logos stay on `Agency.logoKey`. Refines the PLAN.md sketch. | One table for every purpose without a nullable FK per owner. |
| 2026-12-15 | **An agency's traveller changes nothing themselves**: no add, move, remove, confirm or AI draft; a change request emails the agency inbox (ids and message length logged, never the text). | AC7.4: the agency owns the plan and its price. Refused in the services, so no page can bypass it. |
| 2026-12-15 | **Portal nav**: My trip, Day by day, Health days, Explore (direct only), Ask us. Kerala moves off the nav and stays one tap away on My trip. | Five tabs fit a phone; Health days is what AC7 adds. |
| 2026-12-15 | **Kerala feed kept, staff-curated; Instagram ingestion stays off** until the Meta app and tokens exist. Staff hide posts on `/admin/feed`. | AC7.8. |
| 2026-12-15 | **Age bands**: the agency form stores labels ("50–59"); eligibility keys are "50_64". `ageRangeOf` reads both for the indicative test list. | Avoids a data migration; the list is indicative either way. |
| 2026-12-15 | **The sign-in page stays Aal Care** for everyone: the brand is known only after sign-in. | A per-agency sign-in link is a later step if agencies ask. |
| 2026-12-15 | **An agency's traveller is never asked for publicity consent** (no quote, photo or GP consent boxes; the service forces them off). | Under an own brand "your website" would mean the agency's, and the agency owns that relationship. Feedback score and words still reach us and the agency summary. |
| 2026-12-15 | **The GP free text is staff-only**: never on the site, even with GP consent; the consent covers quoting it without a name to agencies, by staff, by hand. | It is closest to medical content; nothing automatic publishes it. |
| 2026-12-15 | **A referral to MediVision keeps no note** (service and SQL check) and its agency line has no outcome. Other incident notes are refused if they carry health wording. | AC8.3: a medical matter is never recorded beyond the referral. |
| 2026-12-15 | **Date-based transitions run in the daily ops cron** and catch up (a trip past its end goes straight to COMPLETED). Milestones keep working by hand. | No new cron; a missed run heals itself. |
| 2026-12-15 | **The ops board's "Appointments" became a full "Today"** list (every item on live trips, health days and pickups marked). | AC8.2 asks for today across all travellers; health-only was a subset. |
| 2026-12-15 | **"Health days rescheduled"** in reports = a trip with more than one `HEALTH_DAYS_PLACED` log. | No separate reschedule event exists; placing again is what a reschedule is. |
| 2026-12-15 | **No seeded testimonial is approved**: the homepage section stays hidden until staff approve one. | An approved quote in seed data could look real on a deployed demo. |
| 2026-12-15 | **Testimonial cache revalidation runs in `after()`** (`refreshSiteTestimonials`), not inside the action. | A `revalidateTag` inside the action makes Next re-render the page into the action response; on a freshly started production server that stream never finished and the form stuck on "Saving…" (reproduced by hand and in e2e). Our forms navigate with a full page load, so the re-render was waste. The `/admin/health-check` actions still call `revalidateTag` directly (AC2) and may show the same hang: worth the same change in ACX. |
| 2026-10-15 | `CLAUDE.md` still describes the Sept plan (journeys, In-/Post-Journey, Vendor Profile 2.0 question bank, CURATOR / OPS roles). PLAN.md wins for *what* until CLAUDE.md is updated. **Resolved 2026-10-15**: CLAUDE.md and KICKOFF_PROMPT.md updated to match PLAN.md. | CLAUDE.md §8; updating it was outside this docs change. |

## Blockers / questions for humans

| Raised | Task | Question | Answer |
| --- | --- | --- | --- |
| 2026-12-15 | ACX.5 | **Production restore drill**: someone with Neon access runs the drill in `docs/platform/restore-runbook.md` once before real money (AC6), records it in the session log, and confirms the plan's restore window is long enough. | |
| 2026-12-15 | ACX.4 | **Error tracking and metrics**: which error tracker (Sentry or similar, a paid service), and do we turn on Vercel Observability Plus for custom metrics on bookings and payments (`@vercel/functions` `metric()`, billed per event)? The hook for the tracker is `src/instrumentation.ts`. | |
| 2026-12-15 | ACX.1 | **Email provider** (Resend, Postmark, SES or SMTP): which one, the sending domain, and who provisions it. Once chosen: implement the transport behind `EMAIL_TRANSPORT`, add its bounce webhook (match on `NotificationLog.recipientHash`), and per-brand templates for agency mode. | |
| 2026-12-15 | ACX.3 | **Retention periods and what erasure keeps** (with a lawyer): leads and agency enquiries are kept 24 months (`RETENTION_MONTHS`, holding); erasure keeps invoices and payments with the bill-to name, trip shells and bookings. Also: how long to keep conversations and feedback after a trip, and AI run records. | |
| 2026-12-15 | AC9.1 | **Vet the real partners before AC9 deploys:** once this ships, nothing from a vendor without a current vetting record can be added to a trip (health days included). Staff need to record a visit for each live vendor first. | |
| 2026-12-15 | AC9.3 | **The six procedure texts** (partner onboarding, provider vetting, client journey, serious findings, data handling, complaints): nothing is published until staff paste an agreed summary. | |
| 2026-12-15 | AC9.4 | **Serious-findings protocol with MediVision**: who gives the referral letter, when the agency is told. The checklist only records the two steps. | |
| 2026-12-15 | AC9.5 | **Complaint response deadline** from the complaints SOP (5 days is a placeholder). | |
| 2026-12-15 | AC8.5 | **Feedback consent wording** (with a lawyer): travellers consent under holding version `2026-12-holding` (quote with first name and town; photos next to the words; GP answer without a name to agencies). Replace the copy in `src/content/portal/feedback.ts` and bump `FEEDBACK_CONSENT_VERSION`. | |
| 2026-12-15 | AC8.2 | **Who to call on the day**: Today shows the case manager's name and email; a phone needs `CONTACT_PHONE` or staff phones (2026-10-23 question). | |
| 2026-12-15 | AC7.1 | **Footer line under an agency's brand** (with a lawyer): holding wording "{agency} arranges your trip, and Aal Care coordinates it with independent providers in Kerala; it does not provide medical advice…". | |
| 2026-12-15 | AC7.2 | **Staff phone and photo** on My trip and Ask us (the 2026-10-23 question still stands): the case manager shows name and email only. | |
| 2026-12-14 | AC6 | **Accountant's advice before the first real invoice:** may vendor costs be invoiced as disbursements (pure agent) with only our fee as income; required invoice wording; GST/LUT on the fee; how we receive GBP. Invoice wording and layout are holding versions until then. | |
| 2026-12-14 | AC6.2, AC6.3 | **Billing settings:** real company name, address, accounts email and bank details; deposit % and balance timing (seeded 30% and 6 weeks as planning figures, `ASSUMED`). Set them in `/admin/billing`. | |
| 2026-12-14 | AC6.4 | **Card payments:** which provider (Stripe, Wise, a bank's gateway)? Only the seam exists (`PAYMENT_PROVIDER=manual`); nothing provisioned. | |
| 2026-12-14 | AC6.6 | **Cancellation policy:** is our fee kept once booking starts (as built)? Real numeric terms from each vendor (MediVision is seeded at 48 h / 100%, demo). | |
| 2026-12-14 | AC3.4 | **Agency agreement text** (with a lawyer): the portal shows a holding summary as version `2026-12-holding`. When the real text exists, replace the page copy and bump `AGREEMENT_VERSION`. | |
| 2026-12-14 | AC4.7 | **Proposal terms text** (with a lawyer): travellers accept a holding version `2026-12-holding`. Replace `PROPOSAL_TERMS` and bump the version when the real text exists. | |
| 2026-12-14 | AC5.3 | **Vendor email delivery:** booking requests go through `EMAIL_TRANSPORT=log` until an email provider is chosen and connected (ACX.1). Also needed: MediVision's real booking address. | |
| 2026-12-14 | AC5.9 | **MediVision questionnaire link:** set `MEDIVISION_QUESTIONNAIRE_URL` when MediVision provides it. | |
| 2026-12-14 | AC3.6 | **File storage in production:** connect a private Vercel Blob store to the project (sets `BLOB_STORE_ID`). Until then logo uploads are refused there with a message. | |
| 2026-12-14 | AC2.5, AC2.9 | **Prices:** MediVision's international price per variant and our fee (direct and trade) are seeded as ASSUMED (document: ×2 Indian price; £500 fee). Mark them CONFIRMED in /admin/health-check once agreed; the site shows the two numbers only then. Also: clinical partner approval of the package wording. | |
| 2026-12-14 | AC2.7 | **Listing consents:** which partners have agreed to be named? Until set on each vendor page, wellness, stay and transfer partners show a generic label. | |
| 2026-12-11 | AC0, all | **Production branch for Aal Care.** CLAUDE.md said `main` deploys production; since 18 Nov the alpha deploys from `feat/portal-experience`. Which branch will production deploy from, and when does `feat/aal-care` reach it? | |
| 2026-12-11 | AC0 | **Old branches:** merge, port or close `feat/vendor-draft-from-website` (P1.5), `feat/vendor-bulk-branches`, `feat/site-*`, `feat/portal-ux-redesign`, `feat/public-homepage` and the `claude/*` worktrees? | |
| 2026-12-11 | AC0.7, AC2.6 | **Vendor scope:** review `vendor-scope-audit.md` (5 procedure or aesthetic providers to deactivate; dental, eye and hospital consultation candidates; 4 Ayurveda entries under Health). | |
| 2026-12-11 | AC1 | Inputs for the site: domain, company details, privacy and terms text, hero / coordinator / take-home-pack photos, banyan artwork. Full list in the pivot plan §6. | |
| 2026-09-17 | P1.8 (Sept) | Nivedith's vendor profiling Q&A document — please drop it at `docs/platform/inputs/` | 2026-10-15: superseded. The question list came in the 14 Oct call (notebook §6.1) and the fields on 15 Oct (class diagram); no question bank. |
| 2026-09-17 | P0.2 | AI Gateway key / budget ceiling for evals | 2026-10-22: still needed. The gateway path is built and typechecks but has never been run against a real model; to enable it on the deployment set `AI_PROVIDER=gateway` (+ key or OIDC). P0.4/P4.5 evals wait for this. |
| 2026-09-17 | — | See PLAN.md §6 open questions 7–8 | |
| 2026-10-15 | P1.8 | Nivedith's curated list of trusted vendors (one per module to start) — he'll share access. | |
| 2026-10-15 | P3.4 | Health core: may the client move or remove the team's (`TEAM`) blocks? The plan assumes they are locked. (notebook §10) | |
| 2026-10-15 | P3.2 | Feed: how may we source vendors' Instagram posts (scraping vs official API / embeds, and their terms)? Which Kerala Tourism and news sources, and who decides what counts as "positive"? | 2026-11-03 (Vishnu): vendors' Instagram, with Claude Haiku choosing what to show. Built on the official Graph API (not scraping). Still needed: a Meta app + our Instagram business account → `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_BUSINESS_ACCOUNT_ID`, and `CRON_SECRET` on Vercel; vendors on business/creator accounts. Tourism/news sources still open. |
| 2026-10-15 | P3.4, P3.5 | When a component has several practitioners, can the client choose one? (notebook §12.3) | |
| 2026-10-15 | P5.2, P5.3 | "They pay … a fee also" [?] — is there an Aalmaram service fee on top of vendor prices, alongside the vendor commission and transparent pricing (notebook §7)? (§12.3) | |
| 2026-10-15 | P5.4, P6.7 | Cancellation / refund policy once the client has paid. (§12.3) | |
| 2026-10-15 | P5.2 | Terms & conditions text, including clients agreeing that Kerala clinics will hold their information. | |
| 2026-10-15 | P5.3 | Which payment provider for real payments? (The agent provisions no paid service.) | |
| 2026-10-15 | P6.1 | Booking ↔ vendor was briefly called "many-to-many"; the diagram resolves it as booking → one block → one component → one vendor (at the chosen branch). Please confirm. (§12.3) | |
| 2026-10-15 | P8.2, X.2 | Health dossier: what goes in (vendor reports, doctor notes?), who compiles it, and EU clients' consent for Kerala clinics holding their data (T&C). (§12.3) | |
| 2026-10-15 | X.6 | The MVP chatbot shows its itinerary at once. Before real clients, must staff approve an AI itinerary before the client sees it? | Built in ACX.8 (2026-12-15) per the pivot plan: the client sees suggestions at once, marked "Suggested", but cannot confirm until staff approve. |
| 2026-10-23 | P3.7 | Older clients will want to **phone** their relationship manager. May we add `phone` (and WhatsApp) and a photo to staff (`User`), shown to their clients on My trip and Ask us? Small schema change; until then the portal shows name and email. | |
| 2026-10-23 | P3.1 | Real **photography** (providers, places) would do more for trust than the illustrated scene. Who supplies it, and may we use vendors' own images? | |
| 2026-11-03 | W.1b | Phone number and hours to show (`CONTACT_PHONE` on Vercel), and confirm `CONTACT_EMAIL`. | |
| 2026-11-03 | W.1b | Placeholder copy needing Nivedith: vetting checklist (we must actually do each step before this ships), sample journeys and their price ranges, five new FAQ answers, "what happens next" after a request. | |
| 2026-11-03 | W.1b | Names, roles and photos for a "people behind Aalmaram" section; our own or providers' photos to replace the Unsplash placeholders. | |
| 2026-11-02 | W.1 | Which inbox (or booking tool, e.g. a calendar link) should "Book a free call" go to? Set `CONTACT_EMAIL` on Vercel once decided. | |
| 2026-11-02 | W.1 | Indicative "from" prices on the Explore tiles are placeholders — please confirm or replace each. | |
| 2026-11-02 | W.1 | Homepage copy is placeholder (Nivedith will rewrite); privacy notice text for European clients is needed before the GDPR line can link anywhere. | |
| 2026-11-02 | W.3 | The formal vendor vetting process (today it is personal knowledge; Europeans will want criteria). | |
| 2026-10-15 | — | Croatian / German / Slovenian website translations — which website? Outside this plan. (§12.3) | |

## Session log

Append one short entry per working session: date, branch, tasks touched, test status, next step.

- **2026-12-15 (ACX built)** · `feat/acx-hardening`. Done: ACX.2, ACX.3, ACX.6, ACX.7, ACX.8. Partly done, rest
  with a human (Blockers): ACX.1 (`NotificationLog`; provider, bounces, brand templates), ACX.4 (error log line,
  AI usage view; tracker and metrics), ACX.5 (runbook and `db:restore-check`; production drill). Migrations:
  `shared_rate_limit`, `ai_review_gate`, `notification_log`. Typecheck clean; Vitest 45 files, 407 tests passed;
  `npm run build` passed; checked in the browser: pagination, client export and erasure (refusal and success), the
  AI review notice and approval email, the AI usage table. **e2e: 20 of 20 passed** (1.6 min), including the new
  golden-path ACX.8 approval and homepage no-cookies check. Playwright's own build ran out of memory three times on
  this machine, so the run used the same steps by hand: `scripts/e2e-db.mjs`, `npm run build` and `next start -p
  3100` with the e2e environment, then `E2E_BASE_URL=http://localhost:3100 npx playwright test`. Lint is not
  configured on this branch. Next: push and open the PR.

- **2026-12-15 (ACX, plan)** · `feat/acx-hardening` (from `feat/ac9-standards`). Order and scope, building only what
  needs no human decision (the rest becomes a seam plus a Blockers row):
  ACX.2 shared rate limiter in Postgres (`RateLimitBucket`, one atomic upsert; no Redis), a GitHub Actions CI job
  (typecheck, unit + integration with a Postgres service) so the cross-tenant suite runs on every PR, `npm audit fix`
  without `--force`, a secrets sweep, CSRF and cookie review written down. ACX.6 pagination on the long admin and
  agency lists. ACX.3 data inventory, client export and erasure (anonymise, keep money records), retention in the
  daily run with holding periods, logger redaction for AC8/AC9 fields. ACX.8 check the direct-trip AI draft gate.
  ACX.1 `NotificationLog` (no bodies) behind `notify()`; provider and bounces stay with a human. ACX.4 AI usage view
  by task and model; error tracking stays a seam. ACX.5 restore runbook plus a local drill script; the production
  drill is a human step. ACX.7 confirm no analytics or cookies beyond sessions.

- **2026-12-15 (AC9 built)** · `feat/ac9-standards` (from `feat/ac2-package`). All five tasks built. Migration
  `standards_vetting_complaints` (`VendorVetting`, `StandardSummary`, `SeriousFindingCheck`, `Complaint`, SQL checks).
  Seed: every demo vendor checked except Periyar Wellness House (demo), so the trust line stays off until a visit is
  recorded; two standards published locally; an answered complaint on George's agency trip and an open one on
  Hannah's. Tests: unit + integration 388 passed (new `standards` suites); test vendors now carry a vetting record.
  Browser (admin, agency owner, site, 375 px): recording Periyar's visit turned the trust line on; a compliance claim
  and a review date before the visit were refused; a complaint with health wording was refused with the text kept.
  Fixed on the way: `ActionForm` now has `method="post"` (a click before hydration sent the fields as a GET query
  string); direct trips no longer offer "The agency" as a complaint source; complaint wording errors show once.
  E2E (full run): 17 passed, 2 failed. `inventory.spec` failed on a link click that never navigated (the AC8 flake;
  passed on three re-runs). `standards.spec` assumed the seed's Periyar was the only unchecked vendor, but vendors
  other specs create are unchecked too, so the line rightly stayed off; the spec now records a visit for every
  unchecked vendor. Re-runs then showed two harness issues, both fixed: a dropped mid-hydration click (the spec
  follows the href) and the site cache surviving the e2e database reset (`e2e-db.mjs` now clears
  `.next/cache/fetch-cache`). After memory was freed: `standards.spec` passed on its own, then the full e2e suite
  passed (19 of 19). Next: ACX.

- **2026-12-15 (AC8 built)** · `feat/ac2-package`. All seven tasks built (checkboxes above). Seed: Hannah Lee
  (demo traveller, direct) is on day 3 of a trip in Kerala today (Kerala dates, so "today" holds after 18:30 UTC),
  with an earlier finished trip whose feedback has quote and GP consent but no approval; George's finished agency
  trip has health days, an airport transfer, a resolved late transfer, a bare referral and a score. The seed now
  logs health-day placement like the scheduler, so Reports counts seeded trips. Fixed on the way: the agency's
  referral line read "handed to medivision" (now just "Referred to MediVision on day 4"); the Day by day loading
  skeleton had an `aria-label` without a role (axe failed when it ran mid-load); the feedback buttons used the
  admin submit button and failed contrast (now `KitSubmit`); testimonial revalidation moved into `after()`
  (Decisions). Results: typecheck clean; vitest 37 files / 370 tests; e2e 18/18 on a fresh production build, with
  `inventory.spec` passing only on re-run (a click on "Deactivate" timed out once; it passed the run before, AC8
  does not touch it); new `after-trip.spec.ts` (Today, feedback with consent, plan another trip, incident refused
  then logged, approval reaching the homepage, agency summary and PDF, axe on Today and Feedback). Browser checks
  as Hannah, the admin and the Harbour & Hill owner, including the health-wording error and 375 px on Today and
  the summary. Not done: a real photo upload in the browser (covered by integration tests). Next: AC9.
- **2026-12-15 (AC8, plan)** · `feat/ac2-package`. Migration `in_trip_after_trip`: `Incident` (kind and resolution
  enums, staff-only note; a referral to MediVision has no note, enforced in SQL), `TripFeedback` (score 1 to 5,
  comment, GP free text, three consents under one wording version, approval needs quote consent, in SQL), task
  kind `PLAN_NEXT_TRIP`, file purpose `FEEDBACK_PHOTO`, timeline types `TRIP_STARTED`, `TRIP_COMPLETED`,
  `INCIDENT_LOGGED`, `INCIDENT_RESOLVED`. (1) The daily ops run also moves READY → IN_PROGRESS on the first day and
  IN_PROGRESS → COMPLETED after the last (milestones still do it by hand). (2) Traveller `/trip/today`; "Today" on
  `/admin/ops` across all travellers, "mine" filter. (3) Incidents on the admin trip page; the agency sees fixed
  wording only. (4) `/agency/trips/<id>/summary` and its PDF once completed. (5) `/trip/feedback`, consent
  withdrawal, admin `/admin/feedback` approval; the homepage shows approved quotes only. (6) "Plan another trip":
  agency inbox or a staff task. (7) `/admin/reports`.

- **2026-12-15 (AC7 built)** · `feat/ac2-package`. No schema change. Projection: an agency's traveller gets no
  prices, no catalogue and no edits (services refuse them; tested); change requests go to the agency inbox. Brand
  from the traveller's agency in header, titles and footer. New pages: Health days, Documents (itinerary PDF,
  travel documents staff upload on the trip, direct invoices), invoice page and PDF. Ask us deflects health
  questions before any model call. Fixed on the way: the agency form's age bands ("50–59") never matched the
  eligibility keys (`ageRangeOf` reads both). Seed: Maya, Sam and Fiona (agency travellers) can sign in to `/trip`.
  The golden path's traveller steps were stale since the portal redesign; rewritten against the current portal.
  `operations.spec` signs in as the seeded case manager (six admin sign-ins in five minutes hit the login limit).
  Results: typecheck clean; vitest 35 files / 344 tests; e2e 16/16 on a production build, axe (WCAG 2 A/AA, reduced
  motion) clean on My trip, Health days, Day by day, Documents and Ask us; browser check of the co-branded traveller
  at 375 px (no overflow; change request reaches `.mail.log`). `npm audit --omit=dev` lists pre-existing advisories
  (next, cross-spawn, postcss and others): left for ACX. `npm run lint` is not configured on this branch. Next: AC8.
- **2026-12-14 (AC7, plan)** · `feat/ac2-package`. No schema change expected. (1) Client projection: an agency
  trip's traveller gets no prices (`price`/`total` null) and cannot edit (`editable` false); block services refuse
  traveller edits on agency trips; Explore and AI suggestions hidden for them; a "Ask for a change" note goes to the
  agency inbox. (2) Brand from the traveller's agency (`brandContext`) in the portal header, title and footer.
  (3) My trip: case manager (trip's, else relationship manager), health days summary, links to new Health days and
  Documents pages. (4) Health days page: indicative tests by sex and age band, preparation, questionnaire status,
  take-home and serious-findings claims. (5) Documents: itinerary PDF, staff-uploaded travel documents
  (TRAVEL_DOCUMENT, new staff upload), a direct traveller's invoice (page, PDF, email). (6) Ask us: medical
  questions answered without the model ("ask your MediVision doctor"); prompt v2 logistics only. (7) Kerala feed kept,
  decision recorded. (8) Axe checks in e2e; golden-path portal steps brought up to date.

- **2026-12-14 (AC6)** · `feat/ac2-package`. Invoices and payments: migration `invoices_payments`; rules in
  `src/domain/billing/` (lines, schedule, status, cancellation refunds, PDF layout); `billing.ts` service; payment
  seam `src/lib/payments`; PDFs via `pdf-lib` (new dependency); admin `/admin/billing`, trip "Billing" panel, invoice
  page and PDF; agency `/agency/billing`, invoice page and PDF, invoice on the trip page; vendor form gains numeric
  cancellation terms; reopening a plan is refused while an invoice is live. Seed: billing settings (demo), Maya's
  trip invoiced and paid, a new approved trip waiting for its invoice. Tests: unit `billing.test.ts` (incl. PDF
  layout snapshot), integration `billing.test.ts` (issue, fee changes, numbering under concurrency and rollback,
  deposit gate and auto-start, overpayment, waiver audit, both providers, cancellation and credit note, client money,
  agency tenancy and PDF route), projection-leak test extended; e2e `billing.spec.ts`; golden-path updated. Results:
  typecheck clean, 33 files / 314 tests passed, seed ok; e2e billing + operations passed (production build).
  Browser: `/admin/billing`, trip billing panel (issue, overpayment error), invoice page and PDF, agency billing and
  invoice at 375 px (no overflow). Not run this session: full e2e suite (golden-path portal step was already failing,
  AC7). Next: AC7.

- **2026-12-14 (AC5)** · `feat/ac2-package`. Booking and operations: migrations `bookings_ops` (booking events,
  timeline, tasks, stored files, case manager and assistants, questionnaire flag, vendor booking email and terms,
  booking due/overdue/request fields; size and length checks) and `booking_request_task`; `operations.ts` and
  `files.ts` services; booking rules in `src/domain/bookings/ops.ts`; admin trip "Booking and operations" panel,
  `/admin/ops`, `/admin/files/<id>`, `/api/cron/ops` (+ `vercel.json`); agency trip "Booking and progress"; seed: a
  Harbour & Hill trip being booked (one overdue). `formatRelative` now reads future times ("in 3 d"). Tests: unit
  `booking-ops.test.ts`, integration `operations.test.ts` (case manager gate, one booking per item, request drafting
  without the name, send, decline task and agency notice, READY, overdue flags, milestones, agency projection, files,
  questionnaire field), projection-leak test extended; e2e `operations.spec.ts`; golden-path and inventory specs
  updated. Results: typecheck clean, 31 files / 291 tests passed, seed ok; e2e 11/12 passed (production build ok),
  the failure is the known pre-existing `golden-path.spec.ts` portal step (AC7). Browser: ops board, trip panel
  (draft, validation error), vendor form, agency progress at 375 px (no overflow, no console errors). Next: AC6.

- **2026-12-14 (AC4)** · `feat/ac2-package`. Agency trips: migration `agency_builder` (supplier lines, quotes,
  agency price, proposals, flight times, package variants, sex and age band, money and time checks), quote calculator
  and proposal status table (`src/domain/quotes/`), `agency-trips.ts` service, agency pages (trips, new traveller, new
  trip, trip builder with health days, own suppliers, pricing, proposal; package; home), public proposal page, staff
  proposal panel for direct trips, AI week draft. Tests: unit `quotes.test.ts` (pricing combinations, proposal states,
  week draft, medical-claims check), integration `agency-trips.test.ts` (tenancy, health-day locks, pricing, AI draft,
  proposal leak, confirm/approve, change after sharing, expiry, assumed prices), projection-leak test extended; e2e
  `agency-trip.spec.ts`. Results: typecheck clean, 29 files / 273 tests passed, seed ok; e2e 10/11 passed (production
  build ok), the one failure is the known pre-existing `golden-path.spec.ts` portal step ("What happens next", AC7).
  Browser: agency trip page and proposal at 1280 px and 375 px (no overflow), package and home pages, pricing sums
  checked by hand. Next: AC5.

- **2026-12-14 (AC3)** · `feat/ac2-package`. Agencies as tenants: migration `agencies`, agency portal (`/agency`:
  sign-in, invite link, agreement, home, travellers, team, brand), staff `/admin/agencies`, create from a partner
  request, channel protection, `/talk` routing, private storage seam, two demo agencies. New tests: unit
  `agencies.test.ts`, integration `agencies.test.ts` (auth, guards, team, tenancy leak, branding, database checks,
  routing) and `agency-clients.test.ts`; projection-leak test extended. Checked in the browser as the demo agency owner
  and the demo admin (sign-in error, cross-agency id → 404, colour error, 375 px, masking, owner filter).
  Typecheck, 27 files / 256 tests, build pass. e2e: new `agency-onboarding.spec.ts` passes (it caught the invite page
  unmounting its form after use; fixed). `golden-path.spec.ts` repaired for AC2 (health core is now a package
  health-day block) and runs to the known pre-existing failure (portal "What happens next", see AC1 results; portal
  rebuilt in AC7). `client-chat` prompt bumped for the "case manager" wording. Next: AC4.

- **2026-12-14 (AC2)** · `feat/ac2-package`. Package as data (migration `health_check_package`), domain eligibility /
  pricing / scheduler, staff editor at `/admin/health-check` (prices, fees, FX, tests and rules, health days, sample
  weeks), listing consent and masking, consultations-only `Component.kind`, site reading the package, interests in
  place of the module mix. Typecheck, 24 test files / 232 tests and build pass; checked in the browser as the demo admin
  (editor, error state, site tables and timetable, `/your-week` at 375 px). Lint not configured (pre-existing). Not
  run: e2e (golden path updated for interests). Next: AC3.

- **2026-12-11 (AC1)** · `feat/ac1-site`. Public site rebuilt for Aal Care: new content layer, cue components, eight
  pages, Become a partner with `AgencyEnquiry` (migration `agency_enquiry`) and an admin list, privacy and terms
  holding pages, indexing flag, `/safety` redirect, retired site code deleted. Typecheck, unit + integration, build and
  the site e2e pass; two older e2e specs fail for pre-existing reasons (AC1 results). Waiting on humans: domain,
  company details, legal text, photos, banyan art, MediVision price. Next: AC1 launch checks, then AC2.

- **2026-12-11 (AC0)** · `feat/aal-care`. Pivot plan written (`AAL-CARE-PIVOT-PLAN.md`) from the four Aal Care
  documents. AC0 done: trunk cut, docs rewritten, brand renamed to Aal Care (prompt versions bumped), copy guard with a
  shrinking baseline, claim registry, vendor scope audit. AC0.6 dropped (Decisions). Typecheck, unit + integration
  tests and build pass. Not run: e2e (renamed titles only; first full run at the end of AC1), lint (not configured).
  Waiting on humans: production branch, old branches, vendor scope review. Next: AC1 foundations (AC1.1 to AC1.5).

- **2026-12-04 (100 partners)** · `feat/real-vendors-11-18` → pushed to `feat/portal-experience` (production) at
  Vishnu's request, from his updated vendor list (xlsx) plus places beyond Kochi (Kottayam, Kozhikode, Wayanad,
  Kasaragod, Kannur, Palakkad, Thrissur, Thiruvananthapuram) to reach 100 with an even mix: 31 Health / 34 Wellness /
  35 Culture. New: 10 health (four dental centres, Clinic 7, Lourdes, Caritas, Jubilee Mission, Sanjeevanam,
  Prakriti Shakti), 20 wellness (Ayurveda resorts, heritage hotels, CGH Earth stays, Spice Coast Cruises) and 20
  culture (palace museums, forts, Fort Kochi heritage, Paradesi Synagogue, Edakkal Caves, Aranmula mirror makers).
  Only places with real photos of the place got in: from each place's own site (sourceUrl kept), or Wikimedia Commons
  under a free licence with author and licence in `credit` (for the forts, churches, synagogue, palaces, Lourdes,
  Jubilee). Credits must stay Latin-1, because the local DB is WIN1252 (a Malayalam credit broke the import: 22P05).
  Dropped for lack of real photos: FMS Dental, Keyhole Clinic, Nagarjuna, Specialists' Hospital, Amala, Giridhar Eye
  (stock images, adverts, event posters or a booking page only), Kalpathy, the Balaramapuram and Chendamangalam
  handloom villages, the RKK museum. Health stays a little behind: most hospital/Ayurveda sites (Meitra, Baby
  Memorial, Santhigiri, Dhathri and others) have only posters or stock images. Lourdes, Durbar Hall and the
  Indo-Portuguese Museum have one photo each. No practitioner or contact names, prices or medical claims. Facts in
  `_facts.json` (86 entries). Typecheck, 186 tests and build pass; `partners:import` loads 100 locally. 25 of the
  older partners still have no hero (all their photos are narrower than 1200px).

- **2026-11-27 (50 partners)** · `feat/real-vendors-11-18` → pushed to `feat/portal-experience` (production) at
  Vishnu's request. 20 more real partners to reach 50: 8 health (Lisie, VPS Lakeshore, Aster MIMS Calicut, Medical
  Trust, Renai Medicity, Sreedhareeyam, Vaidyaratnam, Little Flower), 6 wellness (Spice Village, Marari Beach,
  Eighth Bastion, Kalari Rasayana, Manaltheeram, Kumarakom Lake Resort), 6 culture (Napier Museum, Sree Chithra Art
  Gallery, Mattancherry Palace, KDHP Tea Museum, ENS Kalari, Kerala Kathakali Centre). Facts from each place's own
  site, a Kerala government site or keralatourism.org; Mattancherry and the Kathakali Centre (site refuses automated
  reads) from two published sources. Provenance in `_facts.json`. No photos (download needs a go-ahead). Because the
  production DATABASE_URL can't be pulled, `npm run build` now runs `partners:import --on-vercel-production`, which
  imports only when `VERCEL_ENV=production` and skips everywhere else. Typecheck, 185 tests and build pass.
  Not tried: Taj (site 403), Hill Palace, Periyar, Natanakairali, Agasthyam (sites unreachable or empty).
  Later the same day (Vishnu's go-ahead to download): photographs for 14 of the 20, from each place's own site
  (sourceUrl kept), picked by eye and converted with `scripts/partners-photos.mjs`. Left out: doctor portraits,
  ad banners with text, stock images and an architectural render, so VPS Lakeshore and Renai have none; Mattancherry
  (only Kerala Tourism photos, which we don't copy), Kathakali Centre (403), ENS Kalari (no usable images) and
  Kalari Rasayana (images shared across CGH Earth's Ayurveda site) also have none. The Lisie photo is cropped from
  a banner to the building alone.
  Then photos for four of the remaining six: VPS Lakeshore (3, its image gallery), ENS Kalari (5, its photo
  gallery), Kalari Rasayana (7, its own gallery page on cghearthayurveda.com) and Mattancherry Palace (7, Wikimedia
  Commons, CC BY-SA; the author and licence go in the new `credit` field, which the import now writes and the gallery
  shows). Renai Medicity (only stock images on its site, nothing on Commons) and the Kerala Kathakali Centre (site
  refuses downloads; the one Commons photo is from "Great K V Kathakali Centre", not confirmed to be the same venue)
  stay without photos.

- **2026-11-20 (real vendors)** · `feat/real-vendors-11-18` (from `feat/portal-experience`) · Nivedith's 18 Nov
  walkthrough: he wants real, internationally recognised partners to show people (accredited hospitals, CGH Earth,
  Ayurveda, culture). (1) 14 new partners in `data/partners/` (5 hospitals with JCI / ACHSI / NABH, 5 Ayurveda and
  CGH Earth stays, 4 culture institutions), every fact checked against the place's own site or keralatourism.org, or
  two published sources where the site blocks automated reads; provenance in `data/partners/_facts.json`, which the
  import now merges (accreditations, founding year, languages; also filled for Arya Vaidya Sala and Kairali). No
  photos, prices or experiences were invented: the new places use the "ask to arrange a visit" path. (2) Place page:
  "Visit their website" link (website is now in the client projection, by request), "What you can do here" renamed
  "Experiences at …", and an "Also near <town>" row. (3) The trip summary on Review and confirm came up blank on his
  Mac: plain passes no longer use the drop-shadow filter + mask (a known Safari painting failure); not re-tested in
  Safari. Typecheck, 185 tests and build pass. Next: photos for the new partners (needs a go-ahead to download), a
  kayaking operator (none found with recognition to check), and `partners:import -- --yes-remote` on production.

- **2026-11-04 (polish)** · `feat/site-polish` · Vishnu's review of the live site. (1) The "concierge, not a clinic"
  statement had huge gaps between words: its first-line indent was inherited by every word the scroll animation
  split out; split words now reset `text-indent`. (2) Explore showed one stethoscope for every health item: Heart,
  Joints and Dental (and Kerala's kitchens) now have their own Unsplash photographs. (3) Photos looked soft: images
  were sized to their box's width only, so a landscape photo in a tall box was stretched. Site photos now carry their
  original size, measure their box (`SiteImage`, cover crop + motion scale) and are fetched straight from Unsplash's
  CDN at that width (no second re-encode through Next); `deviceSizes` gained 1440/2400/2880 steps. Audited in the
  browser: every photo on the homepage and Why Kerala is fetched at ≥ its displayed pixels (1440 px and 375 px @2x).
  (4) "Your own mix" redrawn as ten days, ten photographs, with days moved between health, rest and Kerala; changed
  days turn over left to right. Fixes the zoom overflow of the old three-panel version.
  Tests: typecheck ✓, unit + integration 163/163 ✓, e2e 5/5 ✓ (inventory flaked once, passed on re-run), build ✓.

- **2026-11-04 (motion)** · `feat/site-redesign` · Vishnu: more scrollytelling, the page should build itself as you
  scroll. Added a motion layer (GSAP SplitText + ScrollTrigger, Lenis 1.3.11 for smooth wheel scrolling): line,
  letter and word text reveals, a scrubbed statement, photo wipes with parallax, the hero title assembling and lifting
  away, a place-name band, chapter words assembling, a sideways ten-day journey (desktop; swipeable on phones), a
  reading bar on How it works and a header that steps aside on scroll. Details in `website/DESIGN_DIRECTION.md` §12.
  Tests: typecheck ✓, unit + integration 162/162 ✓, e2e 5/5 ✓, build ✓; checked in the browser pane at 1440 and 390 px,
  including client-side navigation between pages (no console errors).

- **2026-11-03 (rebuild)** · `feat/site-redesign` · Vishnu: the site still looked AI-made and not premium; rebuild
  every page using his reference videos and vita-travel.webflow.io, with the structure from the 2 Nov call. Studied
  the references frame by frame and the live Vita Travel site; dealt a direction with the taste-skill and checked
  colour/type with ui-ux-pro-max. Homepage: the lake at dawn full screen with "Kerala" as a film title; who we are;
  Why Kerala as five full-screen chapters (backwaters, Ayurveda, hospitals, hills, heritage); Explore as a list beside
  a photograph that changes with the row; Your mix (photographs that widen with your split); how it works as four
  verbs; how we choose providers as plain columns; is it for you; prices set like a menu; FAQ; a last photograph
  with the invitation. Inner pages, `/talk` and the thank-you page rebuilt in the same system. Removed three.js,
  the scene components and the mobile bottom bar (the header button is always visible). Tests: typecheck ✓, unit +
  integration 162/162 ✓, e2e 5/5 ✓ (headings updated), build ✓; taste-skill inspector 0 FAIL on inner pages, homepage
  only flags reveals caught mid-animation. Next: Vishnu's look, then Nivedith's copy; our own photographs to replace
  the stock ones; one honest video clip for the hero if we find one.

- **2026-11-03 (rework)** · `feat/site-redesign` · Vishnu rejected the first look. Rebuilt the homepage as a scroll
  story over a 3D backwater (`components/site/three/backwater.ts`): sky and sun from dawn to night, mirror water,
  instanced palms and young palms, houses, two kettuvallams, Chinese fishing nets at the lake mouth, egrets, mist,
  a lamp-lit temple, moon, stars and fireflies; chapters on glass panels (`backwater-story.tsx`). Then a pinned
  vetting checklist that ticks itself, a pinned horizontal 10-day journey, photo panels that resize with "Your mix",
  steps with a rolling step number, parallax photo bands, full-screen photo heroes on the inner pages and a giant
  footer wordmark. Fixed a React/GSAP pin crash on navigation (pinned scenes now sit in React-owned wrappers).
  Tests: typecheck ✓, 162 unit + integration ✓, build ✓; e2e: homepage, /talk and pages specs ✓; **golden-path
  failed 4/4 runs and inventory 2/3, each at a link click right after a reload** (the client-router flakiness noted
  on 2026-10-23, in portal/admin flows this branch does not touch) — not confirmed unrelated, needs a look.
  Browser pane: every hour of the day at 1440 px, phone at 375 px, no horizontal scroll, no console errors.
- **2026-11-03 (later)** · `feat/site-redesign` · Built the first inner pages on shared blocks
  (`components/site/blocks.tsx`): `/how-it-works` (steps with "you / we / you receive", the trip page, what we don't
  do, pricing), `/why-kerala` (care and accreditation explained, classical Ayurveda with a no-claims note, places,
  seasons, getting there) and `/safety` (vetting, who does what, before you go, if something goes wrong). Menu now
  links to them and marks the current page; homepage previews link on. All copy placeholder in `content.ts` (covered
  by the no-outcome-claims test). Tests: typecheck ✓, 162 unit + integration ✓, e2e 5/5 ✓ (new: pages from the menu),
  build ✓. Browser pane: all three at 1366 px and 375 px, no horizontal scroll.
- **2026-11-03** · `feat/site-redesign` · Research (NN/g on older users and trust, Baymard, Laws of UX, WCAG 2.2,
  ASA/CAP health claims), reference study and audit → `website/DESIGN_DIRECTION.md`, approved with defaults. Built:
  new palette (kasavu / banyan / gold / laterite) and shell (all links visible on desktop, labelled "Menu" on phones,
  phone/email in header and footer), framed layered dawn hero with parallax and drifting mist, word-by-word
  statement, banyan that grows a root per How-it-works step, "Your mix" (presets + ±10% buttons, examples change,
  announced to screen readers), vetting checklist, sample journeys with mix bars and £/€ ranges, Why Kerala photo
  band, extended FAQ, "what happens next", sticky phone CTA; `/talk` form → LEAD + WEBSITE conversation (migration
  `website_enquiry`), `/talk/thanks`, "Website requests" card on the admin client page. Tests: typecheck ✓,
  162 unit + integration ✓ (new: mix/prices unit, website-requests integration), build ✓, e2e 4/4 ✓ (first run: 2 homepage assertions were wrong in the test, fixed); lint not
  configured (prompts), skipped; Lighthouse not measured (needs a deployed preview). Browser pane: 1366 px and 375 px, menu, form errors + submit, admin view.
- **2026-11-02** · `feat/public-homepage` · Nivedith's website call (Vishnu's recording, transcribed locally; notes in
  `inputs/2026-11-02-website-call-notes.md`). Built W.1: public homepage at `/` — hero (what is this, who it's for,
  concierge not a clinic, one line on waits and costs), How it works (4 steps), Why Kerala preview, Explore tiles by
  need (health check, heart, joints, dental, eyes, Ayurveda, culture: line, time, what you receive, indicative price),
  Is it safe, Is this right for you, Learn (coming soon), Transparent pricing, free-call CTA, FAQ. Slim sticky menu,
  "My trip" and "Free call" in the header, staff sign-in in the footer. Tests: typecheck ✓, 149 unit + integration ✓
  (new copy guardrail test: no outcome claims), build ✓, e2e 3/3 ✓ (new homepage spec; inventory failed once, passed
  on the next two runs). Checked in the browser pane at 1280 px and 375 px (fixed a 3 px header overflow).
  Next: Nivedith's review of the copy, then W.2 Why Kerala.

- **2026-10-23** · `feat/portal-ux-redesign` · Investor demo video (no app code changed). `demo/script.md` (8 scenes,
  Vishnu's ElevenLabs voiceover) and `demo/tools/`: Playwright recorder (in-page cursor, eased scroll, 2x captures
  at 4x slow motion against the production build and the reset `aalmaram_e2e` database), Whisper scene finder and
  an OpenCV compositor (background, window frame, camera zooms, voice placed per scene). Output 1:35, 1080p60;
  media stays local (`demo/out/`, `demo/vo/` ignored). The address bar shows the live domain, which only has this
  UI once PR #7 and this branch are deployed.

- **2026-10-23** · `feat/portal-ux-redesign` · Vishnu: the portal's UX is confusing for older clients. Researched
  the audience (NN/g senior usability, touch-accuracy studies, medical-travel trust surveys, our 14–15 Oct calls),
  wrote the UX plan and stress test (`docs/platform/portal-ux.md`: 3 personas × 15 situations; v1 and v2 rejected),
  then rebuilt the client portal: My trip home (step tracker, appointments, contact card, note, guide, Kerala),
  Day by day list with details / guided add / change / remove panels (URL-backed, Back closes), review-and-confirm
  page, Ask us page, Kerala page, new portal type and colour, SVG Kerala scene. Removed the board, docked chat and
  ideas rail. New `src/domain/trips/journey.ts` (+ unit tests). Tests: typecheck ✓, 147 unit + integration ✓,
  e2e 2/2 ✓ (golden path rewritten for the new flows; one earlier run hit a tab click that did nothing — tabs are
  now plain links, three runs green since). Checked in the browser pane at 1440 px and 375 px as the demo client:
  home, day list, details, add, move, remove, Back, chat ideas, review, confirm. Lint not run (not configured).
  Not done: formal accessibility audit, staff phone/photo (Blockers), real photos. Next: Vishnu's review.

- **2026-10-23** · `feat/portal-workflow-board` · Vishnu's portal feedback: itinerary as a one-look workflow board
  (day columns, compact cards, tap for details), AI "Ideas for you" rail with drag-and-drop, the assistant docked at
  the bottom and able to offer items from what the client types ("I love art"), ✓✓ / green ✓ booking status on each
  card. Added `Booking` (migration `booking`), `src/domain/bookings/status.ts`, a staff booking control on the admin
  trip page, and seed data (Marc's trip confirmed and part-booked). Tests: typecheck ✓, 144 unit + integration ✓,
  e2e golden path updated (results in the PR). Not done: native HTML5 drag only (on touch screens "Add" → day chips
  is the path), `BookingEvent`, payment gating. Next: human review of the PR.
- **2026-10-15** · `claude/optimistic-haslett-e831b1` · Docs only: PLAN.md and PROGRESS.md revised to the class diagram v1 and the 14–15 Oct decisions (no code or schema changes). Tests not run (nothing executable changed). Next: P0.1 baseline, then Phase 1 in the build order of PLAN.md §4.
- **2026-10-22 · MVP build plan** (goal: a demo Vishnu can show — admin vendor tool + client Feed + builder with cost + AI chat → itinerary).
  Stacked branches, one per phase, each from the previous: `feat/phase-1-vendor-profile` → `feat/phase-2-trips` →
  `feat/phase-3-portal` → `feat/phase-4-ai`.
  1. **Phase 1** — migration (Vendor profile fields + `accreditations[]`, HQ address, Branch, Practitioner,
     ComponentPractitioner, Component `durationMinutes` / `recoveryTimeMinutes` / `priceUnit`, data-migrating
     `location`, `accreditation`, `unit`); `src/domain/vendors/` (missing fields, client projection, block-price
     unit maths); vendor editor with branches + practitioners; component editor additions; vendor list counts;
     seed (blood test, Swedish massage, Fort Kochi walk, multi-branch lab, restaurant `FOR_TWO`, one incomplete vendor).
  2. **Phase 2** — migration + backfill (`User.roles`, Client profile fields + relationship manager, Trip,
     TripRequirements + TripModuleShare, Conversation, Itinerary 1:1 Trip with `confirmedAt`, blocks with
     `startsAt` / `addedBy` / `price` / `branchId`); `src/domain/trips/` (status table, module mix, block rules,
     pricing); admin trip page (requirements, conversations, health-core builder); publish / approve / change
     request flow retired.
  3. **Phase 3** — FeedPost + `/admin/feed`; portal shell (Feed · Itinerary · Calendar "soon" · Chat); timeline
     builder: "+" between blocks → suggestions or module → catalogue → component → branch → time; drag a block
     to another day; running total; health core locked; Confirm & lock (sets `confirmedAt`, freezes prices,
     trip → AWAITING_PAYMENT — the payment itself stays Phase 5).
  4. **Phase 4** — `src/lib/ai/` (`generateStructured`, fake provider default, AI Gateway provider behind a key),
     `AiRun` + `/admin/ai-runs`; requirements extraction; deterministic draft planner (slot budget → candidates →
     selection) placing `AI` blocks; slot suggestions; client chat with "Build my itinerary" and "Talk to a person".
  Deferred past the demo (noted, not built): P0.4 eval harness and P4.5 eval fixtures (no model key yet),
  P1.5 vendor drafting from a website, P3.2 automated feed ingestion (blocked), role-based permission split
  (roles stored, every staff member can still do everything).
- **2026-10-22 · MVP build** · branches `feat/phase-1-vendor-profile` (8da2400) → `feat/phase-2-trips` (f04e186) →
  `feat/phase-3-portal` (00149be) → `feat/phase-4-ai`. Built Phases 1–4 of the plan above, plus Confirm & lock from
  Phase 5. Verification at the end of Phase 4: `npm run typecheck` clean; `npm test` 134 passed (10 files);
  `npm run test:e2e` 2 passed (golden path: admin health core → client Feed → add + drag → AI chat build → confirm;
  inventory incl. branches/practitioners); `next build` ok (inside the e2e run). Lint not run: `next lint` is not
  configured in this repo (interactive setup). Browser check of admin vendor, trip and builder pages done in the dev
  server; the browser pane was hidden for part of the session, so drag-and-drop was verified by Playwright instead.
  Not done: evals (no key), real Instagram/news ingestion (P3.2), staff permission split (P2.1), formal accessibility
  audit (P3.7). Next: human review of the four PRs (merge in order), then Phase 5 (payment).
