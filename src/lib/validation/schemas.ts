import { z } from "zod";
import { CALL_TIMES, CLIENT_VOLUMES } from "@/domain/site/talk";
import { safePortalReturn } from "@/domain/trips/return-to";

/**
 * Server-boundary validation.
 *
 * Every Server Action parses its raw FormData through one of these schemas
 * before touching the database. Client-side attributes (required, min, type)
 * exist only to make the form pleasant - they are never trusted.
 */

const trimmed = (max: number) => z.string().trim().max(max);
const requiredText = (label: string, max = 200) =>
  trimmed(max).min(1, `${label} is required.`);

const optionalText = (max = 2000) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v));

const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine(
    (v) => v === null || z.string().email().safeParse(v).success,
    "Enter a valid email address.",
  );

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine(
    (v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v),
    "Use the date picker to choose a valid date.",
  );

const recordStatus = z.enum(["ACTIVE", "INACTIVE"]);

/** A textarea with one entry per line, stored as a string array. */
const lineList = (maxItems = 30, maxLength = 300) =>
  z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    )
    .refine((list) => list.length <= maxItems, `Please keep this to ${maxItems} lines or fewer.`)
    .refine(
      (list) => list.every((line) => line.length <= maxLength),
      `Please keep each line under ${maxLength} characters.`,
    );

const optionalInt = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : Number(v)))
    .refine(
      (v) => v === null || (Number.isInteger(v) && v >= min && v <= max),
      `${label} must be a whole number between ${min} and ${max}.`,
    );

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine(
    (v) => v === null || /^https?:\/\/\S+$/i.test(v),
    "Enter a full web address starting with https://",
  );

// --- auth ------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

// --- vendor ----------------------------------------------------------------

export const vendorSchema = z.object({
  name: requiredText("Vendor name"),
  description: optionalText(4000),
  contactName: optionalText(200),
  email: optionalEmail,
  // The diagram makes phone mandatory; the column stays nullable for older rows.
  phone: requiredText("Phone", 50),
  hqLine: optionalText(300),
  hqCity: optionalText(120),
  hqPostcode: optionalText(20),
  hqCountry: optionalText(100),
  website: optionalUrl,
  socialLinks: lineList(10, 500).refine(
    (list) => list.every((url) => /^https?:\/\/\S+$/i.test(url)),
    "Each social link must be a full web address starting with https://",
  ),
  accreditations: lineList(),
  languages: lineList(20, 60),
  yearEstablished: optionalInt("Year established", 1800, 2100),
  staffCount: optionalInt("Staff count", 0, 1_000_000),
  equipment: lineList(),
  owners: lineList(10, 200),
  status: recordStatus.default("ACTIVE"),
  notes: optionalText(2000),
  bookingEmail: optionalEmail,
  cancellationTerms: optionalText(2000),
  freeCancellationHours: optionalInt("Free cancellation", 0, 8760),
  lateCancellationChargePercent: optionalInt("Late cancellation charge", 0, 100),
});

// --- branch / practitioner ---------------------------------------------------

export const branchSchema = z.object({
  vendorId: requiredText("Vendor"),
  name: requiredText("Branch name", 200),
  addressLine: optionalText(300),
  city: requiredText("City", 120),
  postcode: optionalText(20),
  country: requiredText("Country", 100),
  status: recordStatus.default("ACTIVE"),
});

export const practitionerSchema = z.object({
  vendorId: requiredText("Vendor"),
  name: requiredText("Name", 200),
  role: requiredText("Role", 120),
  qualifications: lineList(),
  achievements: lineList(),
  yearsOfExperience: optionalInt("Years of experience", 0, 80),
  languages: lineList(20, 60),
  status: recordStatus.default("ACTIVE"),
});

// --- module ----------------------------------------------------------------

export const moduleSchema = z.object({
  name: requiredText("Module name", 120),
  description: optionalText(1000),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: recordStatus.default("ACTIVE"),
});

// --- catalogue -------------------------------------------------------------

