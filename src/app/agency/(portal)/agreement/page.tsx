import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, Card, CardHeader, PageHeader } from "@/components/ui/primitives";
import { AGREEMENT_VERSION, requireAgencyPage } from "@/lib/auth/guards";
import { acceptAgreementAction } from "../../actions";

export const metadata: Metadata = { title: "Agency agreement" };

/**
 * First sign-in: the owner accepts the agreement, which activates the agency.
 * The text is the lawyer's; until it arrives the page says so plainly and
 * records the holding version, so acceptance can be renewed when it lands.
 */
export default async function AgreementPage() {
  const user = await requireAgencyPage({ allowBeforeAgreement: true });
  if (user.agreementAccepted) redirect("/agency");
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader eyebrow="Before you start" title="The agency agreement" />
      <Card>
        <CardHeader title="What we agree" description={`Version ${AGREEMENT_VERSION}`} />
        <div className="space-y-3 p-5 text-sm leading-relaxed text-ink-700">
          <p>Your travellers stay yours. We never market to them, and if one contacts us directly we pass them back to you.</p>
          <p>We arrange the health check with our clinical partner and the parts of the trip you book through us. You set the price your travellers pay.</p>
          <p>Medical questions go to the clinical partner&apos;s doctors, never to you or to us.</p>
          <Alert tone="warning" title="The full terms are being prepared">
            The signed agreement text will replace this summary. You will be asked to accept it again when it does.
          </Alert>
        </div>
      </Card>
      {user.role === "OWNER" ? (
        <ActionForm action={acceptAgreementAction} submitLabel="Accept and continue">
          <label className="flex items-start gap-3 text-sm text-ink-800">
            <input type="checkbox" name="agree" className="mt-0.5 h-4 w-4 rounded border-sand-300" required />
            I accept the agreement on behalf of {user.agency.name}.
          </label>
        </ActionForm>
      ) : (
        <Alert tone="info" title="Waiting for your agency's owner">
          Your agency&apos;s owner accepts the agreement once. You can start as soon as they have.
        </Alert>
      )}
    </div>
  );
}
