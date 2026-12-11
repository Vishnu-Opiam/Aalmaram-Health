import { PACKAGE_NAME } from "@/lib/brand";
import { PHOTOS, type Photo } from "./photos";

/**
 * Copy for the inner pages of the public site (Brief §6). Factual and health
 * claims come from `claim()`; this file holds the plain words around them.
 */

export const HEALTH_CHECK_PAGE = {
  title: "The Health Check",
  intro: `The ${PACKAGE_NAME}: a thorough set of tests at MediVision in Kochi, over three days of your trip, with your results explained by a MediVision doctor.`,
  whatItIs:
    "Every client has the same essential tests. Further tests are added for your age and sex, from a short questionnaire before you travel, and supporting tests give a fuller picture of how healthy you are on each front. A MediVision doctor approves your final list. The essential and age-based tests follow UK screening practice.",
  whoDoesIt:
    "MediVision is a Kerala diagnostic group whose laboratory is NABL-accredited. They carry out every test and give all medical advice. We arrange everything else.",
  extraTests: "Any other test from MediVision's catalogue can be added, with the doctor's approval.",
  consultationsNote: "Consultations only. Treatment and procedures are not part of the health check.",
};

export const YOUR_WEEK_PAGE = {
  title: "Your week",
  intro: "Health takes three days. Kerala fills the rest: its history, its culture, its food and its quiet places.",
  history: [
    { title: "Kochi", text: "Centuries of trade in Fort Kochi and Mattancherry: Chinese fishing nets, Dutch and Portuguese buildings, spice warehouses and the old synagogue.", photo: PHOTOS.nets },
    { title: "Muziris", text: "The old port where Roman, Greek and Arab traders came for pepper, two thousand years ago. Its story is told today in sites and museums north of Kochi.", photo: PHOTOS.kochi },
    { title: "Arts and festivals", text: "Kathakali dance-drama by lamplight, the martial art of Kalaripayattu, and temple festivals through the year.", photo: PHOTOS.kathakaliStage },
    { title: "Food", text: "A sadya on a banana leaf, spice gardens and fresh coastal cooking.", photo: PHOTOS.sadya },
  ] as { title: string; text: string; photo: Photo }[],
  ayurveda: {
    title: "Ayurveda",
    text: "Kerala is known for its classical Ayurveda tradition. A programme usually begins with a consultation with an Ayurvedic doctor, followed by treatments such as oil massages, simple vegetarian food and plenty of rest.",
    note: "Ayurveda is a traditional system. We describe what a programme involves, never what it will do for you. If you take medicines or have a health condition, please talk to your own doctor first.",
  },
  places: [
    { title: "The backwaters", text: "Palm-lined canals and lakes around Alappuzha and Kumarakom, best seen slowly from a houseboat or a canoe.", photo: PHOTOS.houseboat },
    { title: "The tea hills", text: "Munnar's tea gardens and cool air, a few hours inland in the Western Ghats.", photo: PHOTOS.tea },
    { title: "Wellness retreats", text: "Quiet days with gardens, simple food and gentle treatments.", photo: PHOTOS.treatmentRoom },
    { title: "The coast", text: "Varkala's cliffs and quiet beaches further south.", photo: PHOTOS.coast },
  ] as { title: string; text: string; photo: Photo }[],
  /** Sample weeks around the three health days, without prices. Illustrations; every week is planned with the traveller. */
  sampleWeeks: [
    {
      title: "Kochi and the backwaters",
      days: [
        { when: "Day 1", title: "Arrive in Kochi", text: "Someone meets you at the airport. A quiet first evening by the water in Fort Kochi.", photo: PHOTOS.nets },
        { when: "Days 2 to 4", title: "Your three health days", text: "Samples at your hotel, one visit to the MediVision centre, then your results with a doctor.", photo: PHOTOS.palms },
        { when: "Day 5", title: "Old Kochi and Muziris", text: "Mattancherry's spice streets in the morning, the old port of Muziris in the afternoon.", photo: PHOTOS.kochi },
        { when: "Day 6", title: "Onto the backwaters", text: "A night on a houseboat, watching the water go by.", photo: PHOTOS.river },
        { when: "Day 7", title: "Home", text: "Back to Kochi for your flight, with your reports in hand.", photo: PHOTOS.prow },
      ],
    },
    {
      title: "Ayurveda and the hills",
      days: [
        { when: "Days 1 and 2", title: "Arrive and rest", text: "Two slow days in Kochi before anything else.", photo: PHOTOS.lake },
        { when: "Days 3 to 5", title: "Your three health days", text: "Tests, scans and your results consultation at MediVision.", photo: PHOTOS.palms },
        { when: "Days 6 and 7", title: "An Ayurveda centre", text: "A consultation and daily treatments, with time to do very little.", photo: PHOTOS.dhara },
        { when: "Days 8 and 9", title: "Up to the tea hills", text: "Cool air and walks between the tea gardens of Munnar.", photo: PHOTOS.tea },
      ],
    },
  ],
};

