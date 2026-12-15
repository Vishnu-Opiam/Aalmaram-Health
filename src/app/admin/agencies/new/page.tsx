import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { AppLink as Link, Card, PageHeader } from "@/components/ui/primitives";
import { requireUserPage } from "@/lib/auth/guards";
import { createAgencyAction } from "../actions";
import { AgencyFields } from "../agency-fields";

export const metadata: Metadata = { title: "New agency" };

export default async function NewAgencyPage() {
  await requireUserPage("/admin/agencies/new");
  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader eyebrow={<Link href="/admin/agencies" className="hover:underline">Agencies</Link>} title="New agency" description="It starts as onboarding. It becomes active when its owner accepts the agreement." />
      <Card>
        <ActionForm action={createAgencyAction} submitLabel="Create agency" className="grid gap-4 p-5 sm:grid-cols-2">
          <AgencyFields />
        </ActionForm>
      </Card>
    </div>
  );
}
