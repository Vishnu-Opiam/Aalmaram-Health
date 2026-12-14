import type { Metadata } from "next";
import { AppLink as Link, ButtonLink, Card, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { requireAgencyPage } from "@/lib/auth/guards";
import { agencyScope } from "@/lib/services/agency-scope";

export const metadata: Metadata = { title: "Travellers" };

export default async function TravellersPage() {
  const user = await requireAgencyPage();
  const clients = await agencyScope(user).clients();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title="Travellers" description="Only your agency's travellers appear here."
        actions={<ButtonLink href="/agency/travellers/new">Add a traveller</ButtonLink>}
      />
      <Card>
        {clients.length === 0 ? (
          <EmptyState title="No travellers yet" description="Travellers you add for a health check trip will appear here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Country</Th>
                <Th className="text-right">Trips</Th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <Tr key={c.id}>
                  <Td>
                    <Link href={`/agency/travellers/${c.id}`} className="font-medium text-ink-900 hover:underline">
                      {c.name}
                    </Link>
                  </Td>
                  <Td className="text-ink-600">{c.email}</Td>
                  <Td className="text-ink-600">{c.country ?? "Not set"}</Td>
                  <Td className="text-right tabular-nums">{c._count.trips}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
