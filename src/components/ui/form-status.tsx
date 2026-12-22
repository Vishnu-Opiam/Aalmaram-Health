"use client";

import { useFormStatus } from "react-dom";
import { Alert, Button } from "@/components/ui/primitives";
import type { FormState } from "@/lib/validation/form";
import { cn } from "@/lib/utils";

export { useActionRedirect } from "./use-action-redirect";

/**
 * Submit button that reflects the pending state of its enclosing form.
 * Every mutating form in the product uses this so "loading" is never missed.
 */
export function SubmitButton({
  children,
  pendingLabel,
  variant = "primary",
  size = "md",
  className,
  formAction,
  name,
  value,
  disabled,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "quiet";
  size?: "sm" | "md" | "lg";
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
  name?: string;
  value?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant={variant}
      size={size}
      className={className}
      formAction={formAction}
      name={name}
      value={value}
      disabled={pending || disabled}
      aria-busy={pending}
    >
      {pending && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {pending ? (pendingLabel ?? "Working…") : children}
    </Button>
  );
}

/** Renders the message half of a FormState (success or error). */
export function FormFeedback({
  state,
  className,
}: {
  state: FormState;
  className?: string;
}) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <Alert
      tone={state.status === "success" ? "success" : "danger"}
      className={cn(className)}
    >
      {state.message}
    </Alert>
  );
}
