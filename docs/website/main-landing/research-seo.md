# SEO research: main landing page (`/`)

Researched 22 Dec 2026. Research only, no code changed.

**What the evidence is.** No keyword tool with volumes was available, so there are no volume figures here. Demand rests on Google autocomplete run that day (UK, Ireland, Germany, Austria, Netherlands, Slovenia). It shows a phrase is searched, not how often. Google Trends returned 429 and DuckDuckGo asked for a bot check. "Who appears" therefore comes from a **US-based search tool**, not UK Google positions. People Also Ask was not seen. Every demand or difficulty rating is an **estimate**. Check the shortlist in Keyword Planner and on a UK phone before launch.

## 1. What people search

| Intent | Phrases Google suggests | Who appears | Demand / difficulty (estimate) |
|---|---|---|---|
| **Health check abroad** | health check abroad; full body health check abroad; full body mot health check abroad; health check holiday; health check holiday turkey; best country for full body checkup | MedicalTourism.com articles, Bookimed, WhatClinic, Healing Holidays, UK clinics | Modest / **medium-low**. The article opened had no sources, prices or reviewer [1] |
| **Health check by country** | full body check up turkey (+ price, reddit, antalya); thailand; poland; spain; **full body health check india**; health screening india | Acibadem, Bookimed; for India: Apollo, Indian labs | Turkey strongest / high. India moderate / medium |
| **Health check in Kerala** | health check up in kerala; full body check up kochi; health check up packages in kochi | Amrita, Aster, Lourdes, Indian labs | Mostly local residents, on price / medium |
| **UK private screening** | full body mot (+ near me, london, manchester); private health check; bupa health check cost; well man / well woman check | Bupa, HCA, Bluecrest, PHIN | High / **very high**, and wants a nearby clinic |
| **Worth it? What is included?** | are full body health checkup worth it; what is included in a full health check; health check at 50; can i take private blood test results to my gp | Bluecrest, PHIN, GOV.UK; forums on the GP question | Good / medium. The GP question looks weakly answered |
| **Medical and luxury retreats** | medical wellness retreat (+ europe, switzerland, thailand); longevity retreat | Healing Holidays (Lanserhof 4 nights from £5,679 [2]) | Modest / medium-high |
| **Medical travel to India** | medical tourism india; medical treatment in india for foreigners; health tourism kerala | Hospitals, facilitators, government | Mixed: treatment seekers, students, trade / high, poor fit |
| **Ayurveda, wellness** | ayurveda retreat kerala (+ price, reddit, best); kerala wellness retreat | BookRetreats, Responsible Travel | Strong / high; wants 7 to 28 day programmes |
| **Kerala travel** | kerala holidays 2027 from uk; one week in kerala; kerala itinerary 7 days; is kerala safe for solo female travellers; kerala best time to visit | Tour operators, Kerala Tourism, blogs | Strong / high; much of it Indian domestic |

**Other countries**
- **Ireland:** UK phrases, plus "full body health check turkey / poland". The English page serves it.
- **Germany, Austria:** "ganzkörper check up ausland / türkei", "gesundheitscheck ausland". "ayurveda kur indien / kerala" is much richer.
- **Netherlands:** "total body scan duitsland", "... nederland verboden". They want a scan, which is not our offer.
- **Slovenia:** almost nothing about going abroad; rely on referrals and agencies.

**Closest competitor: First Health Check** (firsthealthcheck.com). It sells UK residents a three-day health MOT in Ahmedabad with a hotel, chauffeur, coordinator and sightseeing, at £3,000 / £4,000 / £5,000 [3]. The page names no doctors or founders. Our openings: named people, a real week in Kerala, a published test list, honest limits. Lokalee lists a five-day Kerala tour with a check-up in Kochi [4].

**Can a small new site compete?**
- Not for "private health check", "full body mot", "ayurveda retreat kerala" or "kerala holidays".
- Plausibly for "health check abroad / holiday" with India or Kerala added, and for well-answered questions. Expect months (estimate); early enquiries will come from referrals and agencies.

## 2. The choice for this page

**Target group: a health check abroad, combined with a holiday.** The searcher has already accepted travelling, needs no knowledge of Kerala, and finds mostly thin pages today.

- **Primary phrase:** health check abroad
- **Close variants:** full health check abroad; health check holiday; full body health check abroad; health screening abroad; health check in India; health check in Kerala
- **Title (55):** `Health Check Abroad: A Week in Kerala, India | Aal Care`
- **Alternative A (50):** `A Health Check Holiday in Kerala, India | Aal Care`
- **Alternative B (58):** `Full Health Check Abroad, with a Week in Kerala | Aal Care`
- **Meta description (155):** `Three days for a thorough health check in Kochi, every result explained by a doctor in person, and the rest of your week in Kerala. One person arranges it.`

