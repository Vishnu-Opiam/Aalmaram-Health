import type { Metadata } from "next";
import { notFound as nextNotFound } from "next/navigation";
import { Alert, AppLink as Link, PageHeader } from "@/components/ui/primitives";
import { heldByAgency, staffMaySeeContact } from "@/domain/agencies/channel";
import { updateClientAction } from "../../actions";
import { ClientForm } from "../../client-form";
import { toDateInputValue } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { loadAgencyOptions, loadStaffOptions } from "@/lib/services/staff";

export const metadata: Metadata = { title: "Edit client" };

export default async function EditClientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUserPage("/admin/clients");
  const { id } = await params;
  const [client, staff] = await Promise.all([
    prisma.client.findUnique({
      where: { id },
      include: { agency: { select: { name: true } }, trips: { select: { startDate: true, endDate: true, status: true } } },
    }),
    loadStaffOptions(),
  ]);
  if (!client) nextNotFound();
  if (!staffMaySeeContact(client)) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader eyebrow={<Link href={`/admin/clients/${client.id}`} className="hover:underline">{client.name}</Link>} title="Edit client" />
        <Alert tone="info" title={heldByAgency(client.agency?.name)}>
          This traveller belongs to their agency and has no upcoming trip, so their details are not shown or edited here. Ask the agency to update them.
        </Alert>
      </div>
    );
  }
  const agencies = await loadAgencyOptions(client.agencyId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        eyebrow={
          <Link
            href={`/admin/clients/${client.id}`}
            className="hover:underline"
          >
            {client.name}
          </Link>
        }
        title="Edit client"
      />
      <ClientForm
        values={{
          id: client.id,
          name: client.name,
          email: client.email,
          phone: client.phone ?? "",
          dateOfBirth: toDateInputValue(client.dateOfBirth),
          addressLine: client.addressLine ?? "",
          city: client.city ?? "",
          postcode: client.postcode ?? "",
          country: client.country ?? "",
          status: client.status,
          relationshipManagerId: client.relationshipManagerId ?? "",
          generalPreferences: client.generalPreferences ?? "",
          agencyId: client.agencyId ?? "",
          marketingOptIn: client.marketingOptIn ? "on" : "",
        }}
        staff={staff}
        agencies={agencies}
        action={updateClientAction.bind(null, client.id)}
        submitLabel="Save changes"
      />
    </div>
  );
}
