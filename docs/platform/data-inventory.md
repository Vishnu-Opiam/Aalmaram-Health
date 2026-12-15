# Data inventory (ACX.3)

What personal data each table holds, who can see it, and what export, erasure and retention do with it. This
describes the mechanics the platform has; it is not a legal position, and nothing here claims compliance with any
law. Retention periods are holding values until a lawyer sets them (PROGRESS.md → Blockers).

**Erasure** (`eraseClient`, admin only, on the client page) replaces a client's personal data with placeholders
and deletes what only they wrote or sent. It is refused while a trip is being paid for, booked or travelled.
**Export** (`/admin/clients/<id>/export`, any staff) downloads everything below marked "export" as JSON.
Both write an `ActivityLog` row with ids and counts only.

## Travellers

| Table | Personal data | Seen by | Export | Erasure |
|---|---|---|---|---|
| `Client` | name, email, phone, date of birth, address, city, postcode, country, sex, age band, general preferences, marketing opt-in, password hash | staff; the client; their agency (name, email, country) | yes (no hash) | replaced with "Erased client", `erased-<id>@erased.invalid`, nulls; password removed; status ARCHIVED |
| `Conversation` | call and message transcripts, summaries (may hold health goals) | staff | yes | deleted |
| `Trip` | trip name (may hold a first name), flight times, stay notes | staff; client; agency | yes | name "Erased trip", stay notes removed; a trip still in planning is cancelled |
| `TripRequirements` | summary, must-haves, avoid, interests (may hold health goals) | staff; AI planner (minimised) | yes | emptied |
| `Itinerary`, `ItineraryItem` | notes to and about the client | staff; client (client-facing notes) | client-facing notes | notes removed |
| `ChangeRequest` | the client's own messages | staff; agency | yes | deleted |
| `Report` | generated trip reports | staff; client | no (client already has it) | deleted |
| `Booking` | the request sent to a vendor (contains the traveller's name) | staff | no | request subject and body removed; status, dates and vendor reference kept |
| `TripFeedback` | score, words, GP answer, attribution, three consents | staff; website (approved quotes only) | yes | words, GP answer, attribution, approval and consents removed; score kept |
| `StoredFile` (TRAVEL_DOCUMENT, FEEDBACK_PHOTO) | vouchers, tickets, photos | staff; client | file names | rows deleted, then stored objects deleted |
| `Complaint` | what went wrong, our response (no health details by rule) | staff; agency | yes | text replaced with "Erased." |
| `Task`, `Incident` | staff notes (logistics only by rule) | staff | no | notes removed |
| `Invoice`, `Payment` | bill-to snapshot (name, address) on each invoice | staff; payer | invoice numbers and bill-to | **kept**: money records (see Decisions) |
| `SeriousFindingCheck` | two yes/no answers, no text | staff | no | kept (no personal data) |
| `ActivityLog` | ids, counts, status names; actor label (staff name, or the client's name for portal actions) | staff | no | client-name labels replaced with "Erased client" |

## Agencies, staff, vendors, prospects

| Table | Personal data | Seen by | Retention |
|---|---|---|---|
| `AgencyUser` | name, email, password hash | the agency's owner; staff | while the agency is a partner |
| `AgencyEnquiry` | contact name, role, email, phone, message | staff | deleted 24 months after the last change if it never became an agency (daily run) |
| `Client` with status LEAD and no trip | a website request (name, email, message in `Conversation`) | staff | erased 24 months after the last change (daily run) |
| `User` | staff name, email, password hash | staff | while employed; deactivated, not deleted |
| `Vendor`, `Practitioner`, `Branch` | business contacts, practitioner names and qualifications | staff; public only with listing consent | while a partner |
| `VendorVetting` | who visited, licence reference, notes | staff | kept as vetting history |
| `RateLimitBucket` | none: keys are SHA-256 hashes | nobody | windows deleted daily once ended |
| `NotificationLog` | none: message kind, transport, status and a SHA-256 of the recipient address; no address, subject or body | staff (counts) | deleted after 24 months (daily run) |
| `AiRun` | none: ids, token counts, model; never transcripts or outputs with personal data | staff | not yet limited |

## Cookies, browser storage and third parties (ACX.7)

- **Cookies:** only three, all httpOnly, `SameSite=Lax`, set at sign-in and nowhere else: `aal_admin_session`,
  `aal_client_session`, `aal_agency_session`. A visitor to the public site gets none (e2e: `homepage.spec.ts`).
- **Browser storage:** the traveller portal keeps one `sessionStorage` key per page (`pk-intro:<path>`) so its
  opening animation plays once. Nothing else.
- **Analytics:** none. If any are added, they must work without cookies, or come with a banner that defaults to
  essential only (the e2e above fails as soon as a cookie or an unknown host appears on the public site).
- **Third-party hosts a browser talks to:** `images.unsplash.com` (stock photos) and, in the traveller portal, the
  hosts of feed photos. They see the visitor's IP address and our origin (`Referrer-Policy:
  strict-origin-when-cross-origin`), never a path or a cookie of ours. Everything else, agency logos included, is
  served from our own domain.

## Logs

Server logs carry ids and action names. `src/lib/logger.ts` redacts passwords, tokens, contact details and every
free-text field listed above if an object is logged by mistake. Transcripts, intake text and health goals are
never logged.
