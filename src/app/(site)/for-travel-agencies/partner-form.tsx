"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { useActionRedirect } from "@/components/ui/form-status";
import { CLIENT_VOLUMES } from "@/domain/site/talk";
import { idleState } from "@/lib/validation/form";
import { cn } from "@/lib/utils";
import { requestPartnershipAction } from "./actions";

const control =
  "mt-2 block min-h-14 w-full border-2 border-mist-muted bg-white px-4 text-[19px] text-mist-ink transition-colors focus:border-mist-ink focus:outline-none aria-[invalid=true]:border-laterite-600";
const label = "text-[19px] font-medium text-mist-ink";
const optional = "font-normal text-mist-muted";

function Errors({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="mt-2 text-[17px] font-medium text-laterite-600">
      {errors.join(" ")}
    </p>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="inline-flex min-h-14 w-full cursor-pointer items-center justify-center rounded-full bg-night px-8 text-[19px] font-medium text-night-ink transition-[background-color,transform] duration-200 hover:bg-night-raised active:scale-[0.98] disabled:opacity-60 sm:w-auto"
    >
      {pending ? "Sending…" : "Become a partner"}
    </button>
  );
}

/** "Become a partner": business contact details only, the same patterns as the free-conversation form. */
export function PartnerForm() {
  const [state, formAction] = useActionState(requestPartnershipAction, idleState);
  useActionRedirect(state);
  const summary = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state.status === "error") summary.current?.focus();
  }, [state]);
  const v = state.values ?? {};
  const err = state.fieldErrors;
  const field = (name: string) => ({
    id: `partner-${name}`,
    name,
    "aria-invalid": err[name] ? true : undefined,
    "aria-describedby": err[name] ? `partner-${name}-error` : undefined,
  });

  return (
    <form action={formAction} noValidate className="space-y-7">
      {state.status === "error" && state.message && (
        <p ref={summary} tabIndex={-1} role="alert" className="scroll-mt-28 bg-laterite-50 p-4 text-[18px] font-medium text-laterite-600">
          {state.message}
        </p>
      )}

      <div>
        <label htmlFor="partner-agencyName" className={label}>Agency name</label>
        <input {...field("agencyName")} autoComplete="organization" required defaultValue={v.agencyName} className={control} />
        <Errors id="partner-agencyName-error" errors={err.agencyName} />
      </div>

      <div className="grid gap-7 sm:grid-cols-2">
        <div>
          <label htmlFor="partner-contactName" className={label}>Your name</label>
          <input {...field("contactName")} autoComplete="name" required defaultValue={v.contactName} className={control} />
          <Errors id="partner-contactName-error" errors={err.contactName} />
        </div>
        <div>
          <label htmlFor="partner-role" className={label}>Your role <span className={optional}>(optional)</span></label>
          <input {...field("role")} autoComplete="organization-title" defaultValue={v.role} className={control} />
          <Errors id="partner-role-error" errors={err.role} />
        </div>
      </div>

      <div className="grid gap-7 sm:grid-cols-2">
        <div>
          <label htmlFor="partner-email" className={label}>Work email</label>
          <input {...field("email")} type="email" autoComplete="email" required defaultValue={v.email} className={control} />
          <Errors id="partner-email-error" errors={err.email} />
        </div>
        <div>
          <label htmlFor="partner-phone" className={label}>Phone <span className={optional}>(optional)</span></label>
          <input {...field("phone")} type="tel" autoComplete="tel" defaultValue={v.phone} className={control} />
          <Errors id="partner-phone-error" errors={err.phone} />
        </div>
      </div>

      <div className="grid gap-7 sm:grid-cols-2">
        <div>
          <label htmlFor="partner-website" className={label}>Website <span className={optional}>(optional)</span></label>
          <input {...field("website")} inputMode="url" autoComplete="url" defaultValue={v.website} className={control} />
          <Errors id="partner-website-error" errors={err.website} />
        </div>
        <div>
          <label htmlFor="partner-abtaNumber" className={label}>ABTA number <span className={optional}>(optional)</span></label>
          <input {...field("abtaNumber")} defaultValue={v.abtaNumber} className={control} />
          <Errors id="partner-abtaNumber-error" errors={err.abtaNumber} />
        </div>
      </div>

      <div>
        <label htmlFor="partner-clientVolume" className={label}>Clients who might be interested</label>
        <select {...field("clientVolume")} required defaultValue={v.clientVolume ?? ""} className={control}>
          <option value="" disabled>Choose…</option>
          {CLIENT_VOLUMES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <Errors id="partner-clientVolume-error" errors={err.clientVolume} />
      </div>

      <div>
        <label htmlFor="partner-message" className={label}>Anything you would like us to know? <span className={optional}>(optional)</span></label>
        <p className="text-[17px] text-mist-muted">Please don&apos;t include any client&apos;s personal or health details.</p>
        <textarea {...field("message")} rows={4} defaultValue={v.message} className={cn(control, "py-3 leading-relaxed")} />
        <Errors id="partner-message-error" errors={err.message} />
      </div>

      {/* Honeypot: hidden from people and screen readers. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="partner-homepage">Homepage</label>
        <input id="partner-homepage" name="homepage" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex cursor-pointer gap-3 text-[18px] leading-relaxed text-mist-ink">
          <input
            type="checkbox"
            name="consent"
            required
            defaultChecked={v.consent === "on"}
            aria-invalid={err.consent ? true : undefined}
            aria-describedby={err.consent ? "partner-consent-error" : undefined}
            className="mt-1 h-6 w-6 shrink-0 accent-[#0e1518]"
          />
          You may contact me about working together.
        </label>
        <p className="mt-2 pl-9 text-[17px] text-mist-muted">
          How we handle your details: our <a href="/privacy" className="underline underline-offset-4">privacy notice</a>.
        </p>
        <Errors id="partner-consent-error" errors={err.consent} />
      </div>

      <Submit />
    </form>
  );
}
