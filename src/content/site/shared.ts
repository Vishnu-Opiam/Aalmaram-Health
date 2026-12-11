/**
 * Copy used on more than one page of the public site. Factual and health
 * claims are not written here: they come from `claim()` (src/content/claims.ts).
 */
import { claim } from "@/content/claims";

/**
 * The coordinator shown beside every "Book a free conversation" (Brief §4 "A real
 * face"): first name and photo only. Both wait on Nivedith (assets list, Brief §10);
 * until then the cue shows the line alone, never a stock face.
 */
export const COORDINATOR: { firstName: string | null; photoUrl: string | null } = { firstName: null, photoUrl: null };

export const CONVERSATION_LINE = "Free · 20 minutes · no obligation";

/**
 * Company details for the About page and the footer (registered name, number,
 * address). Null until Nivedith supplies them; nothing is shown meanwhile.
 */
export const COMPANY: { registeredName: string; registrationNumber: string; address: string } | null = null;

export const STEPS = [
  { verb: "Talk", title: "A free conversation with a person", text: "Tell us what you are looking for and ask anything. There is no obligation." },
  { verb: "Plan", title: "We plan your week", text: "Your three health days at MediVision, and the rest of the week in Kerala, on your private trip page." },
  { verb: "Decide", title: "You shape it and confirm", text: "Change what you like and see your plan in one place. Nothing is booked until you confirm." },
  { verb: "Travel", title: "Travel, then take it home", text: "We look after you in Kerala. MediVision gives you your results and the doctor's summary directly." },
];

/** Places that slide past between sections. */
export const PLACE_NAMES = ["Kochi", "Muziris", "Alappuzha", "Kumarakom", "Munnar", "Thekkady", "Varkala", "Kovalam"];

export const RIGHT_FOR_YOU = {
  suits: [
    "You are well, and you want a thorough check of how healthy you are",
    "You would like a doctor to explain your results to you",
    "You would like one person to arrange everything",
    "You would enjoy a week in Kerala around it",
  ],
  notFor: [
    "Urgent problems or symptoms you are worried about: please see your own doctor or local services",
    "Treatment or procedures: the health check is tests and a consultation",
    "If your doctor advises against long-haul travel",
  ],
};

export const FAQ: { q: string; a: string }[] = [
  { q: "Are you a hospital or clinic?", a: "No. We are a concierge. MediVision carries out the tests and gives the medical advice; we arrange everything else." },
  { q: "Is the first conversation really free?", a: "Yes. It is about 20 minutes with a person on our team, with no obligation." },
  { q: "Who gives me my results?", a: "MediVision gives you every report and the doctor's summary directly, in English, in your results consultation on health day 3." },
  { q: "Can my GP use the results?", a: claim("resultsGpCanUse") ?? "" },
  { q: "How long does the health check take?", a: "Three days of your trip. For the rest of the week, you discover Kerala's history and culture." },
  { q: "How do I pay?", a: "We explain how payment works on your free conversation. Nothing is booked until you have confirmed your plan." },
  { q: "Is Kerala safe to travel to?", a: "Kerala is one of India's most visited regions. Before you go, check the Foreign Office (FCDO) travel advice for India." },
  { q: "What happens if something goes wrong?", a: "Your coordinator is your one point of contact throughout your trip and helps you change plans. Medical decisions stay with MediVision's doctors. We recommend travel insurance that covers medical care abroad." },
];

/** FAQ entries by question, so a page can show the ones that belong to it. */
export const faqFor = (questions: string[]) => FAQ.filter((item) => questions.includes(item.q));

/** UK first (Brief §6 "Book a free conversation"). */
export const COUNTRIES = ["United Kingdom", "Ireland", "Austria", "Slovenia", "Germany", "Netherlands", "Another country"];

export const NEXT_STEPS = [
  { title: "We get in touch", text: "Your coordinator emails you to agree a time that suits you." },
  { title: "A relaxed conversation", text: "By phone or video, about 20 minutes. Tell us what you have in mind and ask anything." },
  { title: "Only if you want to", text: "If it suits you, we plan your week on your private trip page. There is no obligation." },
];
