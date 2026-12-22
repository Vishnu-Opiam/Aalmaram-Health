import { z } from "zod";

/**
 * Server-side environment configuration.
 *
 * Parsed once, eagerly, so a misconfigured deployment fails at boot with a
 * readable message rather than at the first request with a confusing one.
 * Never import this from a Client Component.
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  EMAIL_TRANSPORT: z.enum(["log", "smtp"]).default("log"),
  // How payers pay (AC6.4): "manual" = bank transfer recorded by staff; "fake" = tests only.
  PAYMENT_PROVIDER: z.enum(["manual", "fake"]).default("manual"),
  EMAIL_FROM: z.string().default("Aal Care <no-reply@aalmaram.example>"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  // AI: "fake" (deterministic, offline) unless explicitly switched to the gateway.
  AI_PROVIDER: z.enum(["fake", "gateway"]).default("fake"),
  AI_GATEWAY_API_KEY: z.string().optional(),
  AI_MODEL_REASONING: z.string().default("anthropic/claude-sonnet-5.5"),
  AI_MODEL_FAST: z.string().default("anthropic/claude-haiku-5.5"),
  // Vendor Instagram for the Feed, via the Instagram Graph API's business
  // discovery. Unset: development uses demo posts, production reports it.
  INSTAGRAM_ACCESS_TOKEN: z.string().optional(),
  INSTAGRAM_BUSINESS_ACCOUNT_ID: z.string().optional(),
  // Vercel Cron sends it as a bearer token; the cron route refuses without it.
  CRON_SECRET: z.string().min(16).optional(),
  // MediVision's online health questionnaire (AC5.9). We link to it and record
  // only that it is done; answers stay with the clinic. Unset: no link shown.
  MEDIVISION_QUESTIONNAIRE_URL: z.url().optional(),
}).refine((e) => !(e.NODE_ENV === "production" && e.PAYMENT_PROVIDER === "fake"), {
  message: "The fake payment provider is for tests only.",
  path: ["PAYMENT_PROVIDER"],
});

let cached: z.infer<typeof schema> | null = null;

export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${detail}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProduction = () => env().NODE_ENV === "production";

/** Off until the domain, company details and legal pages are in (AC1.27): search engines are told to stay away. */
export const siteIndexable = () => process.env.SITE_INDEXABLE === "true";

/** Site origin for metadata, robots and the sitemap. Read alone: they are built where SESSION_SECRET need not exist. */
export const appUrl = () => z.string().url().catch("http://localhost:3000").parse(process.env.APP_URL || undefined);

/**
 * Homepage "Book a free call" target; unset until the team picks an inbox.
 * Read on its own because the homepage is prerendered at build time, where
 * DATABASE_URL and SESSION_SECRET need not exist.
 */
export const contactEmail = () => z.string().email().optional().catch(undefined).parse(process.env.CONTACT_EMAIL || undefined);

/** Public phone number for the site header and footer; hidden until set. Read alone for the same reason. */
export const contactPhone = () => z.string().trim().min(6).max(40).optional().catch(undefined).parse(process.env.CONTACT_PHONE || undefined);

/** WhatsApp number in international form, digits only (447700900123); the link is hidden until set. */
export const whatsappNumber = () => z.string().regex(/^\d{8,15}$/).optional().catch(undefined).parse(process.env.CONTACT_WHATSAPP || undefined);