export const HOW_IT_WORKS_PAGE = {
  title: "How it works",
  intro: "From a first conversation to your results at home, one person looks after you. Here is what happens at each step: what you do, and what we do.",
  steps: [
    {
      you: "Tell us roughly when you might travel, what you would like from the week and anything that worries you.",
      we: "Listen, answer your questions about the health check and Kerala, and explain how we work.",
      get: "A clear idea of whether this suits you. There is no obligation.",
    },
    {
      you: "Fill in MediVision's short health questionnaire. It goes to MediVision, not to us.",
      we: "Place your three health days in your trip and plan the rest of the week with you, on your private trip page.",
      get: "Your own trip page, on a computer, tablet or phone.",
    },
    {
      you: "Change what you like and ask anything. When you are happy, confirm.",
      we: "Book your hotel collection, your centre visit and everything else once you have confirmed.",
      get: "Confirmed bookings, all in one place.",
    },
    {
      you: "Travel, rest and enjoy Kerala at your own pace.",
      we: "Stay your one point of contact while you are there.",
      get: "Your reports and the doctor's summary, given to you directly by MediVision.",
    },
  ],
  tripPage: [
    { title: "Your week, day by day", text: "Your health days, your stays and outings, with times and places." },
    { title: "Your health days explained", text: "When to fast, when you are collected and where the centre is." },
    { title: "A line to your coordinator", text: "Ask a question or ask for a change, and a person answers." },
  ],
  weDont: [
    "Give medical advice, diagnose or recommend treatment: that is for MediVision's doctors",
    "Hold your medical records or see your questionnaire answers",
    "Book anything before you have confirmed",
  ],
  faq: ["How do I pay?", "Who gives me my results?", "Is the first conversation really free?"],
};

export const IS_IT_SAFE_PAGE = {
  title: "Is it safe?",
  intro: "A health check abroad should be as careful as one at home. Here is who does what, how the lab is accredited, and what we check before we suggest anyone.",
  vetting: [
    { title: "Licence and registration", text: "Every provider is licensed to operate in India." },
    { title: "Who you will meet", text: "We know the people behind each service and what they are qualified to do." },
    { title: "A visit in person", text: "Someone from our team has been there and seen how it works." },
    { title: "Clear terms in writing", text: "What is included, before we put anything in front of you." },
    { title: "What travellers tell us", text: "We ask every traveller about every provider, and act on what we hear." },
  ],
  nabl: {
    title: "What NABL accreditation means",
    points: [
      "ISO 15189 is the international standard for medical laboratories.",
      "In India, NABL accredits laboratories to it. In the UK, UKAS accredits laboratories to it, including NHS hospital laboratories.",
      "NABL and UKAS are both part of the international agreement that treats each other's accredited results as technically equivalent.",
    ],
    links: [
      { label: "NABL", href: "https://nabl-india.org" },
      { label: "UKAS", href: "https://www.ukas.com" },
    ],
  },
  roles: {
    we: ["Plan your week and every booking", "Check providers before we suggest them", "Look after you while you travel"],
    medivision: ["Carry out every test", "Give all medical advice", "Give you your reports and the doctor's summary directly"],
  },
  beforeYouGo: [
    { title: "Talk to your own doctor", text: "About travelling, and about the health check." },
    { title: "Take out travel insurance", text: "One that covers medical care abroad." },
    { title: "Check official travel advice", text: "The Foreign Office (FCDO) travel advice for India." },
    { title: "Bring your lists", text: "Your medicines and any recent reports the MediVision doctor should see." },
  ],
  ifSomethingGoesWrong: [
    { title: "One person to call", text: "Your coordinator is your first point of contact throughout your trip." },
    { title: "Help on the ground", text: "We help you change plans or rearrange your days." },
    { title: "Tell us", text: "If something was not right, we follow it up and use what we learn." },
  ],
  faq: ["Are you a hospital or clinic?", "Is Kerala safe to travel to?", "What happens if something goes wrong?"],
};

