# Aalmaram Health

**Live:** https://aalmaram-health.vercel.app (deploys from `main`)

Aalmaram Health brings clients (mostly international, 50+) to Kerala for
preventive health care, with wellness and culture woven around it. The team
fixes the **health core** of a trip; the client adds the rest day by day,
sees the cost as they go, takes AI suggestions if they like, then confirms. Domain model: [`docs/platform/class-diagram.md`](docs/platform/class-diagram.md).

A public homepage and two interfaces over one data model:

- **Homepage** (`/`) — the public landing page: what this is, how it works,
  explore by need with an interactive "your mix" (indicative £/€ prices), is it
  safe (how we vet), sample journeys, why Kerala, is it right for you, pricing,
  a free conversation with a person and FAQ. Every "book" button leads to
  `/talk`, which records a LEAD client with a `WEBSITE` conversation. Inner
  pages: `/how-it-works`, `/why-kerala`, `/safety`. Copy lives
  in `src/app/(site)/content.ts` and is placeholder until Nivedith rewrites it.
  The site is photography-led (credited Unsplash photographs of Kerala, set in
  `content.ts`), in Gambarino and General Sans (Fontshare, self-hosted in
  `src/app/(site)/fonts/`); motion is GSAP ScrollTrigger plus CSS sticky
  (`src/components/site/motion.tsx`, `why-chapters.tsx`).
- **Admin** (`/admin`) — for the team: what we offer (modules → catalogues →
  vendors with branches and practitioners → components), clients, trips,
  requirements, conversations, the health-core builder, the Feed and AI runs.
  **Operations** (`/admin/ops`, AC5): live trips by stage, overdue bookings,
  open tasks per person and **Today** (every traveller's items, pickups and
  health days marked, "Only my trips"). On a trip,
  *Booking and operations* assigns the case manager, starts booking (one
  booking per item), drafts each vendor request with AI for a person to send,
  records replies and confirmation files, and records in-trip milestones.
  The daily run starts and completes trips by date. **Incidents** (AC8) are
  logistics only: the agency sees one fixed line, and a referral to MediVision
  carries no note. **Feedback** (`/admin/feedback`) approves consented quotes for
  the homepage; **Reports** (`/admin/reports`) shows trips, conversion, fee
  revenue and on-time bookings by channel. **Standards** (`/admin/standards`,
  AC9) publishes summaries of the written procedures and shows whether every
  bookable provider is checked in person; vendors record vetting visits on
  their page, and a vendor without a current one cannot be added to a trip.
  Trips carry **complaints** (owner, respond-by date, response) and, staff only,
  a two-step serious-findings checklist with no clinical detail.
