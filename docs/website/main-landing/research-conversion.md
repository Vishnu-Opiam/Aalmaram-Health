# Landing page research: conversion

Researched 22 December 2026. Numbers in brackets point to Sources.
**[F]** = needs input from the founders. **Judgement** = my call, not evidence.

## 1. The short version

- The page has one job: get a well, curious person to ask for a free 20-minute call.
- With no reviews, proof must be **checkable**: a certificate number, named people, a sample report, written limits.
- Most published conversion lifts are vendor case studies. Use none of them as a forecast.

## 2. Section order

| # | Section | The one question it answers | Why here |
|---|---|---|---|
| 1 | Hero | What is this, and is it for me? | Vague openings make people click or leave without understanding the service [1] |
| 2 | Proof strip (three checkable facts) | Can I check any of this myself? | Third-party evidence and a real organisation build credibility [2] |
| 3 | The week, day by day | What actually happens to me? | Service sites should show the process and the people [3] |
| 4 | The health check: what is tested, what is not | What do I get, and what are the limits? | UK guidance tells buyers to ask this [4] |
| 5 | Who looks after you | Who is accountable? | We arrange; MediVision's doctors decide. Real staff photos get looked at, filler photos do not [5] |
| 6 | What you take home (sample report) | What will I have in my hand? | The best substitute for a review (judgement) |
| 7 | Price: included, not included | What will it cost me in total? | Hidden prices read as evasive [6] |
| 8 | Days 4 to 6: pick your story | What is the rest of the week like? | Desire, once the serious questions are settled |
| 9 | If something needs a closer look | What if you find something? | The biggest health worry; deserves more than an FAQ line |
| 10 | Right for you / not right for you | Should I rule myself out? | Volunteered limits tend to raise credibility [7] |
| 11 | Questions (8 at most) | What is still stopping me? | Clears leftovers beside the form |
| 12 | Book the call (form on the page) | What happens if I press this? | One form; every button leads here |

If the page must be shorter, merge 9 into 4 and 10 into 11. Do not cut 5, 6 or 7.

## 3. Hero recipe

- **Headline:** say the thing plainly. Example: "A week in Kerala, built around a thorough health check."
- **Subhead (two sentences at most):** three days for health in Kochi, a doctor explains every result in person, the rest of the week is yours. One case manager and one driver throughout.
- **Primary button:** "Book a free 20-minute call". Under it: "Free. No obligation. Nothing is booked until you confirm."
- **Quiet text link:** "See the week as a story". Never a second button. Keep the animation off this page: in NN/g tests most participants were at least mildly disoriented by hijacked scrolling, and people with a task tolerated it least [8].
- **Price line:** only once confirmed. Until then: "We give you a full written price before you decide anything."
- **Image:** one real Kerala photograph; no needles, scrubs or stock "doctor".
- **Leave a visible edge of the next section.** Full-screen banners made people think the page had ended [1].

## 4. CTA strategy

**Wording.** "Book a free 20-minute call" everywhere, identical. NN/g found generic labels such as "Get started" mislead people, though its one stated sample was 8 users [1]. The site currently says "Book a free conversation"; change it everywhere or nowhere. The submit button should read **"Ask for my free call"**, because the time is not fixed yet.

**Secondary.** Hero: the story link. Section 6: "See a sample report" (ungated). WhatsApp: when a number exists, a text link beside the form and on the thank-you page, not a floating bubble. Ofcom reports about 90% of UK online adults use WhatsApp [9]; I found no figure for over-55s.

**Placement.** Hero, after section 3, after section 7, and the form. No more than one primary button per screen.

**Sticky mobile bar.** Evidence is weak: published lifts (roughly 4% to 25%, with one 253% outlier) are vendor tests on shops [10]. Use it because the page is long, and measure it.
- One full-width button. Appears once the hero button scrolls away; hides when the form is on screen or the keyboard is open.
- Solid background, no bounce, target at least 1 cm high [11]. It must never cover the focused field [12].

**Form fields**

| Keep | Drop or never ask |
|---|---|
| Your name (one field) | Title, first/last split |
| Email | Country (ask on the call) |
| Phone (optional: "if you would like us to ring you") | Interest tick-boxes |
| Best time to talk, shown in UK time | Budget, party size, "how did you hear?" |
| Anything you would like to ask? (optional) | Date of birth, address |
| Existing consent wording, until a privacy adviser changes it | Any health question |

- Beside the free-text box: "Please don't include medical details."
- GOV.UK: ask only what you need, mark optional fields, say why you want a phone number, accept any format [13][14].
- Shorter is not always better: one published test lost 14% after removing the fields people wanted to fill in [15]. Baymard finds field count matters more than step count, but for checkouts [16].
- The bar is low: Steppes Travel's enquiry form requires about 14 answers, including budget [17].
- Dropping country also means changing the server schema.

**After submit.** A thank-you page with [18]: what happens next and **when**; who will call (first name, photo); how to reach us or change the time; the sample report and "what to ask us" list. Do not say "check your inbox" until confirmation emails really send.
- **[F]** Set a reply time you can always meet, then print it.
- **[F]** UK evenings are late night in Kochi (6pm UK is 11:30pm in winter). Offer evening calls only if someone will take them.