export const catalogueSchema = z.object({
  moduleId: requiredText("Parent module"),
  name: requiredText("Catalogue name", 120),
  description: optionalText(1000),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: recordStatus.default("ACTIVE"),
});

// --- component -------------------------------------------------------------

export const componentSchema = z.object({
  vendorId: requiredText("Vendor"),
  catalogueId: requiredText("Catalogue"),
  name: requiredText("Component name", 200),
  tags: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 20),
    ),
  price: z.coerce
    .number({ message: "Enter a price." })
    .min(0, "Price cannot be negative.")
    .max(1_000_000, "Price looks unrealistically high."),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .length(3, "Use a 3-letter currency code, for example EUR.")
    .default("EUR"),
  priceUnit: z.enum(["PER_PERSON", "FOR_TWO", "PER_GROUP"]).default("PER_PERSON"),
  // No PROCEDURE: consultations only (pivot rule). Mirrors the ComponentKind enum.
  kind: z
    .enum(["EXPERIENCE", "STAY", "TRANSFER", "WELLNESS", "CONSULTATION", "HEALTH_CHECK"], {
      message: "Choose what kind of component this is. Procedures and treatments cannot be added.",
    })
    .default("EXPERIENCE"),
  specialty: z
    .enum(["", "HEART", "JOINTS", "DENTAL", "EYES"])
    .optional()
    .transform((v) => (v ? v : null)),
  durationMinutes: z.coerce
    .number({ message: "Enter the duration in minutes." })
    .int("Enter whole minutes.")
    .min(5, "A component takes at least 5 minutes.")
    .max(24 * 60 * 14, "Durations over two weeks are not supported."),
  recoveryTimeMinutes: optionalInt("Recovery time", 0, 24 * 60 * 30),
  costStatus: z.enum(["ESTIMATED", "CONFIRMED", "ON_REQUEST"]).default("ESTIMATED"),
  clientFacingDescription: requiredText("Client-facing description", 4000),
  whatsIncluded: optionalText(4000),
  clientDeliverable: optionalText(2000),
  source: optionalText(500),
  sourceDate: optionalDate,
  status: recordStatus.default("ACTIVE"),
}).refine((c) => c.kind === "CONSULTATION" || c.specialty === null, {
  message: "Only a consultation has a specialty.",
  path: ["specialty"],
});

// --- client ----------------------------------------------------------------