Google sets no length limit; it cuts to fit the screen [5][6]. The site now uses `·` as separator: keep one style.

**H1 (pick one, keep it as real text):**
1. "A thorough health check abroad, inside a week in Kerala."
2. "Have your health check in Kerala, and a week worth taking around it."

**H2 guidance.** Use a phrase once, where a person would say it:
- "What the health check includes"
- "Three days for your health, the rest for Kerala"
- "A doctor explains every result, in person"
- "What you take home for your GP"
- "Why have a health check in India?"
- "Is it safe, and who does what?"
- "Who is behind Aal Care"
- "Questions people ask before they book"

**Wording limits**
- "Full body" is the searcher's phrase and overstates what tests can do. Use it once, as a question: "Is this a full body health check?" Answer with what is and is not tested, and that no check can rule out everything.
- Never write "medical tourism". For that intent, say: "We arrange a preventive health check, not treatment or surgery." This also filters out poor enquiries.
- **Conflict to settle:** the brief promises scan copies and a GP letter, but `gpReadyFormat` in `src/content/claims.ts` is **hidden** until MediVision confirms. Until then use the approved `resultsGpCanUse` line.

**Links from this page (descriptive anchors):**
- `/health-check` "See every test"
- `/is-it-safe` "How we check the lab and the people"
- `/your-week` "How a week can look"
- `/how-it-works` "What happens, step by step"
- `/why-kerala` "Why Kerala"
- `/about` "Who we are"
- `/talk` "Book a free conversation"
- One quiet link each to `/experience` and `/for-travel-agencies`

`/experience` should target no search phrase. Its new title and self-canonical already keep it apart from `/`.

## 3. Supporting pages

Google says a page per query variation, made mainly to rank, breaks its spam policy, and that unique material matters most [7]. So: one page per real question, none per country or city. New pages go under `/guides/`. All link to `/` and `/talk`; "links" lists the extra ones.

| # | Working title | Target group and intent | Why, and what only we can add | Links | Medical review |
|---|---|---|---|---|---|
| **1** | What's included in our health check **(repurpose `/health-check`)** | what is included in a full health check; full body mot include. *Comparing* | Highest buying intent. Our real test list, time and preparation for each, what we leave out | in: all guides; out: 2, 3 | **Yes** |
| **2** | Is a private health check worth it? What the NHS already covers | are full body health checkup worth it; health check at 50. *Deciding* | Honest answer citing NHS and UK NSC, including who should not buy | out: 1, 3 | **Yes** |
| **3** | Will my GP accept results from a private check abroad? | can i take private blood test results to my gp; does nhs accept private test results. *Worry* | Weakly answered today. A redacted sample report and summary, once cleared | in: 1, 2, 5; out: `/is-it-safe` | **Yes** |
| **4** | Health check abroad: how to choose, and what to ask | best country for full body checkup; health screening abroad. *Researching* | A checklist we answer ourselves; flight time, follow-up, language. No league table | out: 1, 3, 5 | Light |
| **5** | Having a health check in India: a guide for UK visitors | full body health check india; health screening india. *Comparing* | A real timed day at MediVision, lab accreditation explained. Absorbs "medical tourism" intent without the label | out: `/is-it-safe`, 9 | **Yes** |
| **6** | One week in Kerala, with or without a health check **(repurpose `/your-week`)** | one week in kerala itinerary; kerala itinerary 7 days. *Planning* | Real drive times and our own photos, with slack left in | out: 7, 8 | No |
| **7** | Is Kerala safe? For people travelling alone | is kerala safe for solo female travellers. *Worry* | Who meets you, who you call at night; links to FCDO | in: `/is-it-safe`, 6 | No |
| **8** | Ayurveda in Kerala when you only have three days | ayurveda retreat kerala; kerala wellness retreat. *Exploring* | Plain about what a short taste is; the consultation described, no health claims | in: 6; out: 1 | **Yes** |
| **9** | Which visa do you need for a health check in India? | india e-visa uk; india medical visa. *Practical* | Results conflict and none settles a check-up on a tourist visa. **Hold until the adviser confirms** | in: 5, `/how-it-works` | Legal |
| **10** | What a health check costs: UK and Kerala | private health check uk cost; full body health check cost. *Buying* | Like-for-like tests with dated sources. **Hold until the price is confirmed** | in: `/`, 1, 2 | Light |
| **11** | What happens if a test finds something | incidental findings; what if abnormal. *Worry* | Low demand, high trust. The written protocol. **Hold until MediVision signs it** | in: 1, 3, `/is-it-safe` | **Yes** |
| **12** | When to visit Kerala, month by month **(expand `/why-kerala`)** | kerala best time to visit; kerala weather in november. *Planning* | Crowded results. Local notes on how rain changes plans | in: 6 | No |
| **13** | Getting ready: fasting, flying and medicines | fasting before blood test. *Preparing* | NHS will win the search; still useful to booked guests | in: 1, `/how-it-works` | **Yes** |