## 5. Proof without reviews

In NN/g's interviews every participant said they would read outside reviews before hiring a company, and testimonials on a firm's own site were discounted [3]. So the gap is real. Ranked substitutes:

1. **A certificate people can look up.** MediVision's website states its Cochin lab is NABL-accredited, certificate **MC-2543** [19]. NABL has a public "Verify NABL Certificate" tool [20]. Print the number and link to it. **Check first:**
   - The site cites the **2012** edition of ISO 15189. The international changeover to the 2022 edition ended in December 2025 [21]. **[F]** Get the current certificate, edition, expiry and scope.
   - I found no match on NABL's suspended or withdrawn lists dated 17 December 2026 [20]. That is not proof of current status.
   - Accreditation covers the lab tests in its scope. Never let it imply scans, the consultation, hotels or Aal Care.
2. **Named, accountable people.** Case manager (name, photo) and the reviewing doctor (name, qualification, council registration number). **[F]** The current plan keeps founders off the site; for a new business I would revisit that.
3. **A sample report and GP letter,** marked "Sample, not a real person". **[F]** MediVision must confirm the letter, units and scan copies; those claims are still hidden in `claims.ts`.
4. **Process detail:** times, places, fasting, who is in the room. Showing the work raised perceived value in travel and dating site experiments [22].
5. **Risk reversal that is true:** free call, written quote, nothing booked until confirmed, plain cancellation terms **[F]**.
6. **Say you are new.** "We are a new company, so we have no reviews to show you yet. Here is what you can check instead." (Judgement.)
7. **Company details:** registered name, number, address, phone **[F]**.

## 6. Objections, ranked (judgement, informed by [3] and [4])

| # | Objection | Honest answer |
|---|---|---|
| 1 | Who are you? I've never heard of you. | We are new. Here are our names, company details and what you can check. **[F]** |
| 2 | Are the tests as good as at home? | Lab accreditation, with number and link. State its scope. **[F]** current certificate |
| 3 | What if you find something serious? | The doctor explains it in person, there is time for a repeat test or specialist visit, and you get a written referral. **[F]** written protocol, and who pays |
| 4 | What does the whole week cost? | Check price, then hotel, driver, trip, flights, visa and insurance listed separately. **[F]** |
| 5 | Why not do this in the UK? | You can, sometimes for less (see section 7). The difference is time with a doctor and a week in Kerala. |
| 6 | Will my GP accept it? | We can't promise that. You get English reports and a one-page letter to share. **[F]** |
| 7 | Do I need this if I feel well? | Perhaps not. Trials found general health checks have little or no effect on deaths [23]. It gives you a picture of your health today, not a guarantee. **[F]** doctor to approve wording |
| 8 | Is Kerala safe, and will I cope with heat and food? | Link to Foreign Office advice; one driver and one contact all week. **[F]** out-of-hours cover |
| 9 | Is my money protected? | **[F]** UK guidance says package rules, including insolvency protection, apply to overseas sellers targeting the UK [24]. Get legal advice before taking bookings. |
| 10 | Which visa? | You need one, and the wrong type can mean refusal or deportation [25]. **[F]** adviser to confirm which |
| 11 | Who sees my health data? | MediVision gives you results directly; Aal Care does not hold them. **[F]** privacy notice |
| 12 | Will you push extra tests or treatment? | We sell neither. **[F]** disclose any commission |
| 13 | Can my partner come without the check? | **[F]** |
| 14 | Can I cancel, or travel with a condition I already have? | **[F]** terms; ask your own doctor about flying |

UK screening guidance also says a private provider in England must be CQC-registered [4]. MediVision is in India, so say plainly that UK regulators do not oversee it.

## 7. What real sites do

Opened as page text, so I did not judge visual layout. Neko, Bupa, Black Tomato, Audley and Apollo refused automated access, Scott Dunn's address was gone; none is described from memory.

| Site | Above the fold and CTA | Price | Trust cues |
|---|---|---|---|
| Bluecrest [26] | "View all health checks" | From £179, in the hero | CQC, Trustpilot, volumes |
| Nuffield [27] | Phone number to book | None on page | CQC, clinicians |
| Randox [28] | "Learn more" | None | Test volumes |
| Echelon [29] | Body map; "Request a call back", WhatsApp | None | Named clients, Harley Street, audit report |
| Prenuvo [30] | "Book now" | $1,199 to $4,499, low on page | Medical group, research partners |
| Bumrungrad [31] | "Send inquiry" | None captured | Hospital accreditation |
| SHA [32] | "Discover", "Book now" | None | Named doctors |
| Lanserhof [33] | "Find your programme" | None | Awards |
| Steppes [34] | "View holiday idea" | "From" price per person | Trustpilot, ATOL, B Corp |
| TransIndus Kerala [35] | "Make an enquiry" | None shown | 35 years, financial protection |
| Somatheeram [36] | Treatments; "Enquire" | Price-list link | Awards, reviews |
| Kairali [37] | "Free online consultation" | None | Heritage since 1908 |

