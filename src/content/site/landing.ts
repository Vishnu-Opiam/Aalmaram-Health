/**
 * Homepage copy (Brief §6 Home): every scene says what the week is and what we do in it.
 * Headlines are authored as lines so they can rise from masks without
 * runtime text splitting. Factual and health sentences come from `claim()`.
 */
import type { ClaimId } from "@/content/claims";

export const LANDING = {
  metaTitle: "A week in Kerala, a clearer picture of your health",
  metaDescription:
    "A thorough preventive health check at MediVision in Kochi takes three days. Kerala takes the rest. Aal Care is a concierge, not a clinic.",

  hero: {
    eyebrow: "Aal Care · Kochi, Kerala",
    title: ["A thorough health check", "in Kerala, inside a week", "worth taking."],
    lead: "Three days with MediVision in Kochi for your health, the rest of the week in Kerala. We are a concierge, not a clinic: we arrange everything around the tests.",
    facts: ["7 days in Kerala", "3 health days with MediVision, Kochi", "One coordinator, from landing to leaving"],
  },
  howItWorks: {
    eyebrow: "How it works",
    title: ["Tell us what you want.", "We carry the rest."],
    wake: "Your week: three days for health, four for Kerala.",
  },
  healthDays: {
    eyebrow: "The health days",
    title: ["Three mornings,", "then the day is yours."],
    shots: [
      { at: "The evening before", text: "Dinner on the roof and an early night. MediVision's sample containers and notes are waiting in your room." },
      { at: "07:00", text: "A nurse comes to your hotel room for a single blood sample, about fifteen minutes. Then breakfast, unhurried." },
      { at: "09:00", text: "Your driver is at the door. MediVision's scans and checks take about three hours, all in one centre." },
      { at: "By lunchtime", text: "Done. The afternoon is yours. Day two holds further tests only if the doctor advises; otherwise it is a free day." },
      { at: "Health day 3", text: "A MediVision doctor goes through every result with you in person, with time for a repeat test or a specialist visit before you fly home if anything needs a closer look." },
    ],
    claim: "resultsDirect" satisfies ClaimId,
  },
  banyan: {
    eyebrow: "Why “Aal Care”",
    lead: "Aalmaram is Malayalam for the banyan: one tree, standing on many roots. Every part of your week is one of ours.",
    roots: ["Your hotel, chosen and checked", "Your driver, every day", "Your guides and evenings out", "Your coordinator, one person to call"],
    trunk: "MediVision's doctors",
  },
  threeDays: {
    title: ["What's tested,", "and what it costs."],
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
    title: ["Three days for your health.", "Kerala fills the rest."],
    lead: "Pick what the other four days hold. We book it around your health days.",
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
  artForms: {
    title: ["Evenings we can", "add to your week."],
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
    title: ["Sell this week", "as your own."],
    line: "Offer this week to your clients, under your own brand or co-branded. We handle everything on the ground in Kerala, with one case manager for every trip.",
    link: "Working with travel agencies",
  },
  faq: { title: "Questions people ask", link: "Is it safe?" },
  lamplight: {
    title: ["Come and sit with us", "for twenty minutes."],
    lead: "A free conversation with someone who knows the health check and Kerala. Tell us what you have in mind and ask anything.",
  },
  book: "Book a free conversation",
  /**
   * The "Next year" scroll story (docs/website/landing/12): one traveller's week, from
   * the check-up she keeps postponing to the folder on her kitchen table.
   */
  story: {
    nextYear: {
      months: ["March", "June", "September", "December"],
      note: "Health check",
      later: "next year",
      postponed: ["Every year, the check-up", "moves to next year."],
      whatIf: ["What if it took one week,", "and the week was Kerala?"],
    },
    pieces: {
      title: ["Planning it alone", "looks like this."],
      questions: [
        "Who checked this clinic?",
        "Is the hotel near it?",
        "Who meets you at the airport?",
        "Which day is which test?",
        "Who explains the results?",
        "Who do you call if something changes?",
      ],
      end: ["Six bookings,", "and nobody holding them together."],
      // What the laptop and phone on the table show: invented, unbranded pages.
      laptop: {
        search: "Kochi · 6 nights · 1 adult",
        results: [
          { name: "Harbourside Residency", area: "Fort Kochi · 3.1 km from centre", score: "8.6", price: "₹7,480", note: "Only 2 rooms left" },
          { name: "Lotus Garden Stay", area: "Ernakulam · 0.8 km from centre", score: "7.9", price: "₹5,120", note: "Free cancellation" },
          { name: "Backwater Heritage Villa", area: "Kumbalam · 9.4 km from centre", score: "9.1", price: "₹11,900", note: "Booked 14 times today" },
        ],
      },
      phone: {
        search: "safe place to stay in Kochi alone",
        results: [
          "Is Kochi safe for women travelling solo?",
          "Best areas to stay in Kochi for first-timers",
          "Kochi hotels near MG Road: 212 reviews",
          "Which part of Kochi is quiet at night?",
        ],
      },
    },
    onePerson: {
      title: ["Say yes once.", "We book all of it."],
      lead: "Your coordinator turns every piece into one plan and stays your one call, from the first conversation to the flight home. Nothing is booked until you confirm.",
      card: "Your week in Kerala",
      cardNote: "Seven days, three of them for your health",
      // One line for each item on the desk, in the order of its questions. `item` names its cut-out (scripts/bake-ipad.mjs).
      plan: [
        { item: "clinic", title: "Your health check", text: "At MediVision, Kochi" },
        { item: "hotel", title: "Your hotel", text: "Six nights, chosen with you" },
        { item: "pickup", title: "Your airport pick-up", text: "Your driver, waiting at arrivals" },
        { item: "days", title: "Your health days", text: "Planned around your flights" },
        { item: "results", title: "Your results", text: "Explained by a MediVision doctor" },
        { item: "call", title: "Your coordinator", text: "One person to call" },
      ],
      confirm: "Confirm my week",
      confirmed: "Confirmed. We book everything now.",
    },
    arrival: {
      title: ["Sit back.", "It's all arranged."],
      waiting: ["Your car is waiting", "at the exit."],
      board: "Mrs A. Parker",
      notice: { title: "Ravi (demo) is outside arrivals", text: "Look for the white car by the exit. Your coordinator knows you’ve landed." },
    },
    mornings: {
      title: ["Three mornings.", "Then the day is yours."],
      days: [
        {
          label: "Health day 1",
          items: [
            { at: "07:00", text: "A nurse comes to your room for one blood sample, about fifteen minutes" },
            { at: "08:00", text: "Breakfast, unhurried" },
            { at: "09:00", text: "Your driver at the porch, then about three hours at MediVision" },
            { at: "12:30", text: "Done. The afternoon is yours" },
          ],
        },
        { label: "Health day 2", items: [{ at: "All day", text: "Further tests only if the doctor advises. Otherwise a free day" }] },
        { label: "Health day 3", items: [{ at: "10:00", text: "A MediVision doctor goes through every result with you, in person" }] },
      ],
    },
    roots: {
      lead: "Aalmaram is Malayalam for the banyan: one tree, standing on many roots. The roots are ours to put down. The trunk is MediVision's.",
      roots: ["Your hotel, chosen and checked", "Your driver, every day", "Your guides and evenings out", "Your coordinator, one person to call"],
      trunk: "MediVision's doctors",
    },
    home: {
      done: "Done",
      title: ["Next year", "is already sorted."],
      lead: "Every report and the doctor's summary come home with you. And when you want to come back, we already know you.",
    },
    sample: "Sample screen",
  },
} as const;
