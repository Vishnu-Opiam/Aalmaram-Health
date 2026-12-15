"use client";

import { useActionState, useState } from "react";
import { Button, Input } from "@/components/ui/primitives";
import { FormFeedback } from "@/components/ui/form-status";
import { idleState, type FormState } from "@/lib/validation/form";

/**
 * Shares the proposal and shows its link once. We store only the link's
 * hash, so it cannot be shown again: sharing again makes a new link and
 * the old one stops working.
 */
export function ShareProposal({ action, label }: { action: (prev: FormState, formData: FormData) => Promise<FormState>; label: string }) {
  const [state, formAction, pending] = useActionState(action, idleState);
  const [copied, setCopied] = useState(false);
  const link = state.status === "success" ? state.data?.link : undefined;

  return (
    <div className="space-y-3">
      <FormFeedback state={state} />
      {link ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="proposal-link" className="sr-only">
            Proposal link
          </label>
          <Input id="proposal-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="font-mono text-xs" />
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard?.writeText(link);
              setCopied(true);
            }}
          >
            {copied ? "Copied" : "Copy link"}
          </Button>
        </div>
      ) : (
        <form action={formAction}>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "Preparing…" : label}
          </Button>
        </form>
      )}
    </div>
  );
}
