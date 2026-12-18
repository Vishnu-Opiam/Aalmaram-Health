# Aal Care landing page · 02 · Storyboard

Status: draft v2 for review, 18 December 2026. Not committed. (v1, the single-platform story, is kept in `docs/website/landing-v1-aalthara/` for reference.)

**From the hills to the sea, in one day.** Most of Kerala's rivers run west from the Western Ghats to the Arabian Sea. Scrolling down the page is that journey:
- mist on the tea hills at dawn
- forest and falling water in the morning
- the backwaters at midday
- Kochi, the old port, in the afternoon
- the great banyan where Aal Care's story and the health check live
- the rest of the week
- the coast at sunset
- Kerala's art forms after dark
- back to the banyan, lamp lit, for the invitation

A great hornbill, Kerala's state bird, is the guide. It appears in the transitions, flies the route with us, and comes to rest in the banyan at the end.

Asset IDs refer to [04](04-asset-manifest.md), animation IDs (`M-…`) to [03](03-animation-spec.md). Copy marked `claim(x)` comes from `src/content/claims.ts`. Copy marked **NEW CLAIM** needs a registry entry first (listed in [06](06-readiness-checklist.md)).

What the homepage must carry:

| What the page must carry | Where |
|---|---|
| What we offer, in one screen | K1 |
| Trust strip | K1 and K5b |
| Who does what | K5b |
| What's tested | K5b |
| 3 + 4 week | K5b |
| The two numbers (gated) | K5b |
| What you take home | K5c |
| What could go wrong, and is this right for you | K5c |
| The five trip stories | K6 |
| Kerala's history | K4 |
| Kerala's art forms | K8 |
| Travel agencies | K9 |
| FAQ | K10 |
| A real face and the invitation | K11 |

## Running order

| # | Chapter | Time | Type | Scroll length (desktop / mobile) | Call to action |
|---|---|---|---|---|---|
| K1 | Mist on the hills | 06:10 | Scene | 170 svh / 130 svh | Yes |
| K2 | Forest and falling water | 08:00 | Scene | 160 svh / 120 svh | |
| K3 | The backwaters | 10:30 | Scene | 160 svh / 120 svh | |
| K4 | The old port | 13:00 | Scene | 260 svh / 160 svh | |
| K5a | Under the Aalmaram | 15:00 | Scene | 180 svh / 130 svh | |
| K5b | Three days in Kochi | | Interlude | Natural | Yes (at the end) |
| K5c | What you take home | | Interlude | Natural | Yes (at the end) |
| K6 | The rest of the week | 16:30 | Scene | 380 svh / stacked | |
| K7 | The coast at sunset | 18:00 | Scene | 140 svh / 110 svh | |
| K8 | After dark: Kerala's art forms | 19:30 | Scene sequence | 400 svh / 260 svh | |
| K9 | For travel agencies | | Band | Natural | (a link only) |
| K10 | Questions people ask | | Interlude | Natural | |
| K11 | Lamplight under the banyan | 21:00 | Scene | 140 svh / 110 svh | Yes |
| | Footer | | Night ground | Natural | |

**The header's button steps aside whenever an in-page button is on screen** (M-NAV-3), so there is never more than one call to action per screen. The time of day sits in the left margin on desktop (M-TIME) as the scroll progress indicator. "For travel agencies" is always visible in the header.

**Season rule:** everything shown is something a visitor can see between January and March, when nearly all foreign visitors come. So: no snake-boat races (August), no Onam, no monsoon, no Neelakurinji bloom.

---

## K1 · Mist on the hills · 06:10

- **Narrative purpose:** Make them feel Kerala before they read anything. Then say, in one screen, what we offer and why to trust it.
- **Visitor takeaway:** "Kerala is beautiful in a way I didn't expect. And there's a thorough health check inside a week there, with a real accredited lab."
- **Visual environment:** The tea hills of Munnar at sunrise. Rows of tea follow the slopes in soft green contours, silver oak trees stand among them, and ridge after ridge of the Western Ghats fades into blue. A river of mist fills the valley below, and the first sun lights the ridge tops apricot.
- **Composition:**
  - **Plate (AAL-01):** the far ridges and the sky. The upper-left two thirds stays calm for the headline.
  - **Mist layer (AAL-02):** across the valley, at mid-height.
  - **Foreground (AAL-03):** tea bushes and a silver oak branch, out of focus, lower right and top right.
  - **The hornbill (AAL-04A):** small, gliding out of the mist toward the camera from the right after the page loads.