**Priority:** first 1, 2, 3, 4, 5. Then 6, 7, 8. Then 9, 10, 11 as facts arrive. Last 12, 13.

**Keep:** `/how-it-works`, `/is-it-safe` (clinic and lab; page 7 takes travel safety), `/for-travel-agencies`, `/talk`. `/about` needs section 5.

**Page 3 must be careful.** RCGP says private screening providers should organise and fund follow-up, and should not assume GPs will deal with the results [8]. Never write "your GP will act on them". GOV.UK warns that people are often left to arrange follow-up themselves, and that results can be falsely alarming or falsely reassuring [9].

## 4. Structured data

**What Google says now**

| Type | Status | Use here |
|---|---|---|
| FAQPage | **Gone.** Stopped showing 7 May 2026; documentation removed 15 June 2026 [10] | Omit. Keep visible questions for readers |
| Organization | Supported, no required properties; home or about page [11] | **Yes** |
| WebSite | Feeds the site name; needs `name` and `url`; home page only [12] | **Yes** |
| BreadcrumbList | Desktop only [10]; needs two or more items [13] | Inner pages, **not `/`** |
| Service | Not in Google's gallery [14] | Optional; no visible gain |
| Offer, TouristTrip, MedicalWebPage | No feature for services or trips in the gallery [14] | Omit |
| MedicalBusiness | A LocalBusiness subtype, which Google requires an address for [15]. Also untrue: we are not the clinic | **Never for Aal Care** |
| Review, AggregateRating | Reviews of yourself on your own site cannot get stars [16] | Omit |
| Person | No feature alone; used as Article author | Omit until real names are visible |

Markup must describe content visible on the page, and never guarantees a rich result [17]. Google says no special schema is needed for its AI features [7].

**Exact set for `/`**: one JSON-LD block, four nodes.

```json
{ "@context": "https://schema.org", "@graph": [
  { "@type": "Organization", "@id": "{APP_URL}/#org", "name": "Aal Care",
    "url": "{APP_URL}/", "logo": "{APP_URL}/{logo, at least 112x112}",
    "description": "{the visible 'concierge, not a clinic' sentence}" },
  { "@type": "WebSite", "@id": "{APP_URL}/#site", "name": "Aal Care",
    "url": "{APP_URL}/", "publisher": { "@id": "{APP_URL}/#org" } },
  { "@type": "WebPage", "@id": "{APP_URL}/#page", "url": "{APP_URL}/",
    "name": "{page title}", "description": "{meta description}", "inLanguage": "en-GB",
    "isPartOf": { "@id": "{APP_URL}/#site" }, "about": { "@id": "{APP_URL}/#service" } },
  { "@type": "Service", "@id": "{APP_URL}/#service",
    "name": "Aal Care Preventive Health Check",
    "serviceType": "Arranging a preventive health check and a week in Kerala",
    "description": "{visible summary: we arrange, MediVision tests}",
    "provider": { "@id": "{APP_URL}/#org" },
    "areaServed": { "@type": "AdministrativeArea", "name": "Kerala, India" } } ] }
```

Only the first two nodes feed a documented Google feature; the others are optional labels.

**Add only when real and visible:** `email`, `telephone` (when set in env); `legalName`, `address`, `foundingDate` (when `COMPANY` is filled); `sameAs` (real profiles); `founder` (confirmed names); `offers` with `price` and `priceCurrency` (confirmed price). Never mark up sample names or `(demo)` content.

**Guides:** `Article` with headline, image, dates and a real `author`. Add `reviewedBy` and `lastReviewed` on a `WebPage` node only after a named doctor has reviewed it. Those two are schema.org properties, not a Google feature.

## 5. Trust signals for health content

Google: **trust matters most**; E-E-A-T is not itself a ranking factor, but systems look for signals of it, and health is a "Your Money or Your Life" topic. It asks for clear authorship and sourcing, and warns against changing dates to look fresh [18].

