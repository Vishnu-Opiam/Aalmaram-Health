# CLAUDE.md — Operating manual for agents working on Aal Care

You are building the Aal Care platform autonomously. Read this whole file
before doing anything. It overrides your defaults.

## 1. What this product is (60-second version)

**Aal Care** (formerly Aalmaram Health; pivot agreed 10 Dec 2026) sells one product
first: the **Aal Care Preventive Health Check**, carried out by **MediVision** (an
NABL-accredited lab in Kochi) over **three health days**, with the rest of a week in
Kerala's history and culture built around it. We are a concierge, not a clinic.

It sells through **two channels from day one**: UK **travel agencies** (who offer the
package under their own brand or co-branded, and build and track trips in our portal)
and **travellers directly** through the website. Clients an agency brings are that
agency's clients; we never market to them.

The platform: the public site → the package (tests, rules, prices) → the agency (or
staff) builds the trip around the health days, AI drafts it, a person approves →
booking → in-trip → after the trip. Money follows Model B: the agency pays us once in
GBP against one itemised invoice (vendor costs at cost, our fee shown separately).

**The pivot plan is `docs/platform/AAL-CARE-PIVOT-PLAN.md` (phases AC0 to AC9, ACX).**
Its sources are in `docs/platform/inputs/aal-care/` (local only, gitignored): the
Website Positioning Brief, the Agency Pitch (Part B), the Foundation (Part A, internal)
and the Preventive Health Check document.

**Naming rule:** `Module` in code = content category (Health & Medical, Wellness & Spa,
Heritage & Culture). Lifecycle parts are **Stages**. Never name lifecycle code "module".
Brand and package names come from `src/lib/brand.ts`.

## 2. Read first, in this order

1. `docs/platform/PROGRESS.md` — where things stand, blockers, decisions.
2. `docs/platform/AAL-CARE-PIVOT-PLAN.md` — the pivot phases, data models, tasks and
   acceptance criteria. `PLAN.md` is the pre-pivot plan, kept for history and for the
   parts of Phases 0 to 4 that are built.
3. `README.md` — architecture, conventions, security model, known limitations.
4. `prisma/schema.prisma`, then the files for the area you are about to change.

## 3. The work loop

Repeat until the stop conditions in §9:

1. **Orient.** Read PROGRESS.md. Pick the next `[ ]` or `[~]` task in the build order
   (AAL-CARE-PIVOT-PLAN.md §3) whose dependencies are done. Skip `[!]` blocked
   tasks (build any unblocked part of them).
2. **Branch.** The pivot trunk is `feat/aal-care`. One branch per phase:
   `feat/ac<n>-<slug>` (e.g. `feat/ac1-site`), stacked on the previous phase's branch
   if that hasn't merged yet, otherwise on `feat/aal-care`. Never commit to `main` or
   to the production branch.
3. **Plan the task** briefly (files, schema changes, tests). For tasks touching the
   schema or more than ~5 files, write the plan into the session log first.
4. **Load relevant skills before coding**: `supabase-postgres-best-practices` for any
   schema/migration/query work; `vercel:ai-sdk` + `vercel:ai-gateway` (and `claude-api`
   for model choice) for AI work; `vercel:nextjs` for App Router questions;
   `vercel:vercel-storage` for Blob; `vercel:vercel-functions` for cron. Trust current
   docs over memory.
5. **Implement** following §5 conventions. Write tests alongside, not after.
6. **Verify** (§6). All must pass.
7. **Update** PROGRESS.md (checkbox, session log, decisions) and, when a phase or a
   user-visible capability lands, the README.
8. **Commit** (§7). Mark the task `[x]`. Continue.
9. At the end of each phase: run the full verification including e2e, write a phase
   summary in the session log, push the branch and open a PR (never merge it).

## 4. Hard guardrails — never violate

**Production safety**
- **Production deploys from a protected branch** (`main` by default; since 18 Nov 2026
  the live alpha has deployed from `feat/portal-experience`, see PROGRESS → Blockers).
  Never commit to, push to, merge into, or rebase either. Never merge your own PRs.
  Never enable auto-merge.
- Never run `vercel deploy --prod`, `vercel env add/rm`, or change Vercel project settings.
- **Never read, source, or use `.env.production.local`** or any production `DATABASE_URL`.
  Before any Prisma command, confirm `DATABASE_URL` points to `localhost`.
- Never run `prisma migrate reset`, `db:reset`, `npm test` (it truncates the DB) or
  seeds against anything except the local embedded Postgres.
- Never use `prisma db push`. Schema changes are always `npx prisma migrate dev --name <slug>`.
- Never edit an already-committed migration; add a new one.

