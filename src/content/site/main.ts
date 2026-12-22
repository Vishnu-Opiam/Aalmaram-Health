/**
 * Copy for the main landing page (docs/website/main-landing/). Plain British English.
 * A string in [[double brackets]] is something only the founders can supply: the page
 * shows it as a labelled placeholder. Never replace one with a guess.
 */
export const MAIN = {
  title: "Health Check Abroad: a Week in Kerala, India | Aal Care",
  description:
    "A thorough private health check in Kochi, with a doctor explaining every result in person, inside a week in Kerala planned around you. Book a free call.",
  cta: "Book a free 20-minute call",
  submit: "Ask for my free call",

  nav: [
    { href: "#week", label: "The week" },
    { href: "#health-check", label: "The health check" },
    { href: "#price", label: "Price" },
    { href: "#stories", label: "Days 4 to 6" },
    { href: "#questions", label: "Questions" },
  ],

  hero: {
    title: ["A thorough health check,", "inside a week in Kerala."],
    lead: "Three days in Kochi for your health, with a doctor who explains every result in person. The rest of the week is yours to choose.",
    reassure: "Free, no obligation. Nothing is booked until you say so.",
    cue: "Every test in your health check, and the advice on your results, comes from MediVision, a diagnostic centre in Kochi. We arrange everything around it.",
    experience: "Walk the week first",
    experienceAfter: "Walk through the week",
    tags: { health: ["Days 1 to 3", "Your health check"], story: ["Days 4 to 6", "Your choice of days out"] },
  },

  /** One sentence with objects set into it. {car} and friends are pictures. */
  line: "Your driver {car} meets you at the airport. A nurse comes to your hotel before {breakfast} breakfast. A doctor talks you through the results. Then Kerala {boat} is yours, until you head home {suitcase} with it all in writing.",

  proof: {
    title: "What you can check, and what we don’t have yet",
    items: [
      { title: "The laboratory", text: "MediVision’s laboratory in Ravipuram, Kochi, is accredited by NABL, India’s national accreditation body, to ISO 15189:2022 (certificate MC-8072, valid to 3 May 2030). That covers the laboratory, not the scans, and not every test on our list. [[MediVision to confirm which laboratory runs each test]]", link: { href: "https://nabl-india.org/lab-accreditation/", label: "Search “Medivision” on NABL’s register" } },
      { title: "The people", text: "The founders are named on this page, along with who does what, and who is responsible for the medicine.", link: { href: "#people", label: "See who is behind it" } },
    ] as { title: string; text: string; link?: { href: string; label: string } }[],
    /** Shown until the first traveller's words are approved in the admin; then theirs replace it. */
    noReviews: { title: "Reviews", text: "None yet. We are a new company and we won’t borrow or invent any. Ask us hard questions on a call instead." },
    reviews: "What travellers say",
  },

  week: {
    title: "Seven days, three of them for your health",
    bands: { health: "Kochi, for your health", story: "Kerala, your way", home: "Home" },
    days: [
      { n: "1", name: "Arrive and slow down", text: "Your driver is waiting at Kochi airport. The same driver stays with you all week. Check in, have an easy evening and an early night." },
      {
        n: "2",
        name: "The tests, done by lunchtime",
        times: [
          { at: "7:00", text: "A nurse comes to your hotel and takes one blood sample. It takes about fifteen minutes. Then breakfast. [[How and when urine and stool samples are collected]]" },
          { at: "9:00", text: "Your driver takes you to MediVision for about three hours of scans and checks, all in one centre." },
          { at: "Lunch", text: "You are finished. The afternoon is yours." },
        ],
      },
      { n: "3", name: "A doctor explains every result", text: "You sit down with a MediVision doctor and go through all of it: what looks healthy, what to keep an eye on and what to take to your GP. If something needs a closer look, there is time for a repeat test or a specialist visit before you fly home. [[MediVision to confirm: is arrival one of the three health days, and are results ready by day 3?]]" },
      { n: "4–6", name: "Your story", text: "Heritage, Nature, Fun, Refresh or Ayurveda. Pick one or mix them. We plan these days with you before you travel." },
      { n: "7", name: "Home", text: "Your driver takes you back to the airport, with your reports in your bag." },
    ],
    note: "Flight delayed? The health days are not fixed to the start of the week, so we move them.",
  },

  check: {
    title: "What the health check includes",
    lead: "Everyone has the same essential tests, plus a wider set for a fuller picture. You fill in MediVision’s health questionnaire first, and a doctor there approves the list for your age, sex and history.",
    essential: {
      title: "Essential tests, for everyone",
      items: [
        ["Blood pressure", "Heart and stroke risk"],
        ["Blood sugar and HbA1c", "Signs of diabetes, or a risk of it"],
        ["Cholesterol", "Heart and circulation"],
        ["10-year heart risk", "Worked out from your results"],
        ["Kidney function", "How well your kidneys filter"],
        ["Liver function", "How well your liver is working"],
        ["Bowel screening test (FIT)", "Traces of blood that can need checking"],
        ["Height, weight and BMI", "The basics, measured properly"],
      ],
    },
    wider: {
      title: "The wider set, included as standard",
      items: [
        ["Heart", "ECG, heart ultrasound and a carotid Doppler scan of the neck arteries"],
        ["Lungs", "Lung function test and chest X-ray"],
        ["Blood", "Full blood count, thyroid, vitamin D, B12, folate, iron and ferritin, uric acid, calcium, inflammation (CRP), homocysteine and lipoprotein(a)"],
        ["Kidneys and gut", "Urine analysis, a kidney protein check and an H. pylori stool test"],
        ["Eyes and ears", "Eye check and hearing test"],
      ],
    },
    personal: {
      title: "Added only if it is right for you",
      items: [
        ["Mammogram", "For women, where advised for your age and history"],
        ["Cervical screening", "For women, where advised"],
        ["PSA blood test", "For men, after a conversation with the doctor about its pros and cons"],
        ["Treadmill heart test", "Only if the doctor advises it"],
      ],
    },
    fasting: "Nothing to eat for 8 to 12 hours before the blood sample. Water is fine.",
    limitTitle: "What a health check can and can’t do",
    limit: [
      "No health check can rule out every condition, and a normal result is not a guarantee. Some people are told something may be wrong when it isn’t, which can mean worry and more tests. Some problems are missed.",
      "UK screening guidance does not recommend many of these tests for everyone without symptoms, and large studies have not shown that general health checks help people live longer. So ask what each test is for, and leave out any you would rather not have. [[When you speak to a doctor before the tests]]",
      "If you have symptoms, see your GP now. Keep going to your NHS screening appointments.",
    ],
  },

  people: {
    title: "We arrange the week. MediVision’s doctors do the medicine.",
    ours: {
      name: "Aal Care arranges",
      items: ["Your plan, built around your tests and your interests", "Hotel, driver and everything in days 4 to 6", "One case manager: one number to call, all week"],
    },
    theirs: {
      name: "MediVision tests and advises",
      items: ["A doctor approves your list of tests", "Carries out every test, in Kochi", "Explains your results and gives you the reports directly"],
    },
    line: "Aal Care gives no medical advice, diagnosis or treatment. MediVision is in India, so UK regulators such as the CQC do not oversee it.",
    foundersTitle: "The people who answer for it",
    founders: [
      { name: "Nivedith", role: "Aal Care", bio: "[[Full name, and two lines about Nivedith]]", photo: "Photo of Nivedith" },
      { name: "Bibu", role: "MediVision, and co-founder of Aal Care", bio: "[[Full name, role at MediVision, and two lines about Bibu]]", photo: "Photo of Bibu" },
    ],
    link: "Bibu is part of MediVision and also a co-founder of Aal Care. We say so here so you can weigh it up.",
    doctor: { role: "The doctor who explains your results", bio: "[[Doctor’s name, qualification and registration number]]", photo: "Photo of the MediVision doctor" },
  },

  home: {
    title: "What you take home",
    lead: "Your reports are yours to keep, and written so that your own GP can follow them.",
    items: [
      { name: "Every report, in English", text: "With the doctor’s summary at the front." },
      { name: "Copies of your scans", text: "The images themselves, not only the write-up." },
      { name: "A written plan", text: "What looks healthy, what to watch, and when to test again." },
      { name: "A one-page letter for your GP", text: "The main findings on one sheet." },
    ],
    gp: "We can’t promise how any GP practice will use private results. The letter is there to make it easy for them. [[MediVision to confirm the scan copies and the GP letter]]",
  },

  price: {
    title: "What it costs",
    lead: "You get one written price for your whole week before you decide anything.",
    label: "The health check",
    amount: "[[Price to be confirmed]]",
    includedTitle: "In the health check price",
    included: ["Every essential test and the wider set", "The nurse’s visit to your hotel", "Your results appointment with a doctor", "Reports and written plan", "Scan copies and GP letter [[MediVision to confirm]]"],
    total: "[[Typical total for one person, without flights]]",
    quotedTitle: "Quoted for your week",
    quoted: ["Your hotel", "Your driver, all week", "Days 4 to 6", "Our planning and your case manager"],
    yoursTitle: "You arrange",
    yours: ["Flights to Kochi", "Your visa", "Travel insurance"],
  },

  stories: {
    title: "Then choose your story",
    lead: "Days 4 to 6 are yours. Take one of these, or mix two. Your driver and case manager stay with you. Dental, eye, ENT and Ayurveda appointments are with other providers and are not part of the health check.",
    items: [
      { id: "heritage", name: "Heritage", text: "Fort Kochi and Mattancherry on foot, the ancient port of Muziris, an evening of Kathakali, a spice-route cooking class." },
      { id: "nature", name: "Nature", text: "A night on a backwater houseboat, the tea hills of Munnar, a bird sanctuary at dawn." },
      { id: "fun", name: "Fun", text: "Beach days at Marari, kayaking through the backwaters, a Kochi food trail, antique shops in Mattancherry." },
      { id: "refresh", name: "Refresh", text: "A dental cleaning, hair and skin care, an eye or ENT appointment, clothes made to measure. [[Nivedith to confirm this list]]" },
      { id: "ayurveda", name: "Ayurveda", text: "A consultation with an Ayurvedic doctor, oil massage, shirodhara, sunrise yoga, Kerala vegetarian cooking. Three days is a first taste; full programmes run longer." },
    ],
  },

  closer: {
    title: "If a result needs attention",
    lead: "You hear it from a doctor, face to face, while there is still time to do something about it.",
    steps: [
      { name: "The doctor explains it", text: "On day 3, in person and in English, with time for your questions." },
      { name: "You decide what happens next", text: "A repeat test or a specialist visit can often be fitted in before you fly home. [[Who pays for extra tests]]" },
      { name: "You leave with it in writing", text: "A plan for you and a letter for your GP, so that care can continue at home. [[MediVision to confirm the GP letter]]" },
    ],
    after: "Treatment is not part of the week. If you have symptoms that worry you now, please see your own doctor first.",
  },

  fit: {
    title: "Is it right for you?",
    yesTitle: "A good fit if",
    yes: ["You feel well and want a thorough look at your health", "You want time with a doctor, not a PDF of numbers", "You would rather one person arranged the lot", "You fancy a week in Kerala anyway"],
    noTitle: "Not for you if",
    no: ["You have symptoms that need looking at now", "You are looking for treatment or surgery", "Your doctor has advised against long flights"],
  },

  travel: {
    title: "Getting here",
    items: [
      { q: "Visa", a: "British citizens need a visa for India. Most can apply online, at least four days before arrival. We’ll talk through which type fits your trip, but the decision rests with the Indian authorities.", link: { href: "https://www.gov.uk/foreign-travel-advice/india/entry-requirements", label: "Entry requirements on GOV.UK" } },
      { q: "Flights", a: "You fly to Kochi (Cochin). Most journeys from London involve one change, often in the Gulf. Tell us your flight and your driver will be there." },
      { q: "When to come", a: "Kerala is hot and humid all year. November to February is the most comfortable time to visit. June to August brings heavy rain, green landscapes and fewer visitors.", link: { href: "https://www.keralatourism.org/faq/20-things-to-know-before-you-visit-kerala", label: "Kerala Tourism’s guide" } },
      { q: "Insurance", a: "Take out travel insurance, and tell the insurer about any medical conditions and that your trip includes a health check." },
      { q: "Health advice", a: "See your GP or a travel clinic at least eight weeks before you go, and check the current advice for India.", link: { href: "https://travelhealthpro.org.uk/country/105/india", label: "TravelHealthPro: India" } },
      { q: "Feeling safe", a: "The same driver takes you everywhere we plan, and your case manager is one call away. Read the government’s travel advice for India before you book.", link: { href: "https://www.gov.uk/foreign-travel-advice/india", label: "FCDO: India" } },
      { q: "If you feel unwell", a: "Call your case manager, who will help you reach a doctor. [[Out-of-hours cover and nearest hospital]]" },
      { q: "Food", a: "Tell us about allergies and what you like to eat. The only rule is the fast before your blood sample, and breakfast comes straight after." },
    ] as { q: string; a: string; link?: { href: string; label: string } }[],
  },

  faq: {
    title: "Questions people ask",
    items: [
      { q: "Do I actually need a health check like this?", a: "You may not, and we will say so. If you feel well, look first at what your own health service offers. This is for people who want more time, more tests and a doctor to talk it all through with, and who accept the limits of testing people who feel well." },
      { q: "Does it replace the NHS Health Check or NHS screening?", a: "No. In England, the NHS offers a free Health Check every five years to people aged 40 to 74 who do not already have certain conditions. If you are invited to that, or to any NHS screening, go.", link: { href: "https://www.nhs.uk/tests-and-treatments/nhs-health-check/", label: "NHS Health Check" } },
      { q: "Who is responsible for the medical side?", a: "MediVision. Its doctors approve your tests, carry them out and explain the results. Aal Care arranges the week around them and gives no medical advice." },
      { q: "When do I get my results?", a: "On day 3, from a doctor, in person. If a result needs a second look, there is time in the week to repeat a test or see a specialist before you fly home." },
      { q: "Is a chest X-ray safe?", a: "It uses a very small dose of radiation, about the same as three days of natural background radiation. If you would rather not have one, say so and it comes off your list." },
      { q: "Can I bring my partner or a friend?", a: "Tell us on the call and we will plan the week for both of you, whether or not they want a health check too. [[Price for a second traveller]]" },
      { q: "What if I need to change or cancel?", a: "[[Deposit, change and cancellation terms]] You will see the terms in writing before you pay anything." },
      { q: "Who sees my health information?", a: "MediVision gives your reports to you directly, and you decide who else sees them. Please don’t send medical details through this website.", link: { href: "/privacy", label: "Privacy notice" } },
    ] as { q: string; a: string; link?: { href: string; label: string } }[],
  },

  call: {
    title: "Come and sit under the tree for twenty minutes",
    lead: "Leave your details and we’ll agree a time. Ask us anything on the call. If it isn’t right for you, we will say so.",
    nextTitle: "What happens next",
    next: ["We email you to agree a time. [[Reply within: time to confirm]]", "You talk to a person, by phone or video, for about twenty minutes.", "If you like the sound of it, we send a plan and a written price. You decide."],
  },

  thanks: {
    title: "Thank you. We’ll be in touch.",
    lead: "Your request has reached us. There is nothing else to do for now.",
    back: "Back to the page",
  },

  compare: {
    title: "Why have a health check abroad?",
    text: [
      "You don’t have to. There are good private health checks in the UK, and ones with fewer tests can cost a few hundred pounds. If a shorter check is all you want, have it at home.",
      "What a week here gives you is room: a longer list of tests, a doctor who sits down with you to explain them, days in hand if something needs a second look, and a holiday that somebody else has arranged.",
    ],
  },

  about: "Aal Care arranges a week in Kerala, India, built around a preventive health check. It is a concierge, not a clinic: MediVision in Kochi carries out the tests and gives the medical advice.",
  name: "Aal is short for aalmaram, Malayalam for the banyan: the broad old tree that people in Kerala sit under to talk things over.",
  reviewed: "Medical statements on this page: [[Name and registration number of the doctor who has reviewed them, and the date]]",

  agencies: "Travel agent? See how we work with agencies",
} as const;