| Visible element | Now | Until the fact exists |
|---|---|---|
| Who is behind it: names, roles, real photos | Section on `/`, fuller on `/about` | `[Founder name, role, photo: to confirm]`. Dev only, never published |
| Who does what: "We arrange. MediVision's doctors decide." | Show, approved | |
| Lab accreditation, explained, linked to NABL | Show approved wording | `[NABL certificate number and scope]` |
| Medical reviewer | Not yet | `[Dr name, qualification, registration no.]`. Hide the line; never "reviewed by our medical team" |
| Last reviewed date | On `/health-check` and guides, set by an actual review | Hide until reviewed |
| Sources beside each health or price claim | Show, with date checked | No source, no claim |
| Limits: "No health check can rule out every condition" | Show; `healthyResultsLimit` wording awaits MediVision | Existing FAQ answer covers it |
| Company name, number, address, phone | Footer and `/about` | `[Company details]`; footer already hides them |

**For the medical reviewer:** `/health-check` says the essential and age-based tests "follow UK screening practice", and the copy mentions PSA, CT and carotid Doppler. RCGP says providers should state clearly which tests the UK NSC does not recommend [8]. Have MediVision check that sentence test by test. Soften "a fuller check than home offers" on `/why-kerala`: more tests is not the same as better.

## 6. Technical notes

- **Domain first.** Canonicals, sitemap, OG URLs and schema ids all use `APP_URL`, which falls back to `localhost`. Choose the domain, set `APP_URL`, then set `SITE_INDEXABLE=true`. Permanently redirect the Vercel address to it.
- **Canonical:** self-referencing and absolute on every public page [19]. `/experience` has one; `/` needs `alternates: { canonical: "/" }`. Do not set it in the root layout, or every page inherits `/`.
- **hreflang:** none now. One English page can serve the UK, Ireland and the rest. Add it only when a page's main content is truly translated; each version must then list itself and all others, plus `x-default` [20]. German is the sensible first, once someone can answer enquiries in it.
- **Language:** change `<html lang="en">` to `en-GB`.
- **Sitemap:** exists, built from the menu. Add `/experience` and future guides. Add `lastmod` only if it reflects real content changes. `/privacy`, `/terms` and thank-you pages are noindex and correctly absent.
- **Open Graph:** `/` needs `og:title`, `og:description`, `og:url`, `og:locale` `en_GB`, `og:site_name` and a 1200x630 image with alt text, plus `twitter:card` `summary_large_image`. Google can use `og:title` for its title link [5].
- **Rendering:** H1, test list, questions and links must be in the server HTML.
- **After launch:** verify in Search Console, submit the sitemap, and rewrite titles from real queries after 6 to 8 weeks.

## Sources

Autocomplete: `https://suggestqueries.google.com/complete/search?client=firefox&hl=en-GB&gl=uk&q=health+check+abroad` (and `gl=ie|de|at|nl|si`)

1. https://www.magazine.medicaltourism.com/article/best-places-to-combine-a-holiday-and-a-medical-checkup
2. https://www.healingholidays.com/retreats/lanserhof-tegernsee/lanserhof-tegernsee-essential-health-check-up/details
3. https://firsthealthcheck.com/
4. https://www.lokalee.app/tours/5-days-kerala-tour-with-medical-check-up-munnar-and-backwaters
5. https://developers.google.com/search/docs/appearance/title-link
6. https://developers.google.com/search/docs/appearance/snippet
7. https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
8. https://www.rcgp.org.uk/policy/rcgp-policy-areas/screening (Oct 2019)
9. https://www.gov.uk/government/publications/uk-nsc-commercial-screening-test-considerations/nhs-and-commercial-health-screening-tests-important-considerations
10. https://developers.google.com/search/updates (8 May and 15 June 2026; breadcrumbs 22 Jan 2025)
11. https://developers.google.com/search/docs/appearance/structured-data/organization
12. https://developers.google.com/search/docs/appearance/site-names
13. https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
14. https://developers.google.com/search/docs/appearance/structured-data/search-gallery
15. https://developers.google.com/search/docs/appearance/structured-data/local-business ; https://schema.org/MedicalBusiness
16. https://developers.google.com/search/docs/appearance/structured-data/review-snippet
17. https://developers.google.com/search/docs/appearance/structured-data/sd-policies
18. https://developers.google.com/search/docs/fundamentals/creating-helpful-content
19. https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
20. https://developers.google.com/search/docs/specialty/international/localized-versions

NHS Health Check facts for page 2: https://www.nhs.uk/tests-and-treatments/nhs-health-check/
