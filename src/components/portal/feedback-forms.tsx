"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/portal/kit";
import { KitSubmit } from "@/components/portal/contact-card";
import { FormFeedback, useActionRedirect } from "@/components/ui/form-status";
import { FEEDBACK_COPY } from "@/content/portal/feedback";
import { idleState, type FormState } from "@/lib/validation/form";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

const FIELD =
  "mt-3 block w-full resize-y border-2 border-mist-ink/60 bg-paper-raised px-4 py-3.5 text-[18px] leading-snug text-mist-ink focus:border-mist-ink";
const CHECK = "flex min-h-12 items-start gap-3 text-[18px] leading-snug";

/** The traveller's feedback with three separate consents (AC8.5). */
export function FeedbackForm({
  action,
  consentsOffered,
  initial,
}: {
  action: Action;
  /** Direct travellers only: an agency's traveller is never asked for publicity consent. */
  consentsOffered: boolean;
  initial: {
    score: number | null;
    comment: string;
    gpResponse: string;
    quote: boolean;
    photos: boolean;
    gp: boolean;
  };
}) {
  const [state, dispatch] = useActionState(action, idleState);
  useActionRedirect(state);
  const err = (k: string) => state.fieldErrors?.[k]?.[0];

  return (
    <form action={dispatch} className="space-y-10">
      <fieldset aria-describedby="score-hint">
        <legend className="text-[18px] font-medium">
          {FEEDBACK_COPY.scoreLabel}
        </legend>
        <p id="score-hint" className="mt-1 text-[17px] text-mist-muted">
          {FEEDBACK_COPY.scoreHint}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="flex min-h-12 min-w-12 cursor-pointer items-center justify-center gap-2 border-2 border-mist-ink/60 px-4 text-[18px] has-checked:bg-night has-checked:text-night-ink"
            >
              <input
                type="radio"
                name="score"
                value={n}
                defaultChecked={initial.score === n}
                required
                className="h-5 w-5"
              />
              {n}
            </label>
          ))}
        </div>
        {err("score") && (
          <p className="mt-2 text-[17px] text-danger-600">{err("score")}</p>
        )}
      </fieldset>

      <div>
        <label
          htmlFor="feedback-comment"
          className="block text-[18px] font-medium"
        >
          {FEEDBACK_COPY.commentLabel}
        </label>
        <p id="comment-hint" className="mt-1 text-[17px] text-mist-muted">
          {FEEDBACK_COPY.commentHint}
        </p>
        <textarea
          id="feedback-comment"
          name="comment"
          rows={5}
          maxLength={2000}
          defaultValue={initial.comment}
          aria-describedby="comment-hint"
          className={FIELD}
        />
      </div>

      <div>
        <label htmlFor="feedback-gp" className="block text-[18px] font-medium">
          {FEEDBACK_COPY.gpLabel}
        </label>
        <p id="gp-hint" className="mt-1 text-[17px] text-mist-muted">
          {FEEDBACK_COPY.gpHint}
        </p>
        <textarea
          id="feedback-gp"
          name="gpResponse"
          rows={3}
          maxLength={1000}
          defaultValue={initial.gpResponse}
          aria-describedby="gp-hint"
          className={FIELD}
        />
      </div>

      {consentsOffered && (
        <fieldset>
          <legend className="pk-h2">{FEEDBACK_COPY.consentTitle}</legend>
          <p className="pk-body mt-2 text-mist-muted">
            {FEEDBACK_COPY.consentLead}
          </p>
          <div className="mt-4 space-y-3">
            <label className={CHECK}>
              <input
                type="checkbox"
                name="quoteConsent"
                defaultChecked={initial.quote}
                className="mt-1 h-6 w-6 shrink-0"
              />
              {FEEDBACK_COPY.quoteConsent}
            </label>
            <label className={CHECK}>
              <input
                type="checkbox"
                name="photoConsent"
                defaultChecked={initial.photos}
                className="mt-1 h-6 w-6 shrink-0"
              />
              {FEEDBACK_COPY.photoConsent}
            </label>
            <label className={CHECK}>
              <input
                type="checkbox"
                name="gpConsent"
                defaultChecked={initial.gp}
                className="mt-1 h-6 w-6 shrink-0"
              />
              {FEEDBACK_COPY.gpConsent}
            </label>
          </div>
        </fieldset>
      )}

      <div>
        <KitSubmit
          pendingLabel="Saving…"
          className={buttonClass("primary", "w-full sm:w-auto")}
        >
          Save my feedback
        </KitSubmit>
        <FormFeedback state={state} className="mt-2" />
      </div>
    </form>
  );
}

/** One more photo, or a button that removes one. */
export function PhotoForm({
  action,
  remove,
}: {
  action: Action;
  remove?: string;
}) {
  const [state, dispatch] = useActionState(action, idleState);
  useActionRedirect(state);
  if (remove) {
    return (
      <form action={dispatch}>
        <KitSubmit
          pendingLabel="Removing…"
          className={buttonClass("secondary")}
        >
          Remove {remove}
        </KitSubmit>
        <FormFeedback state={state} className="mt-2" />
      </form>
    );
  }
  return (
    <form action={dispatch} className="mt-4 flex flex-wrap items-end gap-3">
      <label htmlFor="feedback-photo" className="block text-[18px] font-medium">
        Add a photo
        <input
          id="feedback-photo"
          name="photo"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          required
          className="mt-2 block text-[17px]"
        />
      </label>
      <KitSubmit pendingLabel="Adding…" className={buttonClass("secondary")}>
        Add photo
      </KitSubmit>
      <FormFeedback state={state} className="w-full" />
    </form>
  );
}

/** "Plan another trip" (AC8.6). */
export function NextTripForm({
  action,
  label,
}: {
  action: Action;
  label: string;
}) {
  const [state, dispatch] = useActionState(action, idleState);
  useActionRedirect(state);
  return (
    <form action={dispatch} className="mt-6">
      <KitSubmit
        pendingLabel="Sending…"
        className={buttonClass("primary", "w-full sm:w-auto")}
      >
        {label}
      </KitSubmit>
      <FormFeedback state={state} className="mt-2" />
    </form>
  );
}
