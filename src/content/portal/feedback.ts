/**
 * Fixed wording for the traveller's feedback and Today pages (AC8.2, AC8.5).
 * The consent lines are what travellers agree to: change them only together
 * with FEEDBACK_CONSENT_VERSION (src/domain/trips/after-trip.ts).
 * No medical claims: checked by `findMedicalClaims` and the copy guard.
 */
export const FEEDBACK_COPY = {
  title: "How was your trip?",
  lead: "Tell us how it went. Your answers help us look after the next traveller better.",
  notYet: "You can tell us how it went from the last day of your trip.",
  scoreLabel: "Overall, how was your trip?",
  scoreHint: "1 is poor, 5 is excellent.",
  commentLabel: "In your own words",
  commentHint: "What worked, and what we could do better. Please leave out anything about your health or your results.",
  gpLabel: "If you have seen your GP since, how did they respond to your reports? (optional)",
  gpHint: "Only if you are happy to share it. We keep this to ourselves and never publish it.",
  consentTitle: "What we may share",
  consentLead: "Each of these is your choice, and you can change your mind here at any time.",
  quoteConsent: "You may quote my words on your website, with my first name and town.",
  photoConsent: "You may use the photos I add below on your website, next to my words.",
  gpConsent: "You may quote what I said about my GP, without my name, when you talk to travel agencies.",
  saved: "Thank you. Your feedback is saved.",
  photosTitle: "Your photos (optional)",
  photosLead: "Up to three photos of your trip. Please no photos of medical tests, reports or other people without their agreement.",
  photosNeedConsent: "Tick the photo consent above and save before adding photos.",
  nextTripTitle: "Thinking about another trip?",
  nextTripDirect: "Let us know and someone from the team will be in touch.",
  nextTripAgency: (agency: string) => `${agency} plans your trips. We will let them know you are interested.`,
  nextTripSent: "Thank you. We have passed it on.",
} as const;

export const TODAY_COPY = {
  title: "Today",
  nothing: "Nothing is planned today. Rest, explore at your own pace, or ask us for ideas.",
  notTravelling: "Your Today page fills in once your trip begins.",
  pickup: "Pickup",
  tomorrow: "First thing tomorrow",
  whoToCall: "Who to call",
  callNote: "For anything about your trip today. For anything about your health, contact MediVision directly.",
} as const;