export const clientSchema = z.object({
  name: requiredText("Client name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: optionalText(50),
  dateOfBirth: optionalDate,
  addressLine: optionalText(300),
  city: optionalText(120),
  postcode: optionalText(20),
  country: optionalText(100),
  status: z
    .enum(["LEAD", "INTAKE", "PLANNING", "PROPOSAL_SENT", "CONFIRMED", "ARCHIVED"])
    .default("LEAD"),
  relationshipManagerId: optionalText(60),
  generalPreferences: optionalText(2000),
  // Ownership (AC3): empty means a direct client.
  agencyId: optionalText(60),
  marketingOptIn: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});

// --- public site: free conversation request ---------------------------------

const ticked = z
  .string()
  .optional()
  .transform((v) => v === "on");

export const talkRequestSchema = z.object({
  name: requiredText("Your name", 120),
  email: z.string().trim().toLowerCase().email("Enter a valid email address, for example name@example.com."),
  phone: optionalText(50),
  country: z.string({ error: "Choose where you live." }).trim().min(1, "Choose where you live.").max(100),
  callTime: z.enum(CALL_TIMES, { error: "Choose when suits you." }),
  health: ticked,
  wellness: ticked,
  culture: ticked,
  message: optionalText(2000),
  consent: z.literal("on", { error: "Please tick this box so we may contact you." }),
  // Honeypot: hidden from people, filled in by bots.
  website: z.string().optional(),
});

// --- public site: agency partner request ----------------------------------------

const optionalWebAddress = z
  .string()
  .trim()
  .max(300)
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`))
  .refine((v) => v === null || z.string().url().safeParse(v).success, "Enter a web address, for example youragency.co.uk.");

export const agencyEnquirySchema = z.object({
  agencyName: requiredText("Agency name", 200),
  contactName: requiredText("Your name", 120),
  role: optionalText(120),
  email: z.string().trim().toLowerCase().email("Enter a valid work email address, for example name@youragency.co.uk."),
  phone: optionalText(50),
  website: optionalWebAddress,
  abtaNumber: optionalText(20),
  clientVolume: z.enum(CLIENT_VOLUMES, { error: "Choose roughly how many clients might be interested." }),
  message: optionalText(2000),
  consent: z.literal("on", { error: "Please tick this box so we may contact you." }),
  // Honeypot: hidden from people, filled in by bots. Named apart from the real `website` field.
  homepage: z.string().optional(),
});

// --- trip ------------------------------------------------------------------

const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `Choose the ${label}.`);

export const tripSchema = z
  .object({
    name: requiredText("Trip name", 200),
    startDate: requiredDate("start date"),
    endDate: requiredDate("end date"),
    travellers: z.coerce
      .number({ message: "Enter the number of travellers." })
      .int("Enter a whole number.")
      .min(1, "At least one traveller.")
      .max(20, "Groups over 20 are arranged by hand."),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "The end date must be on or after the start date.",
    path: ["endDate"],
  })
  .refine(
    (data) =>
      (Date.parse(data.endDate) - Date.parse(data.startDate)) / 86_400_000 < 60,
    { message: "Trips are planned up to 60 days.", path: ["endDate"] },
  );

export const tripCreateSchema = z.object({ clientId: requiredText("Client") }).and(tripSchema);

export const requirementsSchema = z.object({
  summary: requiredText("Summary", 4000),
  budgetAmount: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v))
    .refine(
      (v) => v === null || (!Number.isNaN(Number(v)) && Number(v) >= 0),
      "Enter a non-negative amount, or leave blank.",
    ),
  budgetCurrency: z
    .string()
    .trim()
    .toUpperCase()
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v))
    .refine((v) => v === null || /^[A-Z]{3}$/.test(v), "Use a 3-letter currency code."),
  pace: z
    .enum(["", "RELAXED", "BALANCED", "PACKED"])
    .optional()
    .transform((v) => (v ? v : null)),
  mustHaves: lineList(20, 200),
  avoid: lineList(20, 200),
});

export const conversationSchema = z.object({
  channel: z.enum(["AI_CHAT", "STAFF_CHAT", "CALL", "EMAIL", "WHATSAPP", "IN_PERSON"]),
  occurredAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Choose when the conversation happened."),
  transcript: requiredText("Transcript", 100_000),
  summary: optionalText(4000),
});

// --- itinerary blocks ------------------------------------------------------

const blockTime = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start time.");

/** Optional portal page to come back to; anything outside the allowlist is refused, not ignored. */
const portalReturnTo = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || safePortalReturn(v) !== null, "That page is not part of your trip portal.");

export const blockAddSchema = z.object({
  tripId: requiredText("Trip"),
  componentId: requiredText("Component"),
  branchId: optionalText(60),
  day: requiredDate("day"),
  time: blockTime,
  returnTo: portalReturnTo,
});

/** "Ask <coordinator> about this": ids only, each re-checked against the client's trip. */
export const personRequestSchema = z.object({
  tripId: requiredText("Trip"),
  componentId: optionalText(60),
  vendorSlug: optionalText(120),
  blockId: optionalText(60),
  dayKey: optionalDate,
  returnTo: portalReturnTo,
});

export const blockMoveSchema = z.object({
  blockId: requiredText("Block"),
  day: requiredDate("day"),
  time: blockTime,
  branchId: optionalText(60),
});

export const blockRemoveSchema = z.object({
  blockId: requiredText("Block"),
});

/** The board: drop an idea on a day; the server picks the time. */
export const blockPlaceSchema = z.object({
  tripId: requiredText("Trip"),
  componentId: requiredText("Component"),
  day: requiredDate("day"),
});

export const bookingStatusSchema = z.object({
  blockId: requiredText("Block"),
  status: z.enum(["PENDING", "REQUESTED", "CONFIRMED", "DECLINED", "CANCELLED"]),
});

export const itineraryNotesSchema = z.object({
  adminNotes: optionalText(4000),
  clientNotes: optionalText(4000),
});

// --- feed ------------------------------------------------------------------

const feedSource = z.enum(["VENDOR_INSTAGRAM", "KERALA_TOURISM", "NEWS"]);
const requiredUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(500)
    .refine((v) => /^https?:\/\/\S+$/i.test(v), `${label} must be a full web address starting with https://`);

export const feedPostSchema = z.object({
  source: feedSource,
  vendorId: optionalText(60),
  caption: requiredText("Caption", 2000),
  mediaUrl: optionalUrl,
  link: requiredUrl("Link"),
  publishedAt: requiredDate("date"),
});

/** One element of a pasted JSON import. Vendors are matched by exact name. */
export const feedImportItemSchema = z.object({
  source: feedSource,
  caption: z.string().trim().min(1).max(2000),
  link: requiredUrl("link"),
  mediaUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => /^https?:\/\/\S+$/i.test(v), "mediaUrl must be a full web address")
    .optional(),
  publishedAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "publishedAt must be a date"),
  externalId: z.string().trim().min(1).max(200).optional(),
  vendorName: z.string().trim().max(200).optional(),
});

