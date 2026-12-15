"use server";

import { requireUser } from "@/lib/auth/guards";
import { refreshUrl } from "@/lib/refresh-url";
import { approveTestimonial, refreshSiteTestimonials, withdrawTestimonial } from "@/lib/services/feedback";
import { parseForm, runAction, successState, type FormState } from "@/lib/validation/form";
import { testimonialSchema } from "@/lib/validation/schemas";

/** Testimonials (AC8.5), staff only. The service re-checks consent on every call. */

export async function approveTestimonialAction(feedbackId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("feedback.approve", formData, async () => {
    const user = await requireUser();
    const input = parseForm(testimonialSchema, formData);
    await approveTestimonial(feedbackId, input.attribution, user);
    refreshSiteTestimonials();
    return successState("Approved. The website shows it now.", refreshUrl("/admin/feedback"));
  });
}

export async function withdrawTestimonialAction(feedbackId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return runAction("feedback.withdraw", formData, async () => {
    const user = await requireUser();
    await withdrawTestimonial(feedbackId, user);
    refreshSiteTestimonials();
    return successState("Taken off the website.", refreshUrl("/admin/feedback"));
  });
}
