import type { PackageVariant, RuleSex, TestArea, TestPlace, TestTier } from "@prisma/client";

/**
 * The Aal Care Preventive Health Check as the package document of 10 Dec 2026
 * describes it (inputs/aal-care/aal-care-preventive-health-check.md).
 *
 * This is the seed for the database and the fallback the public site renders
 * when the database cannot be reached (prerender). Once seeded, staff edit the
 * package in /admin/health-check and this file is history.
 */

export type TestRuleSpec = {
  sex?: RuleSex;
  minAge?: number;
  maxAge?: number;
  historyFlag?: "HEAVY_SMOKER" | "HIGHER_RISK";
  note?: string;
};

export type TestSpec = {
  name: string;
  plainName: string;
  whatItTellsYou: string;
  tier: TestTier;
  area: TestArea;
  place: TestPlace;
  typicalMinutes?: number;
  preparation?: string;
  needsFasting?: boolean;
  doctorAdvisedOnly?: boolean;
  /** Any rule matching makes the test apply; none = everyone. */
  rules?: TestRuleSpec[];
  price?: {
    ukGbp?: number;
    ukSource?: { name: string; url: string };
    inr?: number;
    /** Counted in the document's comparison table (£2,560 / ₹27,473 core). */
    inComparison?: boolean;
  };
};

const BLUECREST = { name: "Bluecrest individual test prices", url: "https://www.bluecrestwellness.com/individual-test-prices" };
const HARLEY = { name: "Harley Health Centre", url: "https://harleyhealthcentre.com/blood-tests/full-blood-profile" };
const LML = { name: "London Medical Laboratory, Oxford", url: "https://www.patientaccess.com/provider/london-medical-laboratory-oxford/01ec85f4-4b42-48b5-88bc-4c747356feb5" };
const CORBY = { name: "Corby PMC", url: "https://corbypmc.com/?p=1875" };
const CLEVELAND_MAMMO = { name: "Cleveland Clinic London", url: "https://clevelandcliniclondon.uk/clinical-institutes/womens-health-services/private-mammogram" };
const CLEVELAND_CARDIAC = { name: "Cleveland Clinic London", url: "https://clevelandcliniclondon.uk/patients/payments/self-pay/cardiac" };
const HADLEY = { name: "Hadley Wood self-pay price list", url: "https://www.royalfreeprivatepatients.com/wp-content/uploads/HW-Self-Pay-UK-Core-Item-Prices-25-26.pdf" };
const LONDONSONO = { name: "London Private Ultrasound", url: "https://londonsono.com/vascular-3/" };
const LONDONSONO_AAA = { name: "London Private Ultrasound", url: "https://londonsono.com/private-carotid-stroke-health-check/" };
const CORA = { name: "Cora Health", url: "https://www.corahealth.co.uk/?p=5786" };
const TREATCOMPARE = { name: "TreatCompare", url: "https://www.treatcompare.com/private-scans/ultrasound-scan" };
const SCANCOM = { name: "Scan.com", url: "https://uk.scan.com/services/bone-density" };
const VISTA = { name: "Vista Health", url: "https://vista-health.co.uk/diagnostics/specialist-lung-health-assessment" };

const priced = (ukGbp: number, ukSource: { name: string; url: string }, inr: number) => ({ ukGbp, ukSource, inr, inComparison: true });

export const PACKAGE_DOCUMENT = {
  code: "ACPHC",
  name: "Aal Care Preventive Health Check",
  healthDays: 3,
  summary:
    "A thorough preventive health check carried out at MediVision in Kochi, an NABL-accredited diagnostic group. Every traveller gets the same essential tests; further tests are added by age, sex and history, and a MediVision doctor approves each traveller's final list.",
  /** Where MediVision's Indian prices come from. */
  partnerPriceSource: { url: "https://medivision.in/", listedAt: "2026-12-10" },
  /** £1 = ₹121, the rate the document converts at. */
  fx: { quote: "INR", rate: 121, source: "Pound Sterling Live, GBP/INR, 10 Dec 2026", takenAt: "2026-12-10" },
  /** The assumed international price is twice MediVision's Indian price. Never public. */
  assumedInternationalMultiplier: 2,
  /** Our fee per traveller: ASSUMED until Bibu's costs confirm it. */
  assumedFeeGbp: 500,
} as const;