// --- report ----------------------------------------------------------------

export const reportSaveSchema = z.object({
  tripId: requiredText("Trip"),
  title: requiredText("Report title", 200),
  content: requiredText("Report content", 100_000),
});

// --- client portal ---------------------------------------------------------

/** An agency's traveller asks their agency for a change (AC7.4). Sent, never stored. */
export const agencyChangeRequestSchema = z.object({
  tripId: requiredText("Trip"),
  message: z.string().trim().min(3, "Please say what you would like to change.").max(1000, "Please keep it under 1000 characters."),
  returnTo: portalReturnTo,
});

export const chatMessageSchema = z.object({
  tripId: requiredText("Trip"),
  text: z
    .string()
    .trim()
    .min(1, "Please write a message.")
    .max(2000, "Please keep messages under 2000 characters."),
});

/** Staff set the client's portal password; the client signs in with loginSchema. */
/** ACX.3: erasing a client's personal data. The client page asks for confirmation first. */
export const clientEraseSchema = z.object({ clientId: requiredText("Client") });

export const clientPasswordSchema = z.object({
  clientId: requiredText("Client"),
  password: z
    .string()
    .min(10, "Use at least 10 characters.")
    .max(200, "Please keep it under 200 characters."),
});

export type BranchInput = z.infer<typeof branchSchema>;
export type PractitionerInput = z.infer<typeof practitionerSchema>;
export type VendorInput = z.infer<typeof vendorSchema>;
export type ModuleInput = z.infer<typeof moduleSchema>;
export type CatalogueInput = z.infer<typeof catalogueSchema>;
export type ComponentInput = z.infer<typeof componentSchema>;
export type ClientInput = z.infer<typeof clientSchema>;
export type TalkRequestInput = z.infer<typeof talkRequestSchema>;
export type AgencyEnquiryInput = z.infer<typeof agencyEnquirySchema>;

// --- health check package (AC2) --------------------------------------------

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

const money = (label: string, max = 1_000_000) =>
  z.coerce
    .number({ message: `Enter ${label}.` })
    .min(0, `${label[0].toUpperCase()}${label.slice(1)} cannot be negative.`)
    .max(max, `${label[0].toUpperCase()}${label.slice(1)} looks too high.`);

const optionalMoney = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : Number(v)))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 1_000_000), "Enter a price of 0 or more.");



const priceStatus = z.enum(["ASSUMED", "CONFIRMED"]);

export const packageSettingsSchema = z.object({
  packageId: requiredText("Package"),
  status: z.enum(["DRAFT", "ACTIVE", "RETIRED"]),
  summary: requiredText("Summary", 2000),
  clinicalPartnerVendorId: optionalText(60),
  approved: checkbox,
});

