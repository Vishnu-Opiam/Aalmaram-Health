import type { Metadata } from "next";
import { AppLink as Link, Badge, ButtonLink, Card, EmptyState, PageHeader, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { AGENCY_STATUS_LABELS } from "@/domain/agencies/status";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { AGENCY_STATUS_TONE } from "./status";

export const metadata: Metadata = { title: "Agencies" };

export default async function AgenciesPage() {
  await requireUserPage("/admin/agencies");
  const agencies = await prisma.agency.findMany({
    orderBy: [{ status: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      status: true,
      brandingMode: true,
      _count: { select: { clients: true, trips: true, users: { where: { status: "ACTIVE" } } } },
    },
  });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Agencies"
        title="Partner agencies"
        description="Agencies that plan health check trips for their own travellers."
        actions={<ButtonLink href="/admin/agencies/new">New agency</ButtonLink>}
      />
      <Card>
        {agencies.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No agencies yet" description="Create one from a qualified agency request, or add one here." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Agency</Th>
                <Th>Status</Th>
                <Th>Brand</Th>
                <Th className="text-right">People</Th>
                <Th className="text-right">Travellers</Th>
                <Th className="text-right">Trips</Th>
              </tr>
            </thead>
            <tbody>
              {agencies.map((a) => (
                <Tr key={a.id}>
                  <Td>
                    <Link href={`/admin/agencies/${a.id}`} className="font-medium text-ink-900 hover:underline">
                      {a.name}
                    </Link>
                  </Td>
                  <Td>
                    <Badge tone={AGENCY_STATUS_TONE[a.status]}>{AGENCY_STATUS_LABELS[a.status]}</Badge>
                  </Td>
                  <Td className="text-ink-600">{a.brandingMode === "OWN_BRAND" ? "Own brand" : "Co-branded"}</Td>
                  <Td className="text-right tabular-nums">{a._count.users}</Td>
                  <Td className="text-right tabular-nums">{a._count.clients}</Td>
                  <Td className="text-right tabular-nums">{a._count.trips}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