export const PACKAGE_TESTS: TestSpec[] = [
  // ---- Essential: every traveller
  { name: "Blood pressure", plainName: "Blood pressure", whatItTellsYou: "The main risk factor for heart attack and stroke", tier: "ESSENTIAL", area: "MEASURE", place: "CENTRE_QUICK", typicalMinutes: 5 },
  { name: "Fasting blood sugar", plainName: "Fasting blood sugar", whatItTellsYou: "Whether you have, or are heading towards, diabetes", tier: "ESSENTIAL", area: "BLOOD", place: "HOTEL_COLLECTION", needsFasting: true, price: priced(29, CORBY, 50) },
  { name: "HbA1c", plainName: "HbA1c (average blood sugar)", whatItTellsYou: "Whether you have, or are heading towards, diabetes", tier: "ESSENTIAL", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 475) },
  { name: "Lipid profile", plainName: "Cholesterol (lipid profile)", whatItTellsYou: "Heart and circulation risk", tier: "ESSENTIAL", area: "BLOOD", place: "HOTEL_COLLECTION", needsFasting: true, price: priced(79, LML, 450) },
  { name: "10-year heart risk score", plainName: "10-year heart risk score", whatItTellsYou: "Your chance of heart disease, worked out by the doctor from your results", tier: "ESSENTIAL", area: "MEASURE", place: "CENTRE_QUICK" },
  { name: "Height, weight, BMI", plainName: "Height, weight and BMI", whatItTellsYou: "Weight-related health risk", tier: "ESSENTIAL", area: "MEASURE", place: "CENTRE_QUICK", typicalMinutes: 5 },
  { name: "Kidney function", plainName: "Kidney function", whatItTellsYou: "How well your kidneys are working", tier: "ESSENTIAL", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(75, HARLEY, 750) },
  { name: "Liver function", plainName: "Liver function", whatItTellsYou: "How well your liver is working", tier: "ESSENTIAL", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(75, HARLEY, 600) },
  { name: "FIT stool test", plainName: "FIT stool test", whatItTellsYou: "Early signs of bowel cancer", tier: "ESSENTIAL", area: "URINE_GUT", place: "HOTEL_COLLECTION", preparation: "A container is given to you the day before.", price: priced(75, BLUECREST, 5840) },

  // ---- Added by age, sex and history
  { name: "PSA", plainName: "PSA blood test", whatItTellsYou: "A marker for prostate problems, discussed with the doctor first", tier: "BY_AGE_SEX_HISTORY", area: "BLOOD", place: "HOTEL_COLLECTION", rules: [{ sex: "MALE", minAge: 50, note: "After a talk with the doctor" }], price: priced(85, BLUECREST, 618) },
  { name: "HPV test or Pap smear", plainName: "HPV test or smear test", whatItTellsYou: "Early signs of changes that can lead to cervical cancer", tier: "BY_AGE_SEX_HISTORY", area: "SCANS", place: "CENTRE_SCAN", typicalMinutes: 15, rules: [{ sex: "FEMALE", maxAge: 64 }], price: priced(85, BLUECREST, 3960) },
  { name: "Mammogram", plainName: "Mammogram", whatItTellsYou: "Early signs of breast cancer", tier: "BY_AGE_SEX_HISTORY", area: "SCANS", place: "CENTRE_SCAN", typicalMinutes: 20, rules: [{ sex: "FEMALE", minAge: 50, maxAge: 71 }], price: priced(220, CLEVELAND_MAMMO, 2150) },
  { name: "Bone density scan (DEXA)", plainName: "Bone density scan (DEXA)", whatItTellsYou: "Bone strength and the risk of fractures", tier: "BY_AGE_SEX_HISTORY", area: "SCANS", place: "CENTRE_SECOND_DAY", typicalMinutes: 20, rules: [{ sex: "FEMALE", minAge: 65 }, { sex: "FEMALE", historyFlag: "HIGHER_RISK", note: "Younger women at higher risk" }], price: { ukGbp: 125, ukSource: SCANCOM } },
  { name: "Abdominal aortic ultrasound", plainName: "Abdominal aortic ultrasound", whatItTellsYou: "Whether the main blood vessel in the tummy has widened", tier: "BY_AGE_SEX_HISTORY", area: "SCANS", place: "CENTRE_SCAN", typicalMinutes: 15, rules: [{ sex: "MALE", minAge: 65 }], price: { ukGbp: 219, ukSource: LONDONSONO_AAA } },
  { name: "Low-dose CT chest", plainName: "Low-dose CT scan of the chest", whatItTellsYou: "Early signs of lung cancer", tier: "BY_AGE_SEX_HISTORY", area: "SCANS", place: "CENTRE_SECOND_DAY", typicalMinutes: 20, rules: [{ historyFlag: "HEAVY_SMOKER", note: "Current or former heavy smokers" }], price: { ukGbp: 495, ukSource: VISTA } },

  // ---- Supporting: included as standard
  { name: "Full blood count", plainName: "Full blood count", whatItTellsYou: "Anaemia, infection and blood health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(85, BLUECREST, 360) },
  { name: "Thyroid profile", plainName: "Thyroid", whatItTellsYou: "How well your thyroid is working", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 540) },
  { name: "Vitamin D", plainName: "Vitamin D", whatItTellsYou: "Bone and muscle health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 1270) },
  { name: "Vitamin B12", plainName: "Vitamin B12", whatItTellsYou: "Energy, nerves and blood health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 1308) },
  { name: "Folic acid", plainName: "Folate", whatItTellsYou: "Blood health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 1310) },
  { name: "Ferritin", plainName: "Ferritin (iron stores)", whatItTellsYou: "How much iron your body has stored", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 650) },
  { name: "Iron", plainName: "Iron", whatItTellsYou: "Iron in your blood", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(39, CORBY, 540) },
  { name: "Uric acid", plainName: "Uric acid", whatItTellsYou: "Gout and kidney health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: { inr: 330 } },
  { name: "Calcium", plainName: "Calcium", whatItTellsYou: "Bone health and how your body balances calcium", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: { inr: 330 } },
  { name: "CRP", plainName: "CRP (inflammation)", whatItTellsYou: "Inflammation in the body", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(75, BLUECREST, 490) },
  { name: "Homocysteine", plainName: "Homocysteine", whatItTellsYou: "A marker linked to heart and circulation health", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(169, BLUECREST, 1215) },
  { name: "Lipoprotein(a)", plainName: "Lipoprotein(a)", whatItTellsYou: "An inherited cholesterol marker for heart risk", tier: "SUPPORTING", area: "BLOOD", place: "HOTEL_COLLECTION", price: priced(109, BLUECREST, 975) },
  { name: "Urine routine", plainName: "Urine test", whatItTellsYou: "Kidney health, infection and blood sugar in urine", tier: "SUPPORTING", area: "URINE_GUT", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 120) },
  { name: "Urine microalbumin", plainName: "Urine microalbumin", whatItTellsYou: "Early signs of kidney strain", tier: "SUPPORTING", area: "URINE_GUT", place: "HOTEL_COLLECTION", price: { inr: 696 } },
  { name: "H. pylori stool test", plainName: "H. pylori stool test", whatItTellsYou: "A stomach infection linked to ulcers", tier: "SUPPORTING", area: "URINE_GUT", place: "HOTEL_COLLECTION", price: priced(65, BLUECREST, 2455) },
  { name: "ECG", plainName: "ECG (heart tracing)", whatItTellsYou: "Your heart's rhythm", tier: "SUPPORTING", area: "HEART", place: "CENTRE_QUICK", typicalMinutes: 10, price: priced(60, BLUECREST, 250) },
  { name: "2D echo", plainName: "2D echo (heart scan)", whatItTellsYou: "How your heart's muscle and valves are working", tier: "SUPPORTING", area: "HEART", place: "CENTRE_SCAN", typicalMinutes: 30, price: priced(596, HADLEY, 2178) },
  { name: "Carotid Doppler", plainName: "Carotid Doppler", whatItTellsYou: "Blood flow in the neck arteries", tier: "SUPPORTING", area: "HEART", place: "CENTRE_SCAN", typicalMinutes: 20, price: priced(215, LONDONSONO, 3200) },
  { name: "Treadmill test (TMT)", plainName: "Treadmill test", whatItTellsYou: "How your heart copes with exercise", tier: "SUPPORTING", area: "HEART", place: "CENTRE_SECOND_DAY", typicalMinutes: 45, preparation: "Not on arrival day. Comfortable shoes.", doctorAdvisedOnly: true, price: { ukGbp: 510, ukSource: CLEVELAND_CARDIAC, inr: 3140 } },
  { name: "Lung function test", plainName: "Lung function test", whatItTellsYou: "How well your lungs move air", tier: "SUPPORTING", area: "LUNGS", place: "CENTRE_QUICK", typicalMinutes: 15, price: priced(40, BLUECREST, 525) },
  { name: "Chest X-ray", plainName: "Chest X-ray", whatItTellsYou: "Your lungs and heart outline", tier: "SUPPORTING", area: "LUNGS", place: "CENTRE_QUICK", typicalMinutes: 10, price: priced(100, CORA, 422) },
  { name: "Eye check", plainName: "Eye check", whatItTellsYou: "Your eyesight and eye pressure", tier: "SUPPORTING", area: "SENSES", place: "CENTRE_QUICK", typicalMinutes: 15, price: { inr: 304 } },
  { name: "Hearing test", plainName: "Hearing test", whatItTellsYou: "How well you hear", tier: "SUPPORTING", area: "SENSES", place: "CENTRE_QUICK", typicalMinutes: 15, price: { inr: 295 } },
  { name: "Abdominal ultrasound", plainName: "Abdominal ultrasound", whatItTellsYou: "Liver, gallbladder, kidneys and other organs", tier: "SUPPORTING", area: "SCANS", place: "CENTRE_SCAN", typicalMinutes: 20, needsFasting: true, preparation: "Needs fasting, so it follows the blood draw the same morning.", price: priced(219, TREATCOMPARE, 1500) },
  { name: "Pelvic ultrasound", plainName: "Pelvic ultrasound", whatItTellsYou: "The bladder and pelvic organs", tier: "SUPPORTING", area: "SCANS", place: "CENTRE_SCAN", typicalMinutes: 20, price: { ukGbp: 204, ukSource: TREATCOMPARE, inr: 1115 } },
];

/** `component` names the clinical partner's HEALTH_CHECK component the block books. */
export type HealthDayItem = { time: string; place: string; what: string; durationMinutes: number; fasting?: boolean; component: string };

/** The three health days' sample timetables (typical; confirmed with MediVision per traveller). */
export const HEALTH_DAY_TEMPLATES: { dayNumber: number; title: string; description: string; items: HealthDayItem[] }[] = [
  {
    dayNumber: 1,
    title: "Samples and scans",
    description: "Hotel blood and sample collection, then about 3 to 4 hours at the MediVision centre for scans and checks.",
    items: [
      { time: "07:00", place: "Your hotel room", what: "Blood draw and samples", durationMinutes: 15, fasting: true, component: "Health day 1: samples at your hotel" },
      { time: "08:30", place: "MediVision centre", what: "Ultrasound first, then scans and quick checks", durationMinutes: 210, fasting: true, component: "Health day 1: scans and checks" },
    ],
  },
  {
    dayNumber: 2,
    title: "Further tests, only if advised",
    description: "A treadmill test, DEXA or CT scan if the doctor advises one; otherwise a free day.",
    items: [{ time: "09:00", place: "MediVision centre", what: "Further tests, only if the doctor advises", durationMinutes: 90, component: "Health day 2: further tests if advised" }],
  },
  {
    dayNumber: 3,
    title: "Your results, with a doctor",
    description: "All results ready. A results consultation with a MediVision doctor, with time for a repeat test or specialist visit if anything needs a closer look.",
    items: [{ time: "10:00", place: "MediVision centre", what: "Results consultation with a MediVision doctor", durationMinutes: 60, component: "Health day 3: results consultation" }],
  },
];

export const PACKAGE_VARIANTS: PackageVariant[] = ["CORE", "MALE", "FEMALE"];

/** The document's published totals: pricing.ts must reproduce them (unit-tested). */
export const DOCUMENT_TOTALS = {
  ukGbp: { CORE: 2560, MALE: 2645, FEMALE: 2865 },
  partnerInr: { CORE: 27473, MALE: 28091, FEMALE: 33583 },
  assumedInternationalGbp: { CORE: 454, MALE: 464, FEMALE: 555 },
} as const;

/** The clinical partner's components the health days book, with their traveller-facing text. */
export const HEALTH_DAY_COMPONENTS: { name: string; durationMinutes: number; text: string }[] = [
  { name: "Health day 1: samples at your hotel", durationMinutes: 15, text: "A nurse takes one blood draw and collects your samples in your hotel room, about 7am. Nothing to eat for 8 to 12 hours before; water is fine." },
  { name: "Health day 1: scans and checks", durationMinutes: 210, text: "About three to four hours at the centre: ultrasound first, then scans and quick checks." },
  { name: "Health day 2: further tests if advised", durationMinutes: 90, text: "A treadmill test, DEXA or CT scan if the doctor advises one. Otherwise a free day." },
  { name: "Health day 3: results consultation", durationMinutes: 60, text: "Your results consultation with a MediVision doctor, with time for a repeat test or specialist visit if anything needs a closer look." },
];