- **Camera perspective:** Standing on a ridge path at eye height, 35 mm, looking west down the valley. That is the direction the whole page travels.
- **Text placement:** Upper left, columns 1 to 7.
  - Eyebrow: Aal Care · Kochi, Kerala
  - H1 (Display XL): **A week in Kerala. A clearer picture of your health.**
  - Lead: A thorough preventive health check at MediVision in Kochi takes three days. Kerala takes the rest. We are a concierge, not a clinic.
  - Button: **Book a free conversation**, with "Free · 20 minutes · no obligation" (and the coordinator's name once known).
  - Bottom edge: the trust strip, `claim(trustStripLab)` · `claim(trustStripPartner)` · `vettingClaim()` · "What this means".
- **Scroll interaction:** Pinned for 70 svh.
  - The mist layer drifts sideways and thins (opacity 1 to 0.5).
  - The plate pushes in slightly (1.00 to 1.05).
  - The foreground tea passes downward and out (0.6×).
  - The headline block lifts and fades in the last third; the trust strip goes last.
- **Entry animation (on load):**
  1. The plate is already there; it is the LCP and never fades in.
  2. Over 1.8 s, a pale dawn wash fades off: the sun comes up (M-K1-1).
  3. Headline lines lift from their masks; the lead, button and strip fade up.
  4. The mist begins its slow drift (M-AMB-MIST).
  5. After 2 s the hornbill glides out of the mist and crosses toward the lower left, once (M-GUIDE-1).
- **Exit animation:** The camera tips forward and down into the mist.
- **Transition into K2: "Down through the mist."** The mist layer scales up and whitens until it fills the frame (a white-out, opacity only). Behind it the K2 forest plate replaces the hills. The mist then clears from the top downward onto the waterfall (M-T12).
- **Mobile adaptation:**
  - Portrait plate AAL-01M, with the ridges at the top and tea slopes rising from the bottom.
  - Headline in the top half.
  - The trust strip shows as the first scroll begins.
  - Hornbill smaller. Pin 30 svh.

## K2 · Forest and falling water · 08:00

- **Narrative purpose:** Show that Kerala is wild and green as well as gentle, and start the water's journey west.
- **Visitor takeaway:** "Forests, spice, waterfalls. This is a real place with real nature."
- **Visual environment:** Morning at Athirappilly: a broad waterfall falling over dark rock into a pool, spray catching sunlight, dense evergreen forest on both sides. Foreground (AAL-07): pepper vines with green berry clusters and cardamom leaves close to the lens.
- **Composition:** The falls fill the centre-right. The forest's dark mass on the left holds the text. The spice vines frame the left and top edges.
- **Camera perspective:** From the riverbank, a little below the top of the falls, 35 mm.
- **Text placement:** Left, columns 1 to 5, set over the dark forest.
  - H2 (Display L): **Where the rivers begin.**
  - Lead: Most of Kerala's 44 rivers run west from these hills to the sea, through spice forests where pepper grew long before it reached Europe. **NEW CLAIM** `riversWest` (the pepper half of the line is covered by `tradingCoast`, see K4)
- **Scroll interaction:** Pinned for 60 svh.
  - The camera slowly descends with the water (plate translateY 0 to -10%; the plate is overscanned).
  - The spice vines pass the lens upward.
  - The waterfall's spray shimmers: a short looped mist layer, opacity only (M-AMB-SPRAY).
- **Entry:** From the mist (T12). Headline mask.
- **Exit:** The camera follows the river downstream.
- **Transition into K3: "The river runs out into still water."** A horizontal wipe in the direction of the current, a soft-edged `mask-position` move from right to left. The falls give way to the flat, mirror-still backwater (M-T23). The hornbill crosses once at the seam (M-GUIDE-2).
- **Mobile adaptation:** Portrait plate AAL-06M, falls at the top, text below on the dark pool. Vines at the top edge only.

## K3 · The backwaters · 10:30

- **Narrative purpose:** Stillness. The calm the visitor will feel on the days after the health check.
- **Visitor takeaway:** "I want to be on that water."
- **Visual environment:** Kuttanad: a wide backwater lined with a narrow strip of palms, paddy fields lying lower than the water beyond the bund, a single wooden country boat with a curved woven roof gliding far off, mist lifting, the sky reflected in still water. The kingfisher (AAL-09) sits on a stake in the near foreground.
- **Composition:** The horizon is low (lower third), with the reflection doubling the sky. The boat is tiny at the left third. The text sits in the sky and reflection on the right.
- **Camera perspective:** Low, near the waterline, 50 mm.
- **Text placement:** Right, columns 7 to 12.
  - H2 (Display L): **Then everything slows down.**
  - Lead: In Kuttanad, people farm below sea level, behind walls of earth, and travel by water. **NEW CLAIM** `kuttanadBelowSea`
- **Scroll interaction:** Pinned for 60 svh.
  - The boat drifts 6% across the frame (its own small painted layer, AAL-08b).
  - The reflection layer has a very slow horizontal ripple: a 12 s loop of 2 px translate on a reflection strip (M-AMB-RIPPLE).
  - The kingfisher flies off once at 60% of the pin (M-GUIDE-3, swapped to its flight pose).
- **Exit:** The light warms toward afternoon.
- **Transition into K4: "The water reaches the sea at Kochi."** A slow crossfade through the warm light (M-T34). The backwater's horizon line holds steady while the Chinese fishing nets of Kochi rise into the same horizon, so the line of the water never breaks.
- **Mobile adaptation:** Portrait plate AAL-08M, with the text in the sky above the horizon.

## K4 · The old port · 13:00 to 14:30

- **Narrative purpose:** History. Kerala has welcomed travellers for two thousand years, and Kochi is where they arrived. It also introduces Kochi, where the health check happens.
- **Visitor takeaway:** "Romans, Arabs, Chinese, Portuguese, Dutch, British. And now me."
- **Visual environment:** The Chinese fishing nets at Fort Kochi in golden afternoon light (AAL-10): the great cantilevered frames of teak and rope silhouetted against a bright hazy sea, and the old waterfront with its tiled roofs and rain trees to the left. Out on the haze of the horizon, **ships of the eras sail past one after another** as you scroll. Each is small and softened by the haze:
  - **AAL-11a:** a Roman-era merchant ship with a square sail
  - **AAL-11b:** an Arab dhow with a lateen sail
  - **AAL-11c:** a Chinese junk with ribbed sails
  - **AAL-11d:** a Portuguese carrack
  - **AAL-11e:** a Dutch East Indiaman
- **Composition:** The nets on the left half, the open sea and horizon on the right where the ships pass. The text sits low on the right, over the bright water.
- **Camera perspective:** From the beach path, 50 mm, the nets slightly above eye level.
- **Text placement:**
  - H2 (Display L): **Kerala has welcomed travellers for two thousand years.**
  - A small caption appears under each era's ship as it passes (Small, italic):
    - Pepper for Rome, from the port of Muziris
    - Arab traders
    - The Chinese, and these nets
    - The Portuguese
    - The Dutch
    - **NEW CLAIM** `tradingCoast` covers the whole sequence, sourced before launch.
  - Close (Lead): Today it's Kochi, Kerala's port city, and the place your health check happens.
- **Scroll interaction:** Pinned for 160 svh. Five equal steps; in each step one ship crosses from right to left on the horizon (translateX, scroll-linked) while its caption crossfades in and out.
- **Entry:** From the backwaters (T34). Headline mask.
- **Exit:** The last ship sails out of frame and the camera turns inland.
- **Transition into K5a: "Inland, into the shade."** The rain-tree canopy on the left edge of the plate grows across the frame (a foreground leaf layer scaling in from the left) and darkens the light to green shade. Under it, the great banyan of K5a is revealed (M-T45).
- **Mobile adaptation:**
  - Portrait plate AAL-10M (nets at the top, sea below).
  - The ships pass across the upper horizon; captions sit under the plate area.
  - Pin 100 svh, with the five ships in quicker steps.

## K5a · Under the Aalmaram · 15:00

- **Narrative purpose:** The name. Aalmaram is the banyan: shelter, long life, staying rooted. This is the turn from Kerala to Aal Care.
- **Visitor takeaway:** "This is who they are, and why they're called that."
- **Visual environment:** A great old banyan in Fort Kochi (AAL-12), its canopy spreading across the whole frame. Pillar roots stand like columns, aerial roots hang in curtains, and dappled afternoon light falls on the red earth and a circle of stone seating around the trunk. Foreground (AAL-13): hanging aerial roots and leaf clusters close to the lens. The hornbill arrives and settles on a high branch (AAL-04C, M-GUIDE-4).
- **Composition:** Symmetrical and still for the first time on the page. The trunk is centred; the roots frame left and right like the inside of a great room. The text sits in the shaded centre above the trunk.
- **Camera perspective:** Standing under the canopy at its edge, looking in, 35 mm, slightly low: the scale of the tree is the point.
- **Text placement:** Centred, columns 3 to 10 (the one centred composition on the page, because the tree is centred).
  - Eyebrow: Why "Aal Care"
  - H2 (Display L): **Aalmaram is Malayalam for the banyan.**
  - Lead: The tree a village gathers under: long life, shelter and staying rooted. A banyan stands on many roots. So does your week. (The first sentence is from the existing footer copy.)
- **Scroll interaction:** Pinned for 80 svh.
  - The camera moves slowly in under the canopy (scale 1.00 to 1.08).
  - The foreground roots part to the sides as we pass between them (left layer translateX -8%, right +8%).
  - The leaves breathe (M-AMB-1).
- **Exit:** The camera reaches the trunk, and the light falls on the paper.
- **Transition into K5b: "The shade gives way to paper."** A fringe of banyan leaves (the shared leaf-edge mask, AAL-24) rises from the bottom and reveals the lime-wash paper of K5b (M-T5b).
- **Mobile adaptation:** Portrait plate AAL-12M, trunk centred. Text in the upper shade. The roots part less (4%).

## K5b · Three days in Kochi (interlude)

- **Narrative purpose:** Exactly how gentle and organised the health check is, who does what, what is tested, and the shape of the week.
- **Visitor takeaway:** "One blood sample in my hotel room, about three hours at one centre, a doctor explains everything on day 3. MediVision's doctors decide; Aal Care arranges. Three days of seven."
- **Visual environment:** Lime-wash paper. A single hanging aerial root runs down the left as a fine `ink` line with a small root tip: the timeline. No pictures. The section is typographic and calm, deliberately the quietest stretch of the page.
- **Composition:** Editorial. The root line is at column 2, the times of day in the margin beside it, and the text on columns 4 to 10.
- **Text placement:**
  1. H2 (Display L): **Seven days in Kerala, three of them for your health.**
  2. Stop 01 · *Health day 1*
     - *07:00.* At your hotel. A nurse takes a single blood sample in your room, about fifteen minutes, and collects the samples from containers given to you the evening before. Then breakfast, unhurried.
     - *09:00.* Your driver takes you to MediVision for scans and checks, about three hours, all in one centre.
     - *By lunchtime.* Done. The afternoon is yours.
  3. Stop 02 · *Health day 2* · Further tests only if the doctor advises. Otherwise, a free day.
  4. Stop 03 · *Health day 3* · A MediVision doctor goes through every result with you in person, with time for a repeat test or a specialist visit before you fly home if anything needs a closer look. `claim(resultsDirect)`
  5. **We arrange. MediVision's doctors decide.** `claim(whoDoesWhat)` (Head M), with two short columns:
     - Aal Care: the lines from `HOME.whoDoesWhat.we`
     - MediVision's doctors: the lines from `HOME.whoDoesWhat.medivision`
     - Then `claim(nablStandard)` with "What NABL means", and `claim(noMedicalAdvice)`.
  6. What's tested, three lines (brochure tiers):
     - **Essential**, the same for everyone
     - **Added for your age, sex and history**, from a short questionnaire collected by MediVision
     - **Extended**, for a fuller picture
     - Then "See every test".
  7. **The two numbers** (gated: only when `ukComparisonTotal` and `healthCheckPrice` are approved):
     - In the UK, the same tests bought one by one: **£2,560**
     - The Aal Care Preventive Health Check: **£[price]**
     - Then `claim(priceLabel)` and the source line. The brochure's time comparison appears only once `ukTimeComparison` is sourced.
  8. **The 3 + 4 bar**, full width: three segments in `kasavu` read "Health"; four in `backwater` read "Kerala". Caption: "The three health days can fall anywhere in your week, never straight after a long flight."
  9. Button: **Book a free conversation**, with the real-face line. The trust strip sits beside it.
- **Scroll interaction:** Not pinned.
  - The root line draws downward with the scroll (M-K5-1).
  - Each stop's text arrives when the line reaches it.
  - The numbers count once (if shown).
  - The bar fills once (M-K5-2).
- **Transition into K5c:** None. The paper continues, with more space.
- **Mobile adaptation:** The root line sits at the left edge. The two columns stack. The bar becomes two rows.

## K5c · What you take home (interlude)

- **Narrative purpose:** The ending of the health part, and the honest answers.
- **Visitor takeaway:** "I go home with everything explained, and they are honest about what a check can do."
- **Visual environment:** `ground-2` paper. The take-home pack photograph (REAL-2) appears once supplied, as a single framed print on the right. Until then, the section is typographic.
- **Text placement:**
  1. H2: **Home, reports in hand.**
  2. Lead: Every report and the doctor's summary in English, given to you directly by MediVision, with when each test is next due. `claim(gpReadyFormat)` follows once MediVision confirms.
  3. Head M: **Honest answers, before you decide.**
     - **A result needs attention?** `claim(seriousFindings)`, then: There is time for a repeat test or a specialist visit before you fly home.
     - **Follow-up at home?** `claim(resultsGpCanUse)`
     - **A delayed flight?** Your health days aren't fixed to the first days of the trip. We simply move them.
     - Small: Healthy results mean the main risks are low. No health check can rule out every condition. **NEW CLAIM** `healthyResultsLimit`
  4. **Is this right for you?**: the two short lists from `RIGHT_FOR_YOU`.
  5. Button: **Book a free conversation**, with the real-face line.
- **Scroll interaction:** Fade-ups only.
- **Transition into K6: "Back out into Kerala."** The leaf-edge fringe sweeps down from the top and uncovers K6 in late-afternoon light (M-T56). The hornbill leaves its branch and flies out ahead of us (M-GUIDE-5).
- **Mobile adaptation:** Stacked. The pack photo goes above the text.

## K6 · The rest of the week · 16:30

- **Narrative purpose:** Turn what they have just seen into a week they could have. These are the brochure's five stories.
- **Visitor takeaway:** "Most of the week is Kerala, built around what I love."
- **Visual environment:** The page recalls its own journey. A banyan-root frame (AAL-13, afternoon grade) stays fixed. In its central gap each story appears as a place, most of them ones we have already passed:

| Story | Place shown |
|---|---|
| Heritage | The nets and waterfront of Fort Kochi, now near sunset (AAL-10, regraded) |
| Nature | The tea hills of Munnar in clear afternoon light (AAL-14) |
| Fun | Marari beach: fishing boats drawn up on golden sand, the long empty shore (AAL-15) |
| Refresh | The backwater at golden hour (AAL-08, regraded) |
| Ayurveda | The courtyard of an old Kerala house with a lotus pond, morning light on carved wood (AAL-16) |

- **Composition:** The root frame is fixed; its central gap is the window. Text alternates left and right in the solid root area.
- **Camera perspective:** Eye level, looking out between the roots.
- **Text placement:**
  - Opening (Display XL): **The health check takes three days. Kerala takes the rest.**
  - Per story, the name in Head M and the brochure lines:
    - **Heritage:** Muziris heritage trail · Fort Kochi and Mattancherry walk · Kathakali evening · Spice-route cooking class
    - **Nature:** A night on a backwater houseboat · Munnar's tea hills · A bird sanctuary at dawn
    - **Fun:** Beach days at Marari · Kayaking the backwaters · A Kochi food trail · Antique shopping in Jew Town
    - **Refresh:** lines pending Nivedith (checklist B1), with the note "Optional, booked around your health days. Not part of the health check."
    - **Ayurveda:** A consultation with an Ayurvedic doctor · Traditional oil massage · Sunrise yoga · Kerala vegetarian cooking, with "Three days is a first taste. Full traditional programmes run longer."
  - Close (link): "See how a week can look".
- **Scroll interaction:** Pinned for 300 svh, 60 svh per story. Each place opens through the gap with a vertical clip reveal while the previous recedes. Five numerals mark the current story.
- **Exit:** The root frame parts sideways.
- **Transition into K7: "Out to the sea."** The roots part onto the open coast at sunset (M-T67).
- **Mobile adaptation:** Not pinned. Stacked blocks, each place at 4:5 with a simple root-edge mask on its sides, then its text.

## K7 · The coast at sunset · 18:00

- **Narrative purpose:** The river reaches the sea. A breath, and the end of the day's journey.
- **Visitor takeaway:** "A week of memories."
- **Visual environment:** The red laterite cliffs of Varkala above the Arabian Sea at sunset (AAL-17): a long curve of cliff edge, the sea gold and rose, small waves in long lines, the sun touching the horizon. The hornbill crosses the sun once, far off (M-GUIDE-6).
- **Composition:** The cliff edge runs diagonally from the lower left. Sea and sky fill the right. One line of text sits in the sky.
- **Camera perspective:** From the cliff path, 35 mm, looking west into the sun. The whole page has been travelling west; this is the end.
- **Text placement:** Head M in the sky, upper left: **A week of memories, and a reason to come back next year.** (brochure)
- **Scroll interaction:** Pinned for 40 svh. The camera pushes in slowly (1.00 to 1.05) while a dusk overlay deepens the sky from the top (M-K7-1).
- **Exit:** The light goes; the sky deepens to blue.
- **Transition into K8: "Night, and a lamp is lit."** The plate darkens to `night` ground. In the dark, a single point of flame appears and grows into the great bronze Kathakali lamp, the kalivilakku (M-T78).
- **Mobile adaptation:** Portrait plate AAL-17M, the sun in the upper third and the text above it.

## K8 · After dark: Kerala's art forms · 19:30

- **Narrative purpose:** Culture, the thing visitors fall for. Kerala's art forms, shown with respect and as something they can see on their week.
- **Visitor takeaway:** "I can watch Kathakali by lamplight, see Kalaripayattu, see Mohiniyattam. These are living arts, not museum pieces."
- **Visual environment:** Four beats on a dark, lamp-lit stage. **The performers are painted with the same hyperrealism as everything else**, the one place people appear in the art (see 01 §5), lit only by lamps, against near-black and warm laterite. Between beats, the transition is a wall of Kerala mural painting (AAL-23): a non-religious mural of a hornbill and a banyan in the traditional five-colour style, sliding past like a stage curtain.

| Beat | Lamplight scene |
|---|---|
| 1 · The lamp | The kalivilakku (AAL-18), a tall bronze lamp with thick wicks lit at the front of the stage. The ritual start of every Kathakali performance |
| 2 · Kathakali | A Kathakali performer in the green-faced pacha role (AAL-19): white chutti ridge along the jaw, red lips, the great round crown, a full skirt of white and red, hands in a mudra, eyes wide and expressive. Behind, two chenda drums rest on their stands in the dark (part of the stage plate AAL-18) |
| 3 · Kalaripayattu | A Kalaripayattu fighter (AAL-20) in mid-leap, one knee high, in the red earth pit of a kalari lit by oil lamps (plate AAL-20P) |
| 4 · Mohiniyattam | A Mohiniyattam dancer (AAL-21) in a cream and gold kasavu costume, jasmine in her hair, in a slow swaying pose, lit by a row of small lamps (the stage plate AAL-18, regraded) |

- **Composition:** Each performer stands on the right half, lit from the lamp at their side, with the text in the dark on the left. Kathakali is the largest and closest: the signature image of the page.
- **Camera perspective:** Seated in the front row, a little below the performer's eye line, 50 mm. Close and intimate.
- **Text placement:**
  - H2 (Display L), on the lamp beat: **After dark, Kerala performs.**
  - **Kathakali** (Head M): Dance-drama told through painted faces, eyes and hands, to the beat of the chenda. Watch the make-up go on before the show in Fort Kochi. (Bookable: "Kathakali evening" in the brochure; venue to confirm, B3)
  - **Kalaripayattu**: Kerala's martial art, trained in a pit of red earth. (Bookable venue to confirm)
  - **Mohiniyattam**: Kerala's classical dance, slow and swaying, like the backwaters. (Bookable venue to confirm)
  - Each art form's one-line description is copy, not a claim, but any "oldest", "centuries old" or dated phrasing would need a registry entry, so none is used.
- **Scroll interaction:** Pinned for 300 svh, four beats.
  - **The lamp:** the flame ignites and its glow grows (M-T78).
  - **Kathakali:** the performer emerges from the dark (opacity and scale 0.96 to 1). A slow light breath on the face (M-AMB-LAMP). The eyes are the focus.
  - **Mural curtain:** slides across (translateX), and behind it the kalari appears.
  - **Kalaripayattu:** the fighter's leap is shown as two poses swapping at the peak (AAL-20A and B): a single, scroll-linked moment.
  - **Mural curtain again**, then Mohiniyattam, whose sway is a slow 6 s rotation of ±1.5° about the feet (M-AMB-SWAY).
- **Exit:** The lamps dim one by one except one.
- **Transition into K9: "Quiet paper by lamplight."** The leaf-edge fringe in `ground-2` rises (M-T89). It is the only light ground after dark, to give the eye rest.
- **Mobile adaptation:** Pin 200 svh. Performers centred and larger, with the text under them. The mural curtain becomes a vertical wipe.

## K9 · For travel agencies (band)

- **Narrative purpose:** One clear entry for agents without breaking the traveller's story.
- **Text:**
  - **For travel agencies.** Offer this week to your clients, under your own brand or co-branded. We handle everything on the ground in Kerala, with one case manager for every trip.
  - `claim(neverMarketToClients)`
  - Link: "Working with travel agencies"
- **Visual:** `ground-2`, one thin `kasavu` rule. Fade-up only. Stacked on mobile.

## K10 · Questions people ask (interlude)

- The existing `FAQ` as native `details`, with the link "Is it safe?". `ground` paper.
- **Transition into K11: "Back to the banyan."** The fringe in `night` rises. In the dark, a brass nilavilakku is lit under the banyan (M-T1011).

## K11 · Lamplight under the banyan · 21:00

- **Narrative purpose:** The invitation. It is not a sales pitch.
- **Visitor takeaway:** "A real person, twenty minutes, free."
- **Visual environment:** The great banyan from K5a at night (AAL-22): a brass nilavilakku burning on the stone seat at its foot, a warm pool of light on the roots, the canopy lost in darkness. The hornbill, our guide, is settled on a low branch at the edge of the light (AAL-04C, night grade).
- **Composition:** The lamp sits low on the right third. The text is on columns 2 to 8 in the dark. The coordinator's photograph (REAL-1) sits beside the button.
- **Text placement:**
  - H2 (Display XL): **Come and sit with us for twenty minutes.**
  - Lead: A free conversation with someone who knows the health check and Kerala. Tell us what you have in mind and ask anything.
  - Button (lamp colour): **Book a free conversation**, with "Talk to [first name]. Free · 20 minutes · no obligation".
  - Gated: the founders block (B2).
- **Scroll interaction:**
  - Pinned for 40 svh.
  - The flame flickers (M-AMB-5).
  - The camera pushes in slightly.
  - The hornbill settles its wings once (M-GUIDE-7).
- **Mobile adaptation:** Portrait plate AAL-22M, the text in the dark upper half.

## Footer

The existing footer content on `night` ground: menu, "Talk to us", the banyan story word for word, the disclaimer, Privacy, Terms, Staff sign-in. The canal photograph currently in the footer is removed.

## Copy checks before build

- No em dashes. No "50+".
- "Blood sample" appears in words only; no such imagery.
- Every **NEW CLAIM** is added to `claims.ts` as `hidden` until sourced, so the page reads correctly either way.
- Each art form and each story line names only things we can book (checklist B3).
