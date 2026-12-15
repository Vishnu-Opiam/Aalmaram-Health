import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/primitives";
import { getCurrentAgencyUser } from "@/lib/auth/guards";
import { agencySignInAction } from "../../actions";

export const metadata: Metadata = { title: "Agency sign in" };

export default async function AgencySignInPage() {
  if (await getCurrentAgencyUser()) redirect("/agency");
  return (
    <>
      <h1 className="mb-5 text-lg font-semibold text-ink-900">Sign in to your agency</h1>
      <ActionForm action={agencySignInAction} submitLabel="Sign in" pendingLabel="Signing in…" className="space-y-5">
        <Field label="Email" htmlFor="email" required>
          <Input id="email" name="email" type="email" autoComplete="username" required />
        </Field>
        <Field label="Password" htmlFor="password" required>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </Field>
      </ActionForm>
      <p className="mt-5 text-xs leading-relaxed text-ink-500">
        New to Aal Care? Your invitation email has a link to choose a password. Forgotten it? Ask your agency&apos;s owner
        or Aal Care for a new link.
      </p>
    </>
  );
}
