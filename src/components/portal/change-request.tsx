"use client";

import { useActionState } from "react";
import { Check } from "lucide-react";
import { buttonClass } from "@/components/portal/kit";
import { FormFeedback, SubmitButton, useActionRedirect } from "@/components/ui/form-status";
import { idleState, type FormState } from "@/lib/validation/form";

/**
 * An agency's traveller asks their agency for a change (AC7.4): the agency owns
 * the plan and its price, so the note goes to them, and they update the trip.
 */
export function ChangeRequest({
  tripId,
  agency,
  sent,
  returnTo,
  action,
}: {
  tripId: string;
  agency: string;
  sent: boolean;
  returnTo: string;
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
}) {
  const [state, dispatch] = useActionState(action, idleState);
  useActionRedirect(state);
  const error = state.fieldErrors?.message?.[0];

  return (
    <section id="change" aria-labelledby="change-heading" className="pk-frame pk-section scroll-mt-24">
      <h2 id="change-heading" className="pk-h2">
        Would you like to change something?
      </h2>
      <p className="pk-body pk-read mt-4 text-mist-muted">
        {agency} looks after your plan. Tell them what you would like, and they will come back to you. Please leave
        health questions for your MediVision doctor.
      </p>
      {sent ? (
        <p className="mt-8 flex items-start gap-3 text-[18px] leading-relaxed">
          <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-600 text-white" aria-hidden="true">
            <Check className="h-4 w-4" strokeWidth={3} />
          </span>
          Sent to {agency}. They will be in touch.
        </p>
      ) : (
        <form action={dispatch} className="pk-read mt-8">
          <input type="hidden" name="tripId" value={tripId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <label htmlFor="change-message" className="block text-[18px] font-medium">
            What would you like to change?
          </label>
          <textarea
            id="change-message"
            name="message"
            rows={4}
            required
            minLength={3}
            maxLength={1000}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "change-error" : undefined}
            className="mt-3 block w-full resize-y border-2 border-mist-ink/60 bg-paper-raised px-4 py-3.5 text-[18px] leading-snug text-mist-ink focus:border-mist-ink"
          />
          {error && (
            <p id="change-error" className="mt-2 text-[17px] text-danger-600">
              {error}
            </p>
          )}
          <SubmitButton pendingLabel="Sending…" className={buttonClass("primary", "mt-5 w-full sm:w-auto")}>
            Send to {agency}
          </SubmitButton>
          <FormFeedback state={state} className="mt-2" />
        </form>
      )}
    </section>
  );
}
