import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { getCurrentAgencyUser } from "@/lib/auth/guards";
import { AppLink as Link, Field, Input } from "@/components/ui/primitives";
import { findInvite } from "@/lib/services/agencies";
import { acceptInviteAction } from "../../../actions";

export const metadata: Metadata = { title: "Choose your password", referrer: "no-referrer" };

/** The invite (or reset) link: the token is checked, never shown back, and works once. */
export default async function AgencyInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // After the password is set the action signs them in and this page re-renders
  // with a used token: send them on rather than show "expired".
  if (await getCurrentAgencyUser()) redirect("/agency");
  const invite = await findInvite(token);
  if (!invite) {
    return (
      <>
        <h1 className="text-lg font-semibold text-ink-900">This link has expired</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-600">
          Invitation links work once and for 72 hours. Ask your agency&apos;s owner or Aal Care for a new one.
        </p>
        <Link href="/agency/sign-in" className="mt-5 inline-block text-sm text-teal-700 underline underline-offset-4">
          Go to sign in
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="text-lg font-semibold text-ink-900">Welcome, {invite.name}</h1>
      <p className="mt-2 text-sm text-ink-600">
        Choose a password for {invite.email} at {invite.agencyName}.
      </p>
      <ActionForm action={acceptInviteAction} submitLabel="Set password and continue" className="mt-5 space-y-5">
        <input type="hidden" name="token" value={token} />
        <Field label="New password" htmlFor="password" hint="At least 12 characters." required>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required />
        </Field>
        <Field label="Type it again" htmlFor="confirm" required>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required />
        </Field>
      </ActionForm>
    </>
  );
}