export const packagePriceSchema = z.object({
  packageId: requiredText("Package"),
  variant: z.enum(["CORE", "MALE", "FEMALE"]),
  partnerCostGbp: money("the price"),
  status: priceStatus,
  effectiveFrom: requiredDate("date the price applies from"),
  note: optionalText(300),
});

export const feeSchema = z.object({
  channel: z.enum(["DIRECT", "AGENCY"]),
  amountGbp: money("the fee", 100_000),
  status: priceStatus,
  effectiveFrom: requiredDate("date the fee applies from"),
  agencyId: optionalText(60),
});

export const fxRateSchema = z.object({
  quote: z.enum(["INR", "EUR", "USD"]),
  rate: z.coerce.number({ message: "Enter the rate." }).positive("The rate must be above zero.").max(100_000),
  source: requiredText("Source", 300),
  takenAt: requiredDate("date of the rate"),
});

export const packageTestSchema = z.object({
  testId: requiredText("Test"),
  plainName: requiredText("Plain name", 120),
  whatItTellsYou: requiredText("What it tells you", 300),
  preparation: optionalText(300),
  typicalMinutes: optionalInt("Typical minutes", 1, 600),
  needsFasting: checkbox,
  doctorAdvisedOnly: checkbox,
  ukPrivatePriceGbp: optionalMoney,
  ukSourceName: optionalText(200),
  ukSourceUrl: optionalUrl,
  partnerPriceInr: optionalMoney,
  inComparison: checkbox,
});

export const testRuleSchema = z.object({
  testId: requiredText("Test"),
  sex: z.enum(["ANY", "MALE", "FEMALE"]),
  minAge: optionalInt("Youngest age", 0, 120),
  maxAge: optionalInt("Oldest age", 0, 120),
  historyFlag: z
    .enum(["", "HEAVY_SMOKER", "HIGHER_RISK"])
    .optional()
    .transform((v) => (v ? v : null)),
  note: optionalText(200),
});

export const healthDaySchema = z.object({
  id: requiredText("Health day"),
  title: requiredText("Title", 120),
  description: requiredText("Description", 600),
});

export const weekTemplateSchema = z.object({
  id: optionalText(60),
  name: requiredText("Name", 120),
  description: requiredText("Description", 600),
  totalDays: z.coerce.number().int().min(5, "A sample week has at least 5 days.").max(14, "Keep a sample week to 14 days or fewer."),
  healthStartDay: z.coerce.number().int().min(2).max(12, "Choose a day from 2 to 12."),
  status: recordStatus.default("ACTIVE"),
});

/** Week template day fields: day<n>Title, day<n>Note, day<n>Photo and day<n>c1..c3 (component ids). */
export function weekDaysFromForm(formData: FormData, totalDays: number) {
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const days = [];
  for (let day = 1; day <= totalDays; day++) {
    const title = text(`day${day}Title`).slice(0, 120);
    const note = text(`day${day}Note`).slice(0, 300) || null;
    const componentIds = [1, 2, 3].map((n) => text(`day${day}c${n}`)).filter(Boolean);
    // A key into the site's photo library; the site ignores a key it does not know.
    const photo = text(`day${day}Photo`).slice(0, 40) || null;
    days.push({ day, title, note, photo, componentIds: [...new Set(componentIds)] });
  }
  return days;
}

/** Whether a vendor may be named outside admin, and what it is called if not. */
export const vendorListingSchema = z.object({
  vendorId: requiredText("Vendor"),
  consent: checkbox,
  publicName: optionalText(120),
});

// --- agencies (AC3) ---------------------------------------------------------

const requiredEmail = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);

export const agencySchema = z.object({
  enquiryId: optionalText(60),
  name: requiredText("Agency name", 200),
  tradingName: optionalText(200),
  clientFacingName: optionalText(200),
  abtaNumber: optionalText(40),
  website: optionalUrl,
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Use a two-letter country code, such as GB.").default("GB"),
  replyToEmail: optionalEmail,
  notes: optionalText(2000),
});

export const agencyStatusSchema = z.object({
  agencyId: requiredText("Agency"),
  status: z.enum(["PROSPECT", "ONBOARDING", "ACTIVE", "PAUSED", "ENDED"]),
});