**What to borrow:** Echelon's call-back CTA, Steppes' "from" pricing on bespoke trips, SHA's named medical team, Somatheeram's four booking steps. None showed an FAQ on the page I opened; ours should, because we have less reputation to lean on (judgement).

**Price warning.** Bluecrest sells from £179 [26]. Search results put Neko at £299 and Bupa's Be.Ahead at £1,199 [38] (not opened). A £2,560 "same tests bought singly" comparison invites the reply "but a package costs far less". Show it only beside a like-for-like test list.

## 8. Do and don't

**Do**
- Use large text (NN/g advises at least 12pt for older users), big targets and few drop-downs. Older users completed 55% of tasks against 75% for younger ones [39].
- Give a price or a range as soon as it is confirmed, with exclusions beside it.
- Measure: button clicks, form starts, form sends, calls held.

**Don't**
- Say "medical tourism", "peace of mind", "all clear", "catch it early" or "could save your life".
- Invent reviews, numbers, scarcity or countdowns. UK guidance warns buyers about "book now for a reduced price" pressure [4].
- Carry adverts; a review found they lower trust in health sites [40].
- Hide the sample report behind an email form.
- Use generated or stock people as staff.

## 9. How strong is the evidence?

- **Good:** Cochrane [23]; government guidance [4][13][14][18][24][25].
- **Fair, but old or qualitative:** NN/g, Stanford (2002), the health-trust review (abstract only) [2][3][39][40].
- **Indirect:** Baymard (checkouts), transparency experiments, two-sided messages (abstracts only) [7][16][22].
- **Weak or folklore:** sticky-bar lifts, form-length percentages, button-wording lifts [10][15].
- **Found nothing solid:** sample reports or "we are new" statements raising conversion; section order itself.

## Sources

1. https://www.nngroup.com/articles/get-started/
2. https://credibility.stanford.edu/guidelines/index.html
3. https://www.nngroup.com/articles/trustworthy-design/
4. https://www.gov.uk/government/publications/uk-nsc-commercial-screening-test-considerations/nhs-and-commercial-health-screening-tests-important-considerations
5. https://www.nngroup.com/articles/photos-as-web-content/
6. https://www.nngroup.com/articles/show-price/ (business buyers)
7. https://data.zhenzhi.com/details/1/862192765 (Eisend 2006, abstract)
8. https://www.nngroup.com/articles/scrolljacking-101/
9. https://www.ofcom.org.uk/media-use-and-attitudes/online-habits/from-apps-to-ai-search-how-the-uk-goes-online-in-2025 (search summary)
10. https://conversion-rate-experts.com/sticky-cta-win-report/ (opened); https://thegood.com/insights/sticky-add-to-cart/ and https://convertica.org/ecommerce-case-study-sticky-cta/ (search summaries)
11. https://www.nngroup.com/articles/sticky-headers/
12. https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html
13. https://design-system.service.gov.uk/patterns/question-pages/
14. https://design-system.service.gov.uk/patterns/phone-numbers/
15. https://ventureharbour.com/how-form-length-impacts-conversion-rates/ (second-hand)
16. https://baymard.com/blog/checkout-flow-average-form-fields
17. https://www.steppestravel.com/contact-us/
18. https://design-system.service.gov.uk/patterns/confirmation-pages/
19. https://medivision.in/ (footer)
20. https://nabl-india.org/lab-accreditation/ (links the lookup tool and both lists)
21. https://ukas.com/accreditation/iso-15189-transition (search summary; NABL's own notice not found)
22. https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.1110.1376 (abstract)
23. https://www.cochrane.org/evidence/CD009009_general-health-checks-reducing-illness-and-mortality (trials of invited populations; geriatric trials excluded)
24. https://assets.publishing.service.gov.uk/media/6ae0b2c9779378370fd80a19/guidance-on-the-package-travel-and-linked-travel-arrangements-regulations-2018-amended-2026.pdf (paragraph 53 and Q&A; whether a health check counts as a "tourist service" is not stated)
25. https://www.gov.uk/foreign-travel-advice/india/entry-requirements
26. https://www.bluecrestwellness.com/
27. https://www.nuffieldhealth.com/health-assessments
28. https://randoxhealth.com/en-GB
29. https://www.echelon.health/
30. https://www.prenuvo.com/
31. https://www.bumrungrad.com/en/packages (page content only partly captured)
32. https://shawellness.com/en/
33. https://www.lanserhof.com/en
34. https://www.steppestravel.com/
35. https://www.transindus.co.uk/india/kerala
36. https://somatheeram.org/ (German version)
37. https://www.kairali.com/
38. https://www.nekohealth.com/gb/en/faq and https://www.bupa.co.uk/health/health-assessments/be-ahead (search summaries)
39. https://www.nngroup.com/articles/usability-seniors-improvements/ (2013)
40. https://eprints.whiterose.ac.uk/115750 (Sbaffi and Rowley 2017, abstract)