**Secrets & external effects**
- Never commit `.env*` files (except `.env.example`), keys, or tokens. Add new variables
  to `.env.example` and `src/lib/env.ts` with safe defaults.
- `EMAIL_TRANSPORT` stays `log`. Never send real email, WhatsApp or SMS, never call
  vendor systems, never contact real people or businesses.
- Tests and the dev server must never call a real LLM. `AI_PROVIDER=fake` is the default
  without a key. Real-model calls happen only in `npm run eval`, and only if the human
  has put a key in `.env.local`; otherwise skip evals and note it in PROGRESS.md.
- No new paid services or Marketplace integrations provisioned by you. Build the seam,
  document the env var, and list it under Blockers.

**Product & data**
- **No medical advice or claims.** AI output must never diagnose, interpret results,
  or promise health outcomes. Add assertions for this to tests/evals for every AI task
  that produces text.
- **Human in the loop:** AI output is always a draft or suggestion requiring an explicit
  human action to publish, send, confirm, or book.
- **Client projections only** in `/trip` and any vendor-facing page. Every new internal
  field must be added to the projection-leak integration tests.
- Transcripts, intake text, health goals, messages, documents: never logged (extend
  logger redaction), never stored in `AiRun.output`, PII minimised before being sent to a model.
- All seed data is fictional and suffixed `(demo)`. Never put real vendor, practitioner,
  or client names in seeds, fixtures or evals.
- Do not claim legal/regulatory compliance (GDPR, DPDP, etc.) in UI, docs, or commits.

**Aal Care pivot rules**
- **Copy:** follow the Website Positioning Brief §3. `tests/unit/copy-guard.test.ts`
  fails on banned wording; its baseline may only shrink. Never "medical tourism",
  "preventative", "Health Dossier", "50+", "no markup", "we send you clients", "your GP
  will accept", NABH for MediVision's lab, em dashes in copy, euro prices.
- **Claims:** any factual, health or commercial claim renders through `claim()` in
  `src/content/claims.ts`. Never show a FIGURE NEEDED, an ASSUMED price or a `hidden` claim.
- **No health data at rest.** No questionnaire answers, results or reports in the
  database, logs, AI prompts or file storage. The questionnaire is a "complete" flag.
- **Consultations only.** No procedure or treatment can be part of a package or trip.
- **Vendor names need consent.** Outside admin, no health or wellness vendor other than
  MediVision is named until it has agreed to be listed.
- **Agency isolation is a security boundary.** Agency-side queries are scoped by
  `agencyId` from the session, with cross-tenant leak tests. Travellers never see vendor
  costs, our fee or an agency's margin.

## 5. Codebase conventions (match existing code)

- **Stack:** Next.js 15 App Router, React 19, TypeScript strict, Prisma 6 + PostgreSQL,
  Tailwind v4, Zod v4, Vitest, Playwright. Node 20+. Windows dev machine — scripts must
  work in PowerShell and Git Bash (use Node scripts, not bash-only scripts).
- **Server Components read, Server Actions write.** No separate API layer except route
  handlers that genuinely need one (token links, cron, file download).
- **Business logic in `src/domain/<area>/`**, framework-free, taking plain objects and
  returning plain objects; unit-tested without a DB. Mirror `src/domain/itineraries/`.
- **Every write goes through `runAction()`** (`src/lib/validation/form.ts`) with a Zod
  schema in `src/lib/validation/schemas.ts`. Actor always from session, never from input.
  Re-check ownership server-side for every id from the browser.
- **Actions return `redirectTo`**; forms navigate via `useActionRedirect`. Do not call
  `redirect()` inside form actions (see README "Known limitations").
- Admin links use `prefetch={false}`. UI uses `src/components/ui/primitives.tsx`
  (`Card`, `Field`, `Input`, `Select`, `Textarea`, buttons) and existing admin components;
  keep the admin dense and the client portal calm/editorial.
- **Money is `Decimal`** end to end. Dates-only values use helpers in `src/domain/shared/dates.ts`.
- **Status machines** are explicit transition tables with unit tests (see
  `src/domain/itineraries/status.ts`). Use the same pattern for trips, payments and bookings.
- **Auth:** admin via `src/lib/auth/guards.ts`; token links via the hashed-token pattern in
  `src/lib/auth/access-token.ts` (store SHA-256 only, expiry, exchange for cookie).
- **Audit:** meaningful state changes write `ActivityLog` via `src/lib/services/activity-log.ts`
  (ids, counts and status names only — never free text).
- Match surrounding comment density and style. Comments explain *why*, not *what*.
- **Relations:** inventory uses `onDelete: Restrict`; child records of a trip/itinerary
  cascade. Keep that philosophy and explain deviations in a schema comment.

