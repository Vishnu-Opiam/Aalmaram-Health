"use server";

import { headers } from "next/headers";
import { enforceRateLimit } from "@/lib/rate-limit";
import { recordAgencyEnquiry } from "@/lib/services/agency-enquiries";
import { agencyEnquirySchema } from "@/lib/validation/schemas";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";

/** Public and unauthenticated: rate-limited per connection and per email, like the free-conversation form. */
export async function requestPartnershipAction(_prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("site.agency.request", formData, async () => {
    const h = await headers();
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
    await enforceRateLimit(`${ip}:agency`, 5, 60 * 60_000);
    const input = parseForm(agencyEnquirySchema, formData);
    // A filled honeypot is a bot: pretend it worked so it learns nothing.
    if (input.homepage) return successState("Thank you.", "/for-travel-agencies/thanks");
    await enforceRateLimit(`agency:${input.email}`, 3, 60 * 60_000);
    await recordAgencyEnquiry(input);
    return successState("Thank you.", "/for-travel-agencies/thanks");
  });
}
