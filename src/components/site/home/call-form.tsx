"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { requestConversationAction } from "@/app/(site)/talk/actions";
import { useActionRedirect } from "@/components/ui/use-action-redirect";
import { COUNTRIES } from "@/content/site/shared";
import { CALL_TIMES } from "@/domain/site/talk";
import { idleState } from "@/lib/validation/form";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} data-cta="primary" className="hp-btn hp-btn-wide">
      {pending ? "Sending…" : label}
    </button>
  );
}

/** The short version of /talk: same server action, same checks, only what we need to ring someone back. */
export function CallForm({ submit }: { submit: string }) {
  const [state, action] = useActionState(requestConversationAction, idleState);
  // /talk has its own thank-you page, in that page's look.
  useActionRedirect(state.redirectTo ? { ...state, redirectTo: "/thank-you" } : state);
  const form = useRef<HTMLFormElement>(null);
  // To the first field that needs fixing; the message itself is announced as an alert.
  useEffect(() => {
    if (state.status === "error") (form.current?.querySelector<HTMLElement>("[aria-invalid]") ?? form.current?.querySelector<HTMLElement>("[role=alert]"))?.focus();
  }, [state]);
  const v = state.values ?? {};
  const field = (name: string) => ({
    id: `call-${name}`,
    name,
    defaultValue: v[name] ?? "",
    "aria-invalid": state.fieldErrors[name] ? (true as const) : undefined,
    "aria-describedby": state.fieldErrors[name] ? `call-${name}-error` : undefined,
  });
  const error = (name: string) =>
    state.fieldErrors[name] && (
      <span id={`call-${name}-error`} className="hp-field-error">
        {state.fieldErrors[name].join(" ")}
      </span>
    );

  return (
    <form ref={form} action={action} noValidate className="hp-form">
      {state.message && (
        <p tabIndex={-1} role={state.status === "error" ? "alert" : "status"} className="hp-form-message">
          {state.message}
        </p>
      )}
      <div className="hp-field">
        <label htmlFor="call-name">Your name</label>
        <input {...field("name")} autoComplete="name" required />
        {error("name")}
      </div>
      <div className="hp-field">
        <label htmlFor="call-email">Email</label>
        <input {...field("email")} type="email" autoComplete="email" required />
        {error("email")}
      </div>
      <div className="hp-field">
        <label htmlFor="call-phone">
          Phone or WhatsApp <span>(optional)</span>
        </label>
        <input {...field("phone")} type="tel" autoComplete="tel" />
        {error("phone")}
      </div>
      <div className="hp-field-pair">
        <div className="hp-field">
          <label htmlFor="call-country">Where you live</label>
          <select key={`country-${v.country ?? ""}`} {...field("country")} required>
            <option value="" disabled>
              Choose…
            </option>
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {error("country")}
        </div>
        <div className="hp-field">
          <label htmlFor="call-callTime">Best time to talk</label>
          <select key={`time-${v.callTime ?? ""}`} {...field("callTime")} required>
            <option value="" disabled>
              Choose…
            </option>
            {CALL_TIMES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          {error("callTime")}
        </div>
      </div>
      {/* Honeypot: hidden from people and screen readers. */}
      <div hidden>
        <label htmlFor="call-website">Website</label>
        <input id="call-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="hp-consent">
        <input id="call-consent" type="checkbox" name="consent" required defaultChecked={v.consent === "on"} aria-invalid={state.fieldErrors.consent ? true : undefined} aria-describedby={state.fieldErrors.consent ? "call-consent-error" : undefined} />
        <label htmlFor="call-consent">
          You may contact me about this call.
        </label>
        {error("consent")}
        <p>Please don&apos;t send medical details here. <a href="/privacy">Privacy notice</a></p>
      </div>
      <Submit label={submit} />
    </form>
  );
}