export const agencyInviteSchema = z.object({
  agencyId: requiredText("Agency"),
  name: requiredText("Name", 120),
  email: requiredEmail,
  role: z.enum(["OWNER", "AGENT"]).default("AGENT"),
});

export const agencyUserStatusSchema = z.object({
  agencyUserId: requiredText("Person"),
  active: z.enum(["true", "false"]).transform((v) => v === "true"),
});

/** Choosing a password from an invite or reset link. */
export const invitePasswordSchema = z
  .object({
    token: z.string().min(1),
    password: z.string().min(12, "Use at least 12 characters.").max(200, "Please keep it under 200 characters."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The two passwords do not match.", path: ["confirm"] });

export const brandingSchema = z.object({
  brandingMode: z.enum(["OWN_BRAND", "CO_BRANDED"]),
  clientFacingName: requiredText("Name your travellers see", 120),
  brandColour: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.toUpperCase() : null))
    .refine((v) => v === null || /^#[0-9A-F]{6}$/.test(v), "Use a colour like #1F4E5A."),
  replyToEmail: optionalEmail,
});

export type AgencyFormInput = z.infer<typeof agencySchema>;

// --- agency trips (AC4) ------------------------------------------------------

/** Age bands offered on the traveller form; nothing finer is kept. */
export const AGE_BANDS = ["Under 30", "30–39", "40–49", "50–59", "60–69", "70 and over"] as const;

const clockTime = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v))
  .refine((v) => v === null || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Use a time like 14:30.");

export const agencyTravellerSchema = z.object({
  name: requiredText("Traveller name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: optionalText(50),
  country: optionalText(100),
  sex: z
    .enum(["", "MALE", "FEMALE"])
    .optional()
    .transform((v) => (v ? v : null)),
  ageBand: z
    .enum(["", ...AGE_BANDS])
    .optional()
    .transform((v) => (v ? v : null)),
});

export const agencyTripSchema = z
  .object({ clientId: requiredText("Traveller", 60) })
  .and(tripSchema)
  .and(
    z.object({
      arrivalTime: clockTime,
      departureTime: clockTime,
      interests: z
        .string()
        .trim()
        .max(500)
        .optional()
        .transform((v) =>
          (v ?? "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12),
        ),
      stayNotes: optionalText(2000),
    }),
  );

export const healthStartSchema = z.object({ healthStart: requiredDate("first health day") });

export const variantsSchema = z.object({
  variants: z.array(z.enum(["CORE", "MALE", "FEMALE"])).min(1, "Choose a package for each traveller.").max(20),
});

export const supplierLineSchema = z.object({
  day: requiredDate("day"),
  time: clockTime,
  name: requiredText("What it is", 200),
  description: optionalText(1000),
  costGbp: money("the cost", 100_000),
});

export const agencyPriceSchema = z.object({
  sellPriceGbp: money("your selling price", 1_000_000),
  showOnProposal: checkbox,
});

export const proposalConfirmSchema = z.object({
  acceptTerms: checkbox.refine((v) => v, "Please read and accept the terms to confirm."),
});

// --- AC5: booking and operations ---------------------------------------------

export const caseManagerSchema = z.object({
  caseManagerId: requiredText("Case manager"),
  assistantIds: z.array(z.string().min(1)).max(10).default([]),
});

export const bookingRequestSendSchema = z.object({
  subject: z.string().trim().min(5, "Write a subject.").max(200),
  body: z.string().trim().min(20, "Write the request.").max(4000),
});

export const bookingReplySchema = z.object({
  outcome: z.enum(["CONFIRMED", "DECLINED", "CANCELLED", "NOTE"]),
  reference: z.string().trim().max(100).optional().transform((v) => v || null),
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters.").optional().transform((v) => v || null),
});

export const milestoneSchema = z.object({
  milestone: z.enum(["ARRIVED", "HEALTH_DAY_DONE", "CONSULTATION_DONE", "DEPARTED"]),
  healthDay: z.coerce.number().int().min(1).max(3).optional(),
});

// --- AC6: invoices and payments ----------------------------------------------

/** Pounds with at most two decimals, above zero. */
const amountGbp = z
  .string()
  .trim()
  .regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter an amount in pounds, like 450 or 450.50.")
  .refine((v) => Number(v) > 0, "Enter an amount above zero.");

export const paymentSchema = z.object({
  amountGbp,
  method: z.enum(["BANK_TRANSFER", "CARD", "OTHER"]),
  receivedOn: requiredDate("date received"),
  reference: z.string().trim().max(100).optional().transform((v) => v || null),
});

export const moneyOutSchema = z.object({
  kind: z.enum(["VENDOR_PAYMENT", "REFUND"]),
  vendorId: z.string().trim().max(50).optional().transform((v) => v || null),
  amountGbp,
  paidOn: requiredDate("date paid"),
  reference: z.string().trim().max(100).optional().transform((v) => v || null),
});

export const billingSettingsSchema = z.object({
  depositPercent: z.coerce.number().int("Use a whole number.").min(0).max(100),
  balanceWeeksBeforeTravel: z.coerce.number().int("Use a whole number.").min(0).max(52),
  invoicePrefix: z.string().trim().regex(/^[A-Z]{2,6}$/, "Two to six capital letters, like AAL."),
  companyName: requiredText("Company name", 200),
  companyAddress: requiredText("Address", 500),
  companyEmail: z.string().trim().email("Enter a valid email address.").max(200),
  bankDetails: requiredText("Bank details", 1000),
  status: z.enum(["ASSUMED", "CONFIRMED"]),
});

// --- AC8: during and after the trip ------------------------------------------

export const incidentSchema = z.object({
  kind: z.enum(["LATE_TRANSFER", "ROOM_CHANGE", "ITEM_RESCHEDULED", "ITEM_MISSED", "VENDOR_ISSUE", "LOST_PROPERTY", "TRAVEL_DISRUPTION", "REFERRED_TO_MEDIVISION", "OTHER_LOGISTICS"]),
  occurredOn: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the day it happened."),
  note: optionalText(500),
});

export const incidentResolutionSchema = z.object({
  resolution: z.enum(["RESOLVED", "REPLACED", "REFUNDED", "NO_ACTION_NEEDED", "REFERRED"]),
});

export const feedbackSchema = z.object({
  score: z.coerce.number().int("Choose a score from 1 to 5.").min(1, "Choose a score from 1 to 5.").max(5, "Choose a score from 1 to 5."),
  comment: optionalText(2000),
  gpResponse: optionalText(1000),
  quoteConsent: ticked,
  photoConsent: ticked,
  gpConsent: ticked,
});

export const testimonialSchema = z.object({
  attribution: requiredText("How to credit the quote", 80),
});

// --- standards and vetting (AC9) ---------------------------------------------------

const dateField = (message: string) => z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, message);

export const vettingSchema = z.object({
  visitedInPersonAt: dateField("Choose the day of the visit."),
  visitedBy: requiredText("Who visited", 120),
  licenceChecked: checkbox,
  licenceReference: optionalText(120),
  insuranceSeen: checkbox,
  notes: optionalText(1000),
  nextReviewDue: dateField("Choose when to review next."),
});

export const standardSchema = z.object({
  title: requiredText("Title", 120),
  summary: requiredText("Summary", 2000),
  version: requiredText("Version", 20),
});

export const standardPublishSchema = z.object({ publish: checkbox });

export const complaintSchema = z.object({
  raisedBy: z.enum(["TRAVELLER", "AGENCY", "VENDOR", "OTHER"]),
  summary: requiredText("What the complaint is about", 1000),
  ownerId: requiredText("Owner", 60),
  responseDueOn: dateField("Choose when the response is due."),
});

export const complaintUpdateSchema = z.object({
  status: z.enum(["RESPONDED", "CLOSED"]),
  response: optionalText(1000),
});

export const seriousFindingsSchema = z.object({
  referralLetterGiven: checkbox,
  agencyInformed: checkbox,
});
