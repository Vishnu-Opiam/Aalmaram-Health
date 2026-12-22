# Search and AI crawlers: what to allow, what to decide

Checked 22 December 2026. "Official" means the company's own page was opened. Anything else is marked.

## 1. Read this first

1. **The deployed site currently blocks everything.** On 22 Dec 2026 `aalmaram-health-alpha.vercel.app/robots.txt` returned `User-Agent: * / Disallow: /`, and the homepage carries `<meta name="robots" content="noindex, nofollow">`. Both are deliberate and switch off when `SITE_INDEXABLE=true` (`src/app/robots.ts`, `src/app/layout.tsx`). Nothing below has any effect until then.
2. **The current code misses two private paths.** `src/app/robots.ts` disallows `/admin`, `/trip`, `/login` and `/api`, but not `/agency` or `/proposal`.
3. **A shared training opt-out now exists.** Google, Microsoft, OpenAI and Anthropic backed one robots.txt token, `__usage_ai-training`, on 30 October 2026. It is an IETF draft, not a standard. See section 4.

## 2. Crawlers, from current official documentation

### Search indexes and AI search indexes (allow)

| Company | Token | Purpose | Honours robots.txt | Source |
|---|---|---|---|---|
| Google | `Googlebot` | Google Search, Images, News, Discover. Also feeds AI Overviews and AI Mode | Yes | [Common crawlers](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers) |
| Microsoft | `bingbot` | Bing index, which also supplies Copilot and grounding | Yes (secondary) | Official help page is script-rendered and could not be read. [Bing AI preferences post](https://blogs.bing.com/search/2026/10/your-content-your-choice-clearer-preferences-for-training-and-grounding/) was read; the Copilot link comes from [trade reporting](https://searchenginejournal.com/bing-adds-geo-to-official-guidelines-expands-ai-abuse-definitions/568442/) of Bing's guidelines |
| OpenAI | `OAI-SearchBot` | ChatGPT search. Sites that opt out are not shown in search answers | Yes, about 24 h to take effect | [OpenAI bots](https://developers.openai.com/api/docs/bots) |
| Anthropic | `Claude-SearchBot` | Claude's search index | Yes | [Anthropic help](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) |
| Perplexity | `PerplexityBot` | Perplexity search. Not used for foundation models | Yes, up to 24 h | [Perplexity crawlers](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) |
| Apple | `Applebot` | Spotlight, Siri, Safari. The same crawl may train Apple models unless `Applebot-Extended` is disallowed | Yes. If only Googlebot is named, it follows Googlebot's rules | [Apple 119829](https://support.apple.com/en-us/119829), 4 Sep 2026 |
| DuckDuckGo | `DuckDuckBot` | DuckDuckGo's own index. Its links are "largely sourced from Bing" | Yes | [DuckDuckBot](https://duckduckgo.com/duckduckgo-help-pages/results/duckduckbot), [sources](https://duckduckgo.com/duckduckgo-help-pages/results/sources) |
| DuckDuckGo | `DuckAssistBot` | Live fetch for AI-assisted answers. Never training | Yes, about 72 h | [DuckAssistBot](https://duckduckgo.com/duckduckgo-help-pages/results/duckassistbot) |
| Meta | `meta-webindexer` | Meta AI search, with citations and links | Yes, by its own token | [Meta crawlers](https://developers.facebook.com/docs/sharing/webmasters/web-crawlers) |
| Amazon | `Amzn-SearchBot` | Search in Alexa and other products. Not training | Yes. If not named, follows rules given to other search bots | [Amazonbot](https://developer.amazon.com/amazonbot) |
| Mistral | `MistralAI-Index` | Search index for Mistral's assistant. Not training | Mistral's page does not say | [Mistral robots](https://docs.mistral.ai/robots) |
| Brave | none | Brave does not declare its own user agent. It will not crawl a page Googlebot cannot | Follows Googlebot's access. Use `noindex` to be removed | [Brave help](https://search.brave.com/help/brave-search-crawler) |

### User-triggered fetches (allow, but robots.txt may be ignored)

| Company | Token | Honours robots.txt |
|---|---|---|
| OpenAI | `ChatGPT-User` | "May not apply", because a person started it |
| Anthropic | `Claude-User` | Yes |
| Perplexity | `Perplexity-User` | Generally no |
| Google | `Google-Agent`, `Google-GeminiNotebook` and others | Generally no ([list](https://developers.google.com/crawling/docs/crawlers-fetchers/google-user-triggered-fetchers)). The old `Google-NotebookLM` token was supported only until August 2026 |
| Mistral | `MistralAI-User` | Yes |
| Amazon | `Amzn-User` | "May not follow all" directives |
| Meta | `meta-externalfetcher` | May bypass |
| Meta | `facebookexternalhit` (link previews on WhatsApp and Facebook) | May bypass for security checks |

Because several of these can ignore robots.txt, private pages must rely on sign-in, not on this file. They already do.

ByteDance: no official crawler documentation could be opened. `Bytespider` is known only from third parties, who disagree on whether it obeys robots.txt.

## 3. Proposed robots.txt

```
# Search engines, AI search and AI assistants
User-agent: Googlebot
User-agent: bingbot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Applebot
User-agent: DuckDuckBot
User-agent: DuckAssistBot
User-agent: meta-webindexer
User-agent: Amzn-SearchBot
User-agent: Amzn-User
User-agent: MistralAI-Index
User-agent: MistralAI-User
Allow: /
Disallow: /admin
Disallow: /trip
Disallow: /agency
Disallow: /login
Disallow: /api
Disallow: /proposal

# Everyone else
User-agent: *
Allow: /
Disallow: /admin
Disallow: /trip
Disallow: /agency
Disallow: /login
Disallow: /api
Disallow: /proposal

Sitemap: https://[DOMAIN]/sitemap.xml
```

**Does the first group do anything?** Not today. The `*` group alone gives the same result. Naming the bots protects them if someone later tightens `*`. The shortest correct change is to add `/agency` and `/proposal` to the existing `*` rule.

### The group rule, confirmed

- [Google](https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt): "Only one group is valid for a particular crawler", and specific groups and `*` groups "are not combined".
- [RFC 9309, 2.2.1](https://www.rfc-editor.org/rfc/rfc9309.txt): the `*` group applies only when no group names the crawler.
- **So any new named group must repeat all six private disallows.** Otherwise that bot is free to crawl them.
- Several `User-agent` lines may share one set of rules, as above, so the list is written only twice.
- The longest matching path wins, so `Allow: /` does not override `Disallow: /admin`.

### Limits

- Paths are prefixes and case-sensitive. `/trip` would also block a future `/trips-to-kerala`, and `/agency` also blocks `/agency-logo`. `/for-travel-agencies` is not affected.
- RFC 9309 says these rules "are not a form of access authorization", and listing a path makes it public knowledge.
- Disallow stops crawling, not indexing. A leaked `/proposal/<token>` link could still be listed as a bare URL, and a blocked crawler never sees that page's `noindex`. The token pages need their expiry and sign-in rules regardless.

## 4. Training: undecided, a person must choose

**If we say nothing, the answer is yes.** These bots fall under `*` and may crawl the public pages. Google-Extended and Microsoft's new preference also default to allowed.

| Token | What it controls | If disallowed: gain | If disallowed: cost |
|---|---|---|---|
| `GPTBot` | OpenAI model training | Signals content is not for training | No effect on ChatGPT search, which is a separate setting. Future models may know less about us |
| `ClaudeBot` | Anthropic model training | Future content excluded from training sets | Search and user fetches are separate |
| `Applebot-Extended` | Whether Applebot's crawl trains Apple models | Opts out of training | Apple says search inclusion and ranking are unaffected |
| `MistralAI-Training` | Mistral training sets | Opts out | None documented |
| `CCBot` | Common Crawl, a public archive many model builders reuse | Keeps future copies out of the archive | Loses a widely reused public record of the site ([source](https://commoncrawl.org/ccbot)) |
| `Bytespider` | ByteDance, reportedly training (unverified) | Less load from a disputed crawler | None known for UK search |

These are **not purely training**, so blocking them costs visibility:

| Token | Why it is mixed |
|---|---|
| `Google-Extended` | Training **and** grounding in some Gemini products. No effect on Google Search inclusion or ranking ([Google](https://developers.google.com/search/docs/fundamentals/gen-ai-controls)) |
| `meta-externalagent` | Training **or** "improving products by indexing content directly" |
| `Amazonbot` | Improves answers in Amazon products and may be used for training |

**The one-line option:**

```
User-agent: __usage_ai-training
Disallow: /
```

- `*` never matches this token. Leaving it out means "no preference stated" ([IETF draft](https://datatracker.ietf.org/doc/draft-kelley-aipref-training-preference-signal/), version 01, expires 20 May 2027).
- Microsoft applies it from 1 February 2027. Google says "early 2027". OpenAI says "the coming months" and Anthropic says it has started ([reported](https://ppc.land/google-microsoft-openai-and-anthropic-back-one-ai-training-opt-out/)).
- Google will treat it as a `Google-Extended` disallow, which also removes Gemini grounding, unless `Google-Extended` is separately allowed.

**Trade-off in one sentence:** the site is marketing copy we want repeated, so allowing training costs little; the risk is that a model learns a price or claim that later changes. The person deciding should weigh that risk, not copyright.

## 5. Vercel: what could block a permitted bot

From Vercel's [bot management](https://vercel.com/docs/bot-management) (16 Dec 2026), [managed rulesets](https://vercel.com/docs/vercel-firewall/vercel-waf/managed-rulesets) (1 Dec 2026) and [Attack Mode](https://vercel.com/docs/vercel-firewall/attack-mode) (8 Nov 2026) pages.

| Feature | On Hobby? | Default | Effect on allowed bots |
|---|---|---|---|
| Bot Protection ruleset | Yes | **Off** | In Challenge mode, serves a JavaScript challenge. Verified bots are excluded. Unverified ones would fail |
| AI Bots ruleset | Yes | **Allow** (inactive) | Has two switches. "AI Crawlers" is training. "AI Assistants" includes OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot and DuckAssistBot |
| Attack Mode | Yes | Off, lasts 1, 6 or 24 h | Known bots pass |
| Custom rules | Yes | None | Run before managed rulesets, so a country or user-agent rule could block a bot |
| OWASP, Traffic Sources | No | n/a | n/a |

**Trap:** Vercel files `applebot`, `amazonbot` and `meta-webindexer` under **AI Crawlers**. Setting that switch to Deny to stop training would also remove Siri/Spotlight and Meta AI search. Use robots.txt for training choices, not this switch.

**Test run on 22 Dec 2026:** requests to the live homepage using the OAI-SearchBot and PerplexityBot user-agent strings returned 200 with full HTML and no challenge header. This shows no user-agent rule is blocking them. It does not prove real bot IP addresses pass.

### What the owner should check in the dashboard

1. **Firewall > Rules > Bot Management:** Bot Protection is Off (or Log), and AI Bots shows Allow for both categories.
2. **Firewall > Rules:** no custom rule matches user agents, countries or `/robots.txt`.
3. **Firewall > overview:** Attack Mode is off.
4. **Settings > Deployment Protection:** the production domain is public.
5. **Settings > Environment Variables:** `SITE_INDEXABLE=true` and `APP_URL` is the final domain, for Production only, then redeploy. Do this only at launch.
6. **A week later, Firewall > Traffic:** verified bots appear with status 200.

Then use Google Search Console URL Inspection and Bing Webmaster Tools. In Search Console, also confirm the site is included in "Search generative AI features". That is the default.

Is Hobby allowed for a commercial site? **Unverified.** I recall a non-commercial restriction, but neither the [Hobby plan](https://vercel.com/docs/plans/hobby) nor the [fair use](https://vercel.com/docs/limits/fair-use-guidelines) page states one today, and the Terms of Service were not opened. Check them before launch. Vercel can also pause a Hobby team that exceeds its included usage, which would take the site away from every crawler.

## 6. llms.txt

**Verdict: optional, low value, harmless. Do not expect citations from it.**

- Google: you do not need "AI text files", and "Google Search itself doesn't use them" ([AI features](https://developers.google.com/search/docs/appearance/ai-features), [optimisation guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)).
- [Ahrefs, 15 June 2026](https://ahrefs.com/blog/llmstxt-study/): of about 38,000 sites with the file, 97% had no requests for it in May 2026. AI retrieval bots made 1.1% of requests. GPTBot was the largest named AI reader. Its customers are more technical than average.
- None of the crawler pages in section 2 that we read says the bot uses llms.txt.

Draft, in the [llmstxt.org](https://llmstxt.org/) format. Every line must match the live page.

```
# Aal Care

> Aal Care arranges a week in Kerala, India, built around a preventive health check at MediVision, a diagnostic group in Kochi. Aal Care arranges the trip. MediVision's doctors decide on tests and explain results. Aal Care gives no medical advice, diagnosis or treatment.

- Who it is for: adults travelling from overseas, mainly from the UK
- Where: Kochi and the rest of Kerala, India
- Limits: a health check cannot rule out every condition and does not replace NHS screening or a GP

## Main pages

- [The health check](https://[DOMAIN]/health-check): tests included and how the health days run
- [How it works](https://[DOMAIN]/how-it-works): from first call to travel
- [Is it safe?](https://[DOMAIN]/is-it-safe): accreditation, responsibilities and limits
- [Why Kerala](https://[DOMAIN]/why-kerala): seasons, travel and visas
- [Talk to us](https://[DOMAIN]/talk): book a free call

## Optional

- [About](https://[DOMAIN]/about)
- [For travel agencies](https://[DOMAIN]/for-travel-agencies)
```

## 7. What makes a page easy to cite

| Practice | Evidence | Confidence |
|---|---|---|
| Be crawlable and indexed, with snippets allowed | Google requires a page to be indexed and snippet-eligible. OpenAI requires OAI-SearchBot access | High |
| Put the facts in server-rendered HTML, not in scripts, images or PDFs | [Vercel/MERJ](https://vercel.com/blog/the-rise-of-the-ai-crawler), Dec 2024: OpenAI, Anthropic, Perplexity and Meta crawlers did not run JavaScript. Google and Apple did. Two years old. Our page is already static | High |
| State specific facts with a visible source and date | [GEO paper, KDD 2024](https://arxiv.org/html/2311.09735v3): quotations, statistics and citations lifted visibility by roughly 28 to 41% in a **simulated** engine using GPT-3.5. Bing also advises evidence | Medium |
| Keep the qualifier beside the claim, such as "England", the month or "health check price only" | [Microsoft Advertising, Dec 2026](https://about.ads.microsoft.com/en/blog/post/december-2026/geo-in-2026-whats-changed-what-still-works), advice without data | Medium |
| Descriptive headings that match real questions, with the answer directly below | [Bing](https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview) recommends headings, tables and FAQs. An AirOps study found 41% vs 29% citation for strong vs weak heading matches. Correlation, from a vendor, read only as a search summary | Medium to low |
| Put key facts early | One study put 44% of ChatGPT citations in the first 30% of a page. Read only as a search summary | Low |
| Original first-hand detail (our real timetable, prices, test list) | Google: "unique, expert-led content" | Medium |
| Structured data | Google: not required for AI search and no special markup. Still useful for ordinary rich results. Mark up only what is visible | Low for AI |
| Splitting text into small chunks for AI | Google says it is not needed | Do not bother |
| Keyword stuffing | Scored below baseline in the GEO paper | Harmful |

No one can guarantee a citation. Bing Webmaster Tools (AI Performance) and Search Console now report AI appearances, so measure there.

## 8. Not verified

- Microsoft's own list of Bing crawlers.
- Any ByteDance documentation.
- Whether MistralAI-Index obeys robots.txt.
- Every Vercel dashboard setting for this project.