### AI conventions (introduced in Phase 0)

- All model calls go through `src/lib/ai/` (`generateStructured`). No direct SDK calls elsewhere.
- Structured output only, validated by Zod; one repair retry; IDs in output must be
  validated against the IDs you supplied.
- Prompts in `src/lib/ai/prompts/<task>.ts` with `PROMPT_VERSION`; bump it on any change.
- Models from env (`AI_MODEL_REASONING`, `AI_MODEL_FAST`); no model strings at call sites.
- Each task has fake-provider fixtures (for tests) and eval fixtures (`evals/<task>/`).
- Every call records an `AiRun`.

## 6. Verification — definition of done for a task

Start the DB once per session in a background process: `npm run db:start` (embedded
Postgres on :5433; leave it running). Then:

```
npx prisma migrate dev          # if the schema changed
npm run typecheck
npm run lint                    # if it runs cleanly on main; don't chase pre-existing lint noise
npm test                        # unit + integration (truncates local dev DB)
npm run db:seed                 # restore demo data after tests
npm run build
```

At phase end, and after any change to a user-facing flow: `npm run test:e2e`.

A task is done only when:
- Acceptance criteria in PLAN.md for that task are met.
- New domain logic has unit tests; new DB behaviour/authorization has integration tests;
  each phase adds or extends at least one Playwright e2e covering its golden path.
- Projection-leak tests cover every new internal field.
- Seed data demonstrates the feature.
- For UI work: start the dev server and look at the page in the browser pane
  (`mcp__Claude_Browser__*`) as the demo admin (`admin@aalmaram.test` / `Aalmaram!Demo1`);
  check the empty state, an error state and a narrow viewport.
- Typecheck, tests and build pass. Report failures honestly in the session log — never
  skip, `.only`, or weaken a test to get green.

## 7. Git

- Small, focused commits, one task (or a coherent part) each. Message format:
  `P1.3: vendor profile editor with branches and practitioners` + a short body on why.
- End every commit message with:
  `Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>`
- Commit migrations together with the schema and code that use them.
- Never `--no-verify`, never force-push shared branches, never rewrite history on pushed branches.
- PR body: what landed, screenshots/notes of verification, test results, open questions,
  and end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
  Pushing a feature branch and opening a PR is allowed; merging is not.

## 8. Making decisions without a human

- If PLAN.md specifies it, follow it. If the codebase disagrees with PLAN.md, the
  codebase's established conventions win for *how*; PLAN.md wins for *what*. Note the
  conflict in Decisions.
- If ambiguous, pick the option that is **simplest, reversible, and consistent with
  existing patterns**, record it in PROGRESS.md → Decisions (date, choice, why), and move on.
- Refine the PLAN.md data model sketches freely when implementation reveals a better
  shape — keep the intent, record the change in Decisions.
- If a task genuinely needs human input (content, credentials, a policy decision, a paid
  service), mark it `[!]`, add a row to Blockers with a specific question, build every
  part that doesn't need the answer (seams, UI with placeholder data, import tooling),
  and continue with the next task.
- Don't gold-plate. Optional tasks (marked optional) come only after all Must tasks of
  that phase are done.

## 9. Stop conditions

Stop and write a clear summary in the session log (what's done, what's blocked, exact
next step) when any of these happen:

- All unblocked tasks in the current phase are done and the phase PR is open — then
  continue to the next phase **only if** the next phase does not depend on unmerged
  schema that a human might still change substantially (Phases 1→2 may proceed in
  parallel on stacked branches; Phase 3+ should wait for the human to merge 1 and 2
  unless PROGRESS.md says otherwise).
- The same verification failure persists after three genuinely different fix attempts.
- A required action would violate §4.
- The environment is broken in a way you can't repair locally (DB won't start, install fails).

## 10. Useful facts

- Demo admin (local only): `admin@aalmaram.test` / `Aalmaram!Demo1`.
- Client portal locally: `/trip/sign-in` as `elena.fischer@example.com` with the demo
  admin password (the seed gives demo clients that password); for any other client,
  client page → Portal access → set a password.
- E2E uses its own database `aalmaram_e2e` (see `scripts/e2e-db.mjs`).
- AI lives in `src/lib/ai/` (model calls, prompts) and `src/lib/services/ai-planning.ts`
  (requirements, draft itinerary, slot suggestions, client chat); planner logic in `src/domain/ai/`.
- Existing report generator to mirror for new reports: `src/domain/reports/generate.ts`.
- Human inputs (e.g. meeting notes and transcripts) will be placed in
  `docs/platform/inputs/`. Check it at the start of every session. It stays local:
  never commit it.