export const WHY_KERALA_PAGE = {
  title: "Why Kerala",
  intro: "A green strip of south-west India between the Western Ghats and the Arabian Sea, with an NABL-accredited lab in Kochi and some of India's best-loved places to travel.",
  healthCheck: [
    {
      title: "A fuller check than home offers",
      text: "The free NHS Health Check is a short, heart-focused review every five years for people aged 40 to 74. A fuller private assessment at Bupa costs £929 to £1,199.",
      sources: [
        { label: "NHS Health Check", href: "https://www.nhs.uk/conditions/nhs-health-check/" },
        { label: "Bupa health assessments", href: "https://www.bupa.co.uk/health/health-assessments" },
      ],
    },
    { title: "An NABL-accredited laboratory", text: "MediVision's laboratory in Kochi is accredited to ISO 15189, the international standard for medical laboratories." },
    { title: "English spoken", text: "Your reports, your results consultation and your doctor's summary are all in English." },
  ],
  seasons: [
    { months: "December to February", text: "Dry days and cooler nights in the hills. The busiest time to visit." },
    { months: "March to May", text: "Hot and humid before the rains arrive." },
    { months: "June to September", text: "The south-west monsoon: heavy rain and very green landscapes. Quieter, and traditionally a season for Ayurveda." },
    { months: "October and November", text: "The north-east monsoon brings shorter showers as the heat eases." },
  ],
  travel: [
    { title: "Airports", text: "Kochi (COK) and Thiruvananthapuram (TRV) are Kerala's main international airports." },
    { title: "Flights", text: "From the UK most routes have one stop, often in the Gulf. Plan on most of a day of travel." },
    { title: "Time difference", text: "India is 5½ hours ahead of the UK in winter, and 4½ hours ahead in summer." },
  ],
};

export const ABOUT_PAGE = {
  title: "About Aal Care",
  intro: "A Kochi-based concierge for preventive health checks, and the week around them.",
  whatWeAre:
    "We arrange the Aal Care Preventive Health Check at MediVision in Kochi, and build a week in Kerala around it: your stay, your transfers, and the history and culture you would like to see. We are a concierge, not a clinic. MediVision carries out the tests and gives the medical advice.",
  name: "Aalmaram is Malayalam for the banyan, the tree a village gathers under. It lives for centuries, puts down new roots from its branches and gives shelter to everyone beneath it: long life, shelter and staying rooted.",
  partner: "MediVision is a Kerala diagnostic group. Its laboratory in Kochi is NABL-accredited: accredited to ISO 15189, the international standard for medical laboratories.",
};

export const AGENCIES_PAGE = {
  title: "For travel agencies",
  intro: `Offer your clients the ${PACKAGE_NAME}, under your own brand or co-branded, with someone reliable on the ground in Kerala.`,
  description:
    "Your client flies to Kochi. Over three days we take care of their health check and a consultation with a MediVision doctor. For the rest of the week, they dive into Kerala's vast and diverse history and culture: an Ayurveda centre, a backwater stay, the old port of Muziris. You see every booking as it happens.",
  whatYouGet: [
    { title: "The package", text: "A ready-made preventive health check at MediVision, with every test, where it happens and how, set out in full." },
    { title: "The portal", text: "You build the rest of the trip around the health days, from our vetted list or your own suppliers, and see every booking live." },
    { title: "Our team on the ground", text: "A named case manager for each traveller, and one contact for you throughout." },
  ],
  whyUs: [
    { title: "A real clinical partner", text: "MediVision, with an NABL-accredited laboratory. Not a referral list." },
    { title: "You see everything", text: "Every price and every booking, as it happens." },
    { title: "Your client relationship stays yours", text: "We don't hold medical records. We only contact your clients to run their trip." },
    { title: "We're in Kerala", text: "Based in Kochi, with a case manager for every traveller." },
  ],
  steps: [
    { title: "Getting started", text: "A short call, a simple agreement and a portal login." },
    { title: "The package", text: "See our health check in full: which tests, where and how." },
    { title: "Build the trip", text: "Add stays, transfers, culture and wellness around the health days. The system helps draft it, and you approve it." },
    { title: "Send it to your client", text: "Under your own brand or co-branded, at the price you set." },
    { title: "Follow it live", text: "Every booking and every step of the trip, with one contact on our side." },
  ],
  questions: [
    { q: "Who carries the risk?", claim: "whoCarriesRisk" },
    { q: "Do you sell direct too?", claim: "sellDirectToo" },
    { q: "What if my client gets a result that needs attention?", claim: "seriousFindings" },
    { q: "Which visa do they need?", claim: "visa" },
    { q: "What are your trade terms?", claim: "tradeTerms" },
  ] as const,
  sampleReportPack: "Ask us for a sample report pack: an anonymised example of what a traveller takes home.",
};
