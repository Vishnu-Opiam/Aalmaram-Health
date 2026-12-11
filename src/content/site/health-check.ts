/**
 * The Aal Care Preventive Health Check, in plain language, from the package
 * document of 10 Dec 2026 (inputs/aal-care/aal-care-preventive-health-check.md).
 * AC2 moves this into the database; until then this file is the one source the
 * site reads.
 *
 * Wording rules: no age label for the package ("aged 50 and over" only for a
 * test rule); the whole package is not called "guideline-based" (open point 2),
 * only the essential and age-based tests follow UK screening practice.
 */

export const ESSENTIAL_TESTS = [
  { name: "Blood pressure", tells: "The main risk factor for heart attack and stroke" },
  { name: "Fasting blood sugar and HbA1c", tells: "Whether you have, or are heading towards, diabetes" },
  { name: "Cholesterol (lipid profile)", tells: "Heart and circulation risk" },
  { name: "10-year heart risk score", tells: "Your chance of heart disease, worked out by the doctor from your results" },
  { name: "Height, weight and BMI", tells: "Weight-related health risk" },
  { name: "Kidney function", tells: "How well your kidneys are working" },
  { name: "Liver function", tells: "How well your liver is working" },
  { name: "FIT stool test", tells: "Early signs of bowel cancer" },
];

export const TESTS_BY_AGE_AND_SEX = [
  { name: "PSA blood test", forWhom: "Men aged 50 and over, after a talk with the doctor" },
  { name: "HPV test or smear test", forWhom: "Women up to 64" },
  { name: "Mammogram", forWhom: "Women aged 50 to 71" },
  { name: "Bone density scan (DEXA)", forWhom: "Women aged 65 and over, or younger women at higher risk" },
  { name: "Abdominal aortic ultrasound", forWhom: "Men aged 65 and over" },
  { name: "Low-dose CT scan of the chest", forWhom: "Current or former heavy smokers" },
];

export const SUPPORTING_TESTS = [
  { area: "Blood", tests: "Full blood count, thyroid, vitamin D, vitamin B12, folic acid, ferritin and iron, uric acid, calcium, CRP, homocysteine, lipoprotein(a)" },
  { area: "Urine and gut", tests: "Urine test, urine microalbumin, H. pylori stool test" },
  { area: "Heart", tests: "ECG, 2D echo, carotid Doppler; a treadmill test if the doctor advises" },
  { area: "Lungs", tests: "Lung function test, chest X-ray" },
  { area: "Senses", tests: "Eye check, hearing test" },
  { area: "Scans", tests: "Abdominal and pelvic ultrasound" },
];

/** Three short lines for the homepage, each pointing to the full lists. */
export const AT_A_GLANCE = [
  { title: "Essential tests", text: "The same for everyone: blood pressure, blood sugar, cholesterol, kidneys, liver, a bowel cancer screen and your 10-year heart risk." },
  { title: "Tests for your age and sex", text: "Added from a short questionnaire before you travel, such as a mammogram or a PSA test." },
  { title: "Supporting tests", text: "For a fuller picture: blood counts and vitamins, heart and lung checks, eyes, hearing and an ultrasound scan." },
];

export const HOW_TESTS_HAPPEN = [
  {
    where: "In your hotel room, about 7am",
    what: "One blood draw covers every blood test. Urine and stool samples are collected in containers given to you the day before.",
    time: "About 15 minutes",
    prep: "No food for 8 to 12 hours before. Water is fine.",
  },
  {
    where: "At the MediVision centre: quick checks",
    what: "Blood pressure, BMI, ECG, lung function, eye check, hearing test and chest X-ray.",
    time: "5 to 20 minutes each",
    prep: "Nothing to prepare.",
  },
  {
    where: "At the MediVision centre: scans and examinations",
    what: "Ultrasound, 2D echo and carotid Doppler, plus a mammogram, smear test, DEXA or CT scan where they apply to you.",
    time: "15 to 30 minutes each",
    prep: "The abdominal ultrasound needs you to have fasted, so it follows the blood draw the same morning.",
  },
];

/** A sample timetable. Typical times, confirmed with MediVision for each traveller. */
export const HEALTH_DAYS = [
  {
    day: "Health day 1",
    title: "Samples and scans",
    items: [
      { time: "7:00", text: "Blood draw and samples in your hotel room" },
      { time: "8:30", text: "To the MediVision centre: ultrasound first, then scans and quick checks" },
      { time: "12:00", text: "Back to your hotel. The afternoon is yours" },
    ],
  },
  {
    day: "Health day 2",
    title: "Further tests, only if advised",
    items: [
      { time: "Morning", text: "A treadmill test, DEXA or CT scan, if the doctor advises one" },
      { time: "Otherwise", text: "A free day" },
    ],
  },
  {
    day: "Health day 3",
    title: "Your results, with a doctor",
    items: [
      { time: "10:00", text: "Your results consultation with a MediVision doctor" },
      { time: "After", text: "Time for a repeat test or a specialist visit, if anything needs a closer look" },
    ],
  },
];

export const OPTIONAL_CONSULTATIONS = [
  { title: "Heart", text: "A consultation with a cardiologist." },
  { title: "Joints", text: "A consultation with an orthopaedic doctor." },
  { title: "Dental", text: "A dental check-up and consultation." },
  { title: "Eyes", text: "A consultation with an eye doctor." },
];

export const HEALTH_QUESTIONS = [
  {
    q: "Do I need to fast?",
    a: "Yes, on the morning of health day 1: nothing to eat for 8 to 12 hours before the blood draw. Water is fine. You can eat once the ultrasound is done.",
  },
  {
    q: "What is the health questionnaire?",
    a: "A short questionnaire before you travel, about your age, your health and your family history. MediVision collects it and keeps it. Their doctor uses it to approve your final list of tests. We never see your answers.",
  },
  {
    q: "Are the health days the first three days of my trip?",
    a: "Not necessarily. Tests are never done straight after a long flight, so you arrive and rest first. The three health days can fall anywhere in your week.",
  },
  {
    q: "Does this replace my GP?",
    a: "No. Your GP stays your doctor at home. The health check gives you a thorough picture and a clear summary to share with them.",
  },
  {
    q: "If my results are healthy, does that mean I am fine?",
    a: "Results in the healthy range mean the main risks are low. They do not rule out every condition, and no health check can.",
  },
];
