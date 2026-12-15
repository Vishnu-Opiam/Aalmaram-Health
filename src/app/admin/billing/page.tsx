import type { Metadata } from "next";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, Badge, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, AppLink as Link, Table, Td, Textarea, Th, Tr } from "@/components/ui/primitives";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatShortDate } from "@/domain/shared/dates";
import { tripStatusLabel } from "@/domain/trips/status";
import { requireUserPage } from "@/lib/auth/guards";
import { clientMoneyReport, listInvoices, loadBillingSettings } from "@/lib/services/billing";
import { updateBillingSettingsAction } from "./actions";
import { param } from "@/lib/utils";
import { Pager } from "@/components/admin/pager";
import { pageOf, pageRequest } from "@/domain/shared/pagination";

export const metadata: Metadata = { title: "Billing" };

/** Money across all trips (AC6): client money held per trip, every invoice, and the settings invoices copy. */
export default async function BillingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUserPage("/admin/billing");
  const paging = pageRequest(param(await searchParams, "page"));
  const [settings, report, found] = await Promise.all([loadBillingSettings(), clientMoneyReport(), listInvoices({ all: true }, paging)]);
  const { rows: invoices, page, hasNext } = pageOf(found, paging);
  const money = (v: Parameters<typeof formatGbp>[0]) => formatGbp(v, { pence: true });

  return (
    <div className="space-y-6">
      <PageHeader title="Billing" description="Client money held per trip, every invoice and credit note, and the settings new invoices copy." />

      <Card>
        <CardHeader title="Client money" description="What we hold for each trip: received, less paid to vendors and refunds. Supports keeping it in a separate account; it is a report, not a bank link." />
        {report.rows.length === 0 ? (
          <EmptyState title="No money received yet" description="Trips appear here once a payment is recorded." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Trip</Th>
                <Th>Payer</Th>
                <Th className="text-right">Received</Th>
                <Th className="text-right">To vendors</Th>
                <Th className="text-right">Refunded</Th>
                <Th className="text-right">Held</Th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <Link href={`/admin/trips/${r.id}#billing`} prefetch={false} className="underline">
                      {r.name}
                    </Link>{" "}
                    <span className="text-xs text-ink-500">{tripStatusLabel(r.status)}</span>
                  </Td>
                  <Td>{r.agency?.name ?? r.client.name}</Td>
                  <Td className="text-right tabular-nums">{money(r.receivedGbp)}</Td>
                  <Td className="text-right tabular-nums">{money(r.vendorPaidGbp)}</Td>
                  <Td className="text-right tabular-nums">{money(r.refundedGbp)}</Td>
                  <Td className="text-right font-medium tabular-nums">{money(r.heldGbp)}</Td>
                </Tr>
              ))}
              <Tr>
                <Td className="font-medium">Total</Td>
                <Td />
                <Td className="text-right font-medium tabular-nums">{money(report.totals.receivedGbp)}</Td>
                <Td className="text-right font-medium tabular-nums">{money(report.totals.vendorPaidGbp)}</Td>
                <Td className="text-right font-medium tabular-nums">{money(report.totals.refundedGbp)}</Td>
                <Td className="text-right font-semibold tabular-nums">{money(report.totals.heldGbp)}</Td>
              </Tr>
            </tbody>
          </Table>
        )}
      </Card>

      <Card>
        <CardHeader title="Invoices and credit notes" description="Newest first." />
        {invoices.length === 0 ? (
          <EmptyState title="No invoices yet" description="Issue one from an approved trip's Billing section." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Number</Th>
                <Th>Trip</Th>
                <Th>Issued</Th>
                <Th className="text-right">Total</Th>
                <Th className="text-right">Paid</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <Tr key={i.id}>
                  <Td>
                    <Link href={`/admin/invoices/${i.id}`} prefetch={false} className="whitespace-nowrap underline">
                      {i.kind === "CREDIT_NOTE" ? "Credit note " : ""}
                      {i.number}
                    </Link>
                  </Td>
                  <Td>{i.trip.name}</Td>
                  <Td>{formatShortDate(i.issuedAt)}</Td>
                  <Td className="text-right tabular-nums">{money(i.totalGbp)}</Td>
                  <Td className="text-right tabular-nums">{i.kind === "INVOICE" ? money(i.paidGbp) : "-"}</Td>
                  <Td>
                    <Badge tone={i.status === "PAID" ? "success" : i.status === "VOID" || i.status === "CREDITED" ? "neutral" : "warning"}>{INVOICE_STATUS_LABELS[i.status]}</Badge>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pager path="/admin/billing" page={page} hasNext={hasNext} />
      </Card>

      <Card>
        <CardHeader title="Settings" description="Copied onto each invoice when it is issued: changing them never alters an issued invoice." />
        {settings?.status !== "CONFIRMED" && (
          <div className="px-5 pt-5">
            <Alert tone="warning" title={settings ? "Planning figures" : "Not set yet"}>
              The deposit, balance timing, company details and invoice wording wait on the accountant&rsquo;s advice. Mark them confirmed once agreed.
            </Alert>
          </div>
        )}
        <ActionForm action={updateBillingSettingsAction} submitLabel="Save settings" className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Deposit (% of the invoice)" htmlFor="depositPercent" required>
            <Input id="depositPercent" name="depositPercent" type="number" min={0} max={100} defaultValue={settings?.depositPercent ?? 30} required />
          </Field>
          <Field label="Balance due (weeks before travel)" htmlFor="balanceWeeksBeforeTravel" required>
            <Input id="balanceWeeksBeforeTravel" name="balanceWeeksBeforeTravel" type="number" min={0} max={52} defaultValue={settings?.balanceWeeksBeforeTravel ?? 6} required />
          </Field>
          <Field label="Invoice prefix" htmlFor="invoicePrefix" hint="Numbers read PREFIX-2026-0001." required>
            <Input id="invoicePrefix" name="invoicePrefix" defaultValue={settings?.invoicePrefix ?? "AAL"} required />
          </Field>
          <Field label="Figures are" htmlFor="status">
            <Select id="status" name="status" defaultValue={settings?.status ?? "ASSUMED"}>
              <option value="ASSUMED">Planning figures</option>
              <option value="CONFIRMED">Confirmed</option>
            </Select>
          </Field>
          <Field label="Company name" htmlFor="companyName" required>
            <Input id="companyName" name="companyName" defaultValue={settings?.companyName ?? ""} required />
          </Field>
          <Field label="Accounts email" htmlFor="companyEmail" required>
            <Input id="companyEmail" name="companyEmail" type="email" defaultValue={settings?.companyEmail ?? ""} required />
          </Field>
          <Field label="Address" htmlFor="companyAddress" required>
            <Textarea id="companyAddress" name="companyAddress" rows={3} defaultValue={settings?.companyAddress ?? ""} required />
          </Field>
          <Field label="Bank details for transfers" htmlFor="bankDetails" hint="Printed under “How to pay”." required>
            <Textarea id="bankDetails" name="bankDetails" rows={3} defaultValue={settings?.bankDetails ?? ""} required />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
