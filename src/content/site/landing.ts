/**
 * Homepage copy: "from the hills to the sea" (docs/website/landing/02).
 * Headlines are authored as lines so they can rise from masks without
 * runtime text splitting. Factual and health sentences come from `claim()`.
 */
import type { ClaimId } from "@/content/claims";

export const LANDING = {
  metaTitle: "A week in Kerala, a clearer picture of your health",
  metaDescription:
    "A thorough preventive health check at MediVision in Kochi takes three days. Kerala takes the rest. Aal Care is a concierge, not a clinic.",

  hills: {
    time: "06:10",
    eyebrow: "Aal Care · Kochi, Kerala",
    title: ["A week in Kerala.", "A clearer picture", "of your health."],
    lead: "A thorough preventive health check at MediVision in Kochi takes three days. Kerala takes the rest. We are a concierge, not a clinic.",
  },
  falls: {
    time: "08:00",
    title: ["Where the", "rivers begin."],
    lead: "Forest, spice and falling water: the morning of the journey west.",
    claim: "riversWest" satisfies ClaimId,
  },
  backwaters: {
    time: "10:30",
    title: ["Then everything", "slows down."],
    lead: "Still water, palm-lined banks and paddy fields, travelled by boat.",
    claim: "kuttanadBelowSea" satisfies ClaimId,
  },
  port: {
    time: "13:00",
    title: ["And the river", "reaches the sea."],
    claim: "tradingCoast" satisfies ClaimId,
    // Captions name what each painting shows; the history they stand for is the claim above.
    ships: ["A Roman merchant ship", "An Arab dhow", "A Chinese junk", "A Portuguese carrack", "A Dutch East Indiaman"],
    close: "Today it is Kochi, Kerala's port city, and the place your health check happens.",
  },
  aalmaram: {
    time: "15:00",
    eyebrow: "Why “Aal Care”",
    title: ["Aalmaram is Malayalam", "for the banyan."],
    lead: "The tree a village gathers under: long life, shelter and staying rooted. A banyan stands on many roots. So does your week.",
  },
  threeDays: {
    title: ["Seven days in Kerala,", "three of them for your health."],
    stops: [
      {
        label: "Health day 1",
        moments: [
          { at: "07:00", text: "At your hotel. A nurse takes a single blood sample in your room, about fifteen minutes, and collects the samples from containers given to you the evening before. Then breakfast, unhurried." },
          { at: "09:00", text: "Your driver takes you to MediVision for scans and checks, about three hours, all in one centre." },
          { at: "By lunchtime", text: "Done. The afternoon is yours." },
        ],
      },
      { label: "Health day 2", moments: [{ at: "If advised", text: "Further tests only if the doctor advises. Otherwise, a free day." }] },
      {
        label: "Health day 3",
        moments: [
          {
            at: "Your results",
            text: "A MediVision doctor goes through every result with you in person, with time for a repeat test or a specialist visit before you fly home if anything needs a closer look.",
          },
        ],
        claim: "resultsDirect" satisfies ClaimId,
      },
    ],
    testedTitle: "What's tested",
    barCaption: "The three health days can fall anywhere in your week, never straight after a long flight.",
  },
  takeHome: {
    title: ["Home, reports in hand."],
    lead: "Every report and the doctor's summary in English, given to you directly by MediVision, with when each test is next due.",
    honestTitle: "Honest answers, before you decide.",
    attention: { q: "A result needs attention?", after: "There is time for a repeat test or a specialist visit before you fly home." },
    followUp: { q: "Follow-up at home?" },
    flight: { q: "A delayed flight?", a: "Your health days aren't fixed to the first days of the trip. We simply move them." },
    fitTitle: "Is this right for you?",
  },
  week: {
    time: "16:30",
    title: ["The health check takes three days.", "Kerala takes the rest."],
    stories: [
      { name: "Heritage", image: "10p", lines: ["Muziris heritage trail", "Fort Kochi and Mattancherry walk", "Kathakali evening", "Spice-route cooking class"] },
      { name: "Nature", image: "14", lines: ["A night on a backwater houseboat", "Munnar's tea hills", "A bird sanctuary at dawn"] },
      { name: "Fun", image: "15", lines: ["Beach days at Marari", "Kayaking the backwaters", "A Kochi food trail", "Antique shopping in Jew Town"] },
      // Refresh waits on its lines from Nivedith (checklist B1); it stays out until they arrive.
      {
        name: "Ayurveda",
        image: "16",
        lines: ["A consultation with an Ayurvedic doctor", "Traditional oil massage", "Sunrise yoga", "Kerala vegetarian cooking"],
        note: "Three days is a first taste. Full traditional programmes run longer.",
      },
    ],
    link: "See how a week can look",
  },
  coast: {
    time: "18:00",
    title: ["A week of memories,", "and a reason to come back", "next year."],
  },
  artForms: {
    time: "19:30",
    title: ["After dark,", "Kerala performs."],
    lead: "Three of Kerala's oldest arts, a short drive from where you stay. We can put any of them into your week.",
    forms: [
      {
        name: "Kathakali",
        text: "Dance-drama told through painted faces, eyes and hands, to the beat of the chenda. Watch the make-up go on before the show in Fort Kochi.",
        where: "Small theatres in Fort Kochi",
        allow: "About two hours, with the make-up",
      },
      {
        name: "Kalaripayattu",
        text: "Kerala's martial art, trained in a pit of red earth: kicks, leaps and stick work, close enough to hear the breath.",
        where: "A kalari, the training hall, near Kochi",
        allow: "About an hour, early morning or evening",
      },
      {
        name: "Mohiniyattam",
        text: "Kerala's classical dance, slow and swaying, like the backwaters. Danced in cream and gold, to a song in Malayalam.",
        where: "Fort Kochi stages and temple festivals",
        allow: "About an hour",
      },
    ],
  },
  agencies: {
    title: "For travel agencies.",
    line: "Offer this week to your clients, under your own brand or co-branded. We handle everything on the ground in Kerala, with one case manager for every trip.",
    link: "Working with travel agencies",
  },
  faq: { title: "Questions people ask", link: "Is it safe?" },
  lamplight: {
    time: "21:00",
    title: ["Come and sit with us", "for twenty minutes."],
    lead: "A free conversation with someone who knows the health check and Kerala. Tell us what you have in mind and ask anything.",
  },
  book: "Book a free conversation",
} as const;

/** The times of day in the left margin, in page order. */
export const TIMES = ["06:10", "08:00", "10:30", "13:00", "15:00", "16:30", "18:00", "19:30", "21:00"] as const;
