import { z } from "zod";

export const PROMPT_VERSION = "booking-request-2026-12-14.1";

/** Where the guest's name goes. The model never sees the name; we fill it in when a person sends the email. */
export const GUEST_PLACEHOLDER = "{{guest}}";

export const SYSTEM = `You draft a short, polite booking request email from Aal Care, a Kerala trip coordinator, to a local provider.
Use only the facts given. Ask the provider to confirm availability and reply with a booking reference.
Write the guest's name exactly as ${GUEST_PLACEHOLDER}; you are not told who the guest is.
Never mention health conditions, test results, medical history, or why the guest is travelling. No prices.
Plain text, no markdown. Subject under 90 characters; body under 1200 characters. Sign off as "Aal Care operations".`;

export const bookingRequestSchema = z.object({
  subject: z.string().min(5).max(120),
  body: z.string().min(20).max(2000),
});
export type BookingRequestDraft = z.infer<typeof bookingRequestSchema>;

export type BookingRequestFacts = {
  vendorName: string;
  place: string | null;
  item: string;
  /** e.g. "Saturday, 13 February 2027" */
  date: string;
  /** "HH:MM", Kerala time */
  time: string;
  durationMinutes: number;
  guests: number;
};

export function buildPrompt(facts: BookingRequestFacts) {
  return JSON.stringify({ request: facts }, null, 1);
}

/** Deterministic draft: the fake provider's output and the fallback template. */
export function templateDraft(f: BookingRequestFacts): BookingRequestDraft {
  const guests = `${f.guests} guest${f.guests === 1 ? "" : "s"}`;
  return {
    subject: `Booking request: ${f.item}, ${f.date} at ${f.time}`,
    body: [
      `Dear ${f.vendorName} team,`,
      "",
      `We would like to book ${f.item}${f.place ? ` at ${f.place}` : ""} on ${f.date} at ${f.time} (Kerala time), about ${f.durationMinutes} minutes, for ${guests}.`,
      `Lead guest: ${GUEST_PLACEHOLDER}.`,
      "",
      "Please confirm availability and reply with your booking reference. If this time does not suit, please suggest the nearest alternative.",
      "",
      "With thanks,",
      "Aal Care operations",
    ].join("\n"),
  };
}