- **Traveller portal** (`/trip`) — designed for older travellers (reasoning and
  stress test in [`docs/platform/portal-ux.md`](docs/platform/portal-ux.md)).
  Travellers sign in with their email and a password staff set for them. The
  portal wears the traveller's brand: Aal Care for a direct traveller, the
  agency's name (and logo) for an agency's traveller, "with Aal Care" when
  co-branded. Tabs: **My trip** (where things stand, the days, the case
  manager, a taste of Kerala), **Day by day** (the plan read like a printed
  itinerary; a direct traveller adds and moves things until they confirm; an
  agency's traveller sends their agency a change request and sees no prices),
  **Health days** (times, places, fasting, the indicative tests their
  MediVision doctor confirms, the questionnaire, what they take home),
  **Explore** (direct travellers only) and **Ask us** (the case manager first,
  then an assistant that answers trip logistics only and sends health questions
  to the MediVision doctor). **Documents** (`/trip/documents`) holds the
  itinerary PDF, vouchers staff upload and a direct traveller's invoices;
  medical reports come from MediVision, never through us. During the trip
  **Today** (`/trip/today`) shows the day, pickups and who to call; from the
  last day **Feedback** (`/trip/feedback`) takes a score, words, photos and
  three separate, withdrawable consents, and "Plan another trip" goes to the
  agency or the team.

Agencies (`/agency`) see each trip's booking progress, their Aal Care contact
and a timeline, refreshed every minute, the complaints on their trips with our
response, our published standards, and after the trip a summary
(`/agency/trips/<id>/summary`, also as PDF) with no medical content.

---

## The demo in five minutes

1. Sign in at `/login` (`admin@aalmaram.test` / `Aalmaram!Demo1`, local only).
2. **Vendors** → *Backwater Diagnostics Centre (demo)*: profile, five branches,
   practitioners, components with duration and price unit. *Thekkady Trail
   Guides (demo)* shows the "missing fields" list.
3. **Trips** → Elena's trip: requirements (40/30/30 mix), the discovery call,
   and the itinerary with her health core. Try **Suggest activities (AI)**.
4. In a private window open `/trip/sign-in` as Elena: `elena.fischer@example.com`
   with the demo password above (the seed gives demo clients the admin's
   password; on a real client, **Clients** → the client → *Portal access* →
   type a password → *Create login*, then share it with them).
5. As Elena: **My trip** shows step 1 of 5, her health appointments and her
   contact. **Plan my days** → *Add something to Day 2* → Culture & sights →
   Restaurants → a dinner → Evening → **Add to my trip**, and watch the total;
   open it → *Change day or time* to move it. In **Ask us**, tap *Art and
   dance* and add the idea it offers; *Suggest things for my free days*;
   finally **Review and confirm** → *Yes, confirm my trip* — My trip moves to
   step 3 and every activity shows ✓✓. Back in admin the trip is awaiting
   payment; set a block's **Booking** to *Confirmed by provider* and the
   client sees a green ✓ "Booked".
6. *Marc Dubois (demo client)* (`marc.dubois@example.com`) has a confirmed,
   part-booked trip: sign in as him to see the ticks straight away.
7. **Feed** → *Fetch new posts now*: without Instagram credentials it pulls
   demo posts for each vendor with an Instagram link; the assistant features
   two and hides the promotion and the health claim, each with its reason.

---

## Quick start

Requires **Node 20+** (Node 22+ recommended: the AI SDK targets it). No Docker
or system PostgreSQL needed — a real PostgreSQL server is downloaded and run for you.

```bash
npm install
cp .env.example .env
npm run db:start      # leave running: starts PostgreSQL on port 5433
```

In a second terminal:

```bash
npm run db:migrate && npm run db:seed && npm run dev
```

All seeded vendors, practitioners, components, clients and feed posts are
**fictional** and suffixed `(demo)`.

> **Careful with `.env.local`.** `next dev` loads `.env.local` over `.env`. If a
> Vercel-pulled `.env.local` holds a remote `DATABASE_URL`, the dev server talks
> to that database. Start it with `DATABASE_URL` set explicitly, or keep
> `.env.local` free of database URLs.

---

## Commands

| Command              | What it does                                         |
| -------------------- | ---------------------------------------------------- |
| `npm run db:start`   | Start local PostgreSQL (foreground; Ctrl+C stops it) |
| `npm run db:migrate` | Create/apply migrations (development)                |
| `npm run db:deploy`  | Apply existing migrations (production)               |
| `npm run db:seed`    | Load demo data (idempotent)                          |
| `npm run dev`        | Development server on :3000                          |
| `npm run build`      | Production build (runs `prisma generate` first)      |
| `npm run typecheck`  | TypeScript, no emit                                  |
| `npm test`           | Unit + integration (Vitest) — truncates the dev DB   |
| `npm run test:e2e`   | End-to-end (Playwright) on its own `aalmaram_e2e` DB |
| `npm run db:restore-check` | Read-only check of a (restored) database      |

---

## Architecture

Single Next.js App Router application. Server Components read, Server Actions write.

```
src/
  app/(site)/              public homepage (copy in content.ts)
  app/admin/…              admin screens; one actions.ts per area (trips, vendors, feed…)
  app/trip/(portal)/…      traveller portal: My trip, Day by day (+ /confirm), Health days, Explore, Ask us, Documents, invoices, Kerala
  app/trip/sign-in         client email + password sign-in
  app/api/cron/feed        daily vendor Instagram → Feed run (vercel.json)
  components/builder/      the staff itinerary builder (and the add panel the portal reuses)
  components/portal/       the client's day list, panels, chat, contact card and Kerala scene
  domain/                  framework-free business logic, unit-tested
    vendors/               profile checklist, durations, price units
    trips/                 status machine, block rules and pricing, module mix,
                           builder view model (the client-safe projection), queries
    ai/                    planner, requirements extraction, chat script, PII, safety
    reports/               What-to-Expect generation
  lib/
    ai/                    generateStructured (AI SDK → Vercel AI Gateway, or fake) + prompts
    services/              itinerary-blocks (all block writes), ai-planning, activity log, email
    auth/ validation/      sessions and guards; Zod schemas + the runAction wrapper
prisma/                    schema, migrations, seed (+ seed-inventory, seed-trips, seed-feed)
tests/                     unit/ integration/ e2e/
```

### Decisions worth knowing

- **One builder, two audiences.** `ItineraryBuilder` renders a client-safe view
  model (`BuilderTrip`) for both staff and client. Permissions are decided
  server-side in `src/lib/services/itinerary-blocks.ts`: staff may change any
  block; a client only their own and the AI's, never the health core, never
  someone else's trip, never a confirmed itinerary.
- **Block times are Kerala wall-clock times** stored as "floating" UTC
  timestamps (09:30 → `09:30Z`, always formatted in UTC).
- **Prices are `Decimal` end to end.** A block costs the component price × its
  unit: per person × travellers, *for two* × ⌈travellers ÷ 2⌉ (restaurants), per
  group × 1. Prices follow the traveller count until the client confirms; then
  they are frozen.
- **Confirm → lock → pay → book.** Confirming sets `Itinerary.confirmedAt` and
  moves the trip to *awaiting payment*; staff can reopen it. Payment and booking
  are not built yet.
- **AI is always a draft.** The AI adds only `AI` blocks labelled *Suggested*,
  around the untouched health core and the client's own choices; the client
  keeps or removes them and must still confirm. See [AI](#ai).
- **Every write goes through `runAction()`** (Zod parsing, readable errors) and
  returns a destination; the browser does a full navigation
  (`useActionRedirect`) because client-side transitions after Server Actions
  were unreliable in this stack.

---

## Data model

Package A, *what we offer*: `Module` 1─n `Catalogue` 1─n `Component` n─1
`Vendor`; `Vendor` 1─n `Branch`, 1─n `Practitioner`; `Component` n─n
`Practitioner`; `FeedPost` 0..1─ `Vendor`.

Package B, *the client's journey*: `User` (staff, `roles`) 0..1─n `Client`
(relationship manager); `Client` 1─n `Trip`, 1─n `Conversation`; `Trip` 1─0..1
`TripRequirements` (+ `TripModuleShare` mix), 1─1 `Itinerary` 1─n
`ItineraryItem` (a block: component, optional branch, `startsAt`, `addedBy`
TEAM/CLIENT/AI, frozen `price`), 1─0..1 `Report`.

Audit: `ActivityLog` (ids and counts only), `AiRun` (every model call).
Inventory is never deleted (`RESTRICT`), only deactivated; a client's trips,
itineraries, blocks, requirements and conversations cascade with the client.
`ChangeRequest` is legacy from the retired proposal flow and no longer written.

Money (AC6): `Trip` 1─n `Invoice` (or credit note; number `AAL-YYYY-0001`
from `InvoiceCounter`) 1─n `InvoiceLine`, `PaymentSchedule` (deposit,
balance), `Payment`; `Trip` 1─n `MoneyOut` (vendor payments, refunds) and
`CancellationQuote`. An invoice copies everything it prints when issued and
never changes; booking starts once the deposit is recorded.

---

## AI

- All model calls go through `generateStructured` in `src/lib/ai/`: structured
  output validated by Zod, one repair retry, an `AiRun` row per call (no prompts
  or client text — ids and counts only), prompts versioned in `src/lib/ai/prompts/`.
- **`AI_PROVIDER=fake` is the default** — deterministic and offline; development,
  tests and CI always use it. Set `AI_PROVIDER=gateway` with
  `AI_GATEWAY_API_KEY` (or Vercel OIDC) to call real models through the Vercel AI
  Gateway: `AI_MODEL_REASONING` (default `anthropic/claude-sonnet-5.5`) drafts
  itineraries, `AI_MODEL_FAST` (default `anthropic/claude-haiku-5.5`) extracts
  requirements and chats.
- **Requirements** — conversations (PII minimised) → summary, module mix, pace,
  budget, must-haves, things to avoid, and a brief for the team.
- **Draft itinerary** — a deterministic planner (pace budget per day, gaps around
  existing blocks, must-haves first, then the module furthest below its target
  share, each at a sensible time of day); the model may re-pick from the same
  candidates, and anything invalid (unknown ids, clashes, outside the day) is
  dropped.
- **"+" suggestions** — deterministic ranking of what fits the gap.
- **Chat** — a discovery assistant on **Ask us**, with ready-made questions to
  tap and "Suggest things for my free days"; it answers wishes ("I love art" →
  Kathakali) with up to three ideas (ids validated against what it was offered)
  that go onto a chosen day at a time that suits them. Health is never
  suggested to the client: the team arranges the health core. It never gives medical advice: prompts forbid it and every model
  sentence passes `src/domain/ai/safety.ts` before it is stored or shown.

---

## Security and privacy

- **Admin auth** — bcrypt, HS256 JWT in an `httpOnly` cookie, rate-limited login.
- **Client portal auth** — email and a password staff set (bcrypt, 10+
  characters, never emailed), the same rate-limited, non-enumerating login as
  staff. Resetting the password invalidates every earlier client session.
- **Ownership is proved server-side, always.** The portal derives the client
  from the session; every trip and block id from the browser is re-checked.
  Integration tests cover cross-client access in both directions.
- **The portal renders projections.** The builder view model and the feed query
  select client-safe fields only; tests assert that vendor contacts, internal
  notes, cost metadata, requirements and transcripts never appear.
- **Privacy** — transcripts, summaries and requirements are staff-only, redacted
  from logs and never stored in `AiRun`. Personal details are removed before text
  goes to a model. `/admin` and `/trip` responses are `no-store`.
- **Export and erasure (ACX.3)** — client page → Privacy: staff download a
  client's data as JSON; admins erase it (anonymised in place; invoices and
  payments kept), refused while a trip is being paid for, booked or travelled.
  The daily run erases stale website leads and old agency enquiries. What each
  table holds: `docs/platform/data-inventory.md`.
- **AI review gate (ACX.8)** — a direct traveller cannot confirm until staff
  approve the assistant's suggestions on the trip page.
- **Rate limits** are shared across instances (Postgres, `RateLimitBucket`). The
  public site sets no cookies; only the three sign-in sessions exist.
- **Delivery log** — every email writes a `NotificationLog` row (kind, status,
  hashed recipient; no address or words). Unhandled server errors are logged by
  `src/instrumentation.ts` with the route pattern only.
- **Restore** — `docs/platform/restore-runbook.md`; `npm run db:restore-check`
  reads a restored database and prints what it holds.
- No compliance claims are made; retention periods and what erasure keeps are
  open questions for a lawyer (PROGRESS.md → Blockers).

---

## Testing

From the latest run (2026-11-03):

| Suite                       | Result                     |
| --------------------------- | -------------------------- |
| Unit + integration (Vitest) | **150 passed** (14 files)  |
| End-to-end (Playwright)     | **3 passed**               |
| `tsc --noEmit`              | clean                      |
| `next build`                | succeeds                   |

The Playwright golden path: admin creates a client and trip → records a 40/30/30
mix → places the blood test at the Fort Kochi branch (€370 for two) → creates the
client's login → a wrong password is refused → client signs in and lands on My
trip → filters and searches Explore and reads about a provider → can't touch the health core, and Back closes
the details → adds a dinner priced for two (total €405) → moves it to another day
with buttons → tells the assistant "I love this art" and adds the Kathakali it
offers → *Suggest things for my free days* adds suggestions around the health
core → reviews and confirms (✓✓) → admin sees the trip
awaiting payment and records a booking → the client sees the green ✓. A second spec covers vendor, branch,
practitioner, catalogue and component administration.

---

## Deployment

Vercel with Neon Postgres (Marketplace). **Pushing to `main` deploys
production.** Set `DATABASE_URL`, `SESSION_SECRET` (32+ chars), `APP_URL`,
`EMAIL_TRANSPORT=log` (until a provider is chosen), and for real AI
`AI_PROVIDER=gateway` (+ a gateway key or OIDC). Migrate with
`npm run db:deploy`. Never set `SEED_ADMIN_*` in production; create staff
logins with `ADMIN_PASSWORD='…' npm run admin:create -- <email> "<name>"`
(re-running it resets that account's password).

The Phase 2 migration backfills existing data: every itinerary becomes a trip,
items become timed blocks, intake text becomes the trip's requirements.

---

## Known limitations

- Payments are recorded by staff (bank transfer, `PAYMENT_PROVIDER=manual`);
  no card provider is connected. Invoice wording, company and bank details and
  the deposit terms are planning figures until the accountant has advised.
  Cancellation is whole-trip only. A direct traveller sees their invoice on
  `/trip/documents`; an agency's traveller is invoiced by their agency. Vendor emails use `EMAIL_TRANSPORT=log` until a provider is
  chosen (ACX.1), so requests are written to `.mail.log`, not sent. The daily
  `/api/cron/ops` run only flags overdue bookings; it never contacts anyone.
- Vendors' Instagram reaches the Feed only once `INSTAGRAM_ACCESS_TOKEN` and
  `INSTAGRAM_BUSINESS_ACCOUNT_ID` are set, and only for vendors on business or
  creator accounts. The AI judges captions, not the images. Instagram image
  URLs expire, so the daily run refreshes them. Kerala Tourism and news are
  still added by hand.
- Staff roles are stored but not enforced: every staff member can do everything.
- AI drafts pick a provider's first branch; the client can change it.
- No evals have been run against a real model yet (no gateway key).
- Every mutation reloads the page; the in-process rate limiter assumes one instance;
  no pagination on list views.
