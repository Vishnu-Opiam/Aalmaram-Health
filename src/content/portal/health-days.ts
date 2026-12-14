/**
 * Fixed wording on the traveller's Health days page (AC7.3). No medical claims:
 * checked by `findMedicalClaims` and the copy guard in unit tests.
 */
export const HEALTH_DAYS_COPY = {
  lead: "Your preventive health check at MediVision in Kochi, day by day: where to be, when, and how to prepare.",
  testsTitle: "The tests in your health check",
  testsNote: "This list is indicative. Your MediVision doctor confirms your final list.",
  testsGeneral: "Every traveller has the essential tests. Others depend on your age and sex, and some only if your doctor advises them.",
  forYouTitle: "Likely for you",
  ifAdvisedTitle: "Only if your doctor advises",
  preparationTitle: "How to prepare",
  fasting: "Nothing to eat for 8 to 12 hours before your first appointment on this day. Water is fine.",
  questionnaireTitle: "MediVision's questionnaire",
  questionnaireDone: "Complete. Thank you.",
  questionnaireToDo: "Still to do. MediVision asks every traveller to fill it in before the first health day. Your answers go to MediVision only.",
  takeHomeTitle: "What you take home",
  closerLookTitle: "If anything needs a closer look",
  reportsDirect: "Your medical reports come directly from MediVision.",
  noAdvice: "We arrange your days. MediVision's doctors decide on your tests and explain your results; we do not give medical advice.",
} as const;
