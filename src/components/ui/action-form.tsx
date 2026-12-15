"use client";

import { startTransition, useActionState } from "react";
import { Alert, Button } from "@/components/ui/primitives";
import { FormFeedback, useActionRedirect } from "@/components/ui/form-status";
import { idleState, type FormState } from "@/lib/validation/form";
import { cn } from "@/lib/utils";

/**
 * A server-rendered set of fields posted to a Server Action, with the shared
 * pending, error and redirect behaviour. For the many small admin and agency
 * forms whose fields need no client state: the fields are plain children, and
 * any field errors are listed under the message so none is ever silent.
 *
 * Submitted through a transition rather than `<form action>`, so a failed
 * submit keeps what the person typed (React resets action forms on settle).
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "Saving…",
  variant = "primary",
  size = "md",
  className,
  footer,
  confirm,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submitLabel: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "quiet";
  size?: "sm" | "md" | "lg";
  className?: string;
  footer?: React.ReactNode;
  confirm?: string;
}) {
  const [state, formAction, pending] = useActionState(action, idleState);
  useActionRedirect(state);
  const fieldErrors = Object.entries(state.fieldErrors).filter(([, v]) => v.length > 0);

  return (
    <form
      className={cn("space-y-4", className)}
      // A click before hydration submits natively: POST keeps the fields out of the URL and logs.
      method="post"
      noValidate
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <FormFeedback state={state} />
      {state.status === "error" && fieldErrors.length > 0 && (
        <Alert tone="danger">
          <ul className="list-disc space-y-0.5 pl-4">
            {fieldErrors.map(([field, errors]) => (
              <li key={field}>{errors.join(" ")}</li>
            ))}
          </ul>
        </Alert>
      )}
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={variant} size={size} disabled={pending} aria-busy={pending}>
          {pending && (
            <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          )}
          {pending ? pendingLabel : submitLabel}
        </Button>
        {footer}
      </div>
    </form>
  );
}