/** Where the page's outside facts come from (full notes: docs/website/main-landing/claim-sources.md). */
export const SOURCES = {
  checked: "22 December 2026",
  items: [
    { href: "https://nabl-india.org/lab-accreditation/", label: "NABL: register of accredited laboratories (search for Medivision)" },
    { href: "https://gov.uk/government/publications/uk-nsc-commercial-screening-test-considerations/nhs-and-commercial-health-screening-tests-important-considerations", label: "UK National Screening Committee: NHS and commercial health screening tests" },
    { href: "https://www.cochrane.org/evidence/CD009009_general-health-checks-reducing-illness-and-mortality", label: "Cochrane: general health checks for reducing illness and mortality" },
    { href: "https://www.nhs.uk/tests-and-treatments/nhs-health-check/", label: "NHS: the NHS Health Check" },
    { href: "https://gov.uk/government/publications/medical-radiation-patient-doses/patient-dose-information-guidance", label: "UK Health Security Agency: patient dose information" },
    { href: "https://www.gov.uk/foreign-travel-advice/india/entry-requirements", label: "FCDO: entry requirements for India" },
    { href: "https://travelhealthpro.org.uk/country/105/india", label: "TravelHealthPro: India" },
    { href: "https://www.keralatourism.org/faq/20-things-to-know-before-you-visit-kerala", label: "Kerala Tourism: 20 things to know" },
  ],
};
