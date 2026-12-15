import type { Metadata } from "next";
import { Badge, Card, EmptyState, PageHeader, AppLink as Link, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatShortDate } from "@/domain/shared/dates";
import { requireAgencyPage } from "@/lib/auth/guards";
import { listInvoices } from "@/lib/services/billing";
import { param } from "@/lib/utils";
import { Pager } from "@/components/admin/pager";
import { pageOf, pageRequest } from "@/domain/shared/pagination";

export const metadata: Metadata = { title: "Billing" };

/** The agency's invoices and credit notes (AC6.5): one invoice per trip, paid to Aal Care in pounds. */
export default async function AgencyBillingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireAgencyPage();
  const paging = pageRequest(param(await searchParams, "page"));
  const { rows: invoices, page, hasNext } = pageOf(await listInvoices({ agencyId: user.agency.id }, paging), paging);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user.agency.name} title="Billing" description="One invoice per trip: clinic and vendor costs at cost, our fee shown separately. Your own suppliers are never on it." />
      <Card>
        {invoices.length === 0 ? (
          <EmptyState title="No invoices yet" description="An invoice appears here once you approve a trip and Aal Care issues it." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Number</Th>
                <Th>Trip</Th>
                <Th>Next due</Th>
                <Th className="text-right">Total</Th>
                <Th className="text-right">Still owed</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const paidSoFar = inv.paidGbp;
                let covered = paidSoFar;
                const next = inv.schedule.find((s) => {
                  if (covered.gte(s.amountGbp)) {
                    covered = covered.minus(s.amountGbp);
                    return false;
                  }
                  return true;
                });
                return (
                  <Tr key={inv.id}>
                    <Td>
                      <Link href={`/agency/billing/${inv.id}`} prefetch={false} className="font-medium whitespace-nowrap underline">
                        {inv.kind === "CREDIT_NOTE" ? "Credit note " : ""}
                        {inv.number}
                      </Link>
                    </Td>
                    <Td>{inv.trip.name}</Td>
                    <Td>{inv.kind === "INVOICE" && next && (inv.status === "ISSUED" || inv.status === "PART_PAID") ? formatShortDate(next.dueAt) : "-"}</Td>
                    <Td className="text-right tabular-nums">{formatGbp(inv.totalGbp, { pence: true })}</Td>
                    <Td className="text-right tabular-nums">
                      {inv.kind === "INVOICE" && inv.status !== "VOID" ? formatGbp(inv.outstandingGbp.lt(0) ? 0 : inv.outstandingGbp, { pence: true }) : "-"}
                    </Td>
                    <Td>
                      <Badge tone={inv.status === "PAID" ? "success" : inv.status === "VOID" || inv.status === "CREDITED" ? "neutral" : "warning"}>
                        {INVOICE_STATUS_LABELS[inv.status]}
                      </Badge>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pager path="/agency/billing" page={page} hasNext={hasNext} />
      </Card>
    </div>
  );
}
