import { ActionButton } from "@/components/admin/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { Alert, AppLink as Link, Badge, Card, CardHeader, Field, Input, Select, Table, Td, Th, Tr } from "@/components/ui/primitives";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatLongDate, toDateInputValue } from "@/domain/shared/dates";
import type { loadStaffTripBilling } from "@/lib/services/billing";
import {
  decideCancellationAction,
  issueInvoiceAction,
  quoteCancellationAction,
  recordMoneyOutAction,
  recordPaymentAction,
  setDepositWaivedAction,
  voidInvoiceAction,
} from "@/app/admin/billing/actions";

type Billing = Awaited<ReturnType<typeof loadStaffTripBilling>>;

const DEPOSIT_TEXT = {
  "no-invoice": "No invoice yet.",
  due: "Waiting for the deposit. Booking starts by itself once it is recorded.",
  paid: "Deposit received.",
  waived: "An admin let booking start before the deposit.",
} as const;

/**
 * Billing on the admin trip page (AC6): the invoice and its instalments,
 * payments received, the deposit gate, whole-trip cancellation and the
 * trip's client money. Staff only.
 */
export function TripBilling({ tripId, billing }: { tripId: string; billing: Billing }) {
  const today = toDateInputValue(new Date());
  const live = billing.invoices.find((i) => i.kind === "INVOICE" && i.status !== "VOID") ?? null;
  const canIssue = !live && billing.status !== null && ["AWAITING_PAYMENT", "BOOKING", "READY", "IN_PROGRESS"].includes(billing.status);
  const cancellable = live && ["ISSUED", "PART_PAID", "PAID"].includes(live.status) && billing.status !== "CANCELLED" && billing.status !== "COMPLETED" && billing.status !== "IN_PROGRESS";

  return (
    <section id="billing" aria-labelledby="billing-heading" className="space-y-4">
      <h2 id="billing-heading" className="text-sm font-semibold text-ink-900">
        Billing
      </h2>

      {!billing.hasSettings && (
        <Alert tone="warning" title="Billing settings are empty">
          Add the company details and deposit rule in{" "}
          <Link href="/admin/billing" prefetch={false} className="underline">
            Billing
          </Link>{" "}
          before issuing invoices.
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Invoices" description="Built from the approved proposal: vendor costs at cost, our fee on its own line. Agency suppliers are never invoiced." />
          <div className="space-y-4 p-5 text-sm">
            {billing.invoices.length === 0 && <p className="text-ink-600">No invoices yet.</p>}
            {billing.invoices.map((inv) => (
              <div key={inv.id} className="space-y-3 rounded-md border border-sand-200 p-4" aria-label={`Invoice ${inv.number}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink-900">
                    <Link href={`/admin/invoices/${inv.id}`} prefetch={false} className="underline">
                      {inv.kind === "INVOICE" ? "Invoice" : "Credit note"} {inv.number}
                    </Link>{" "}
                    · {formatGbp(inv.totalGbp, { pence: true })}
                  </p>
                  <Badge tone={inv.status === "PAID" ? "success" : inv.status === "VOID" ? "neutral" : inv.status === "CREDITED" ? "info" : "warning"}>
                    {INVOICE_STATUS_LABELS[inv.status]}
                  </Badge>
                </div>
                {inv.kind === "INVOICE" && (
                  <>
                    <ul className="text-ink-700">
                      {inv.schedule.map((s) => (
                        <li key={s.kind}>
                          {s.kind === "DEPOSIT" ? "Deposit" : inv.schedule.length > 1 ? "Balance" : "Full amount"} {formatGbp(s.amountGbp, { pence: true })} by {formatLongDate(s.dueAt)}
                        </li>
                      ))}
                    </ul>
                    <p className="text-ink-600">
                      Paid {formatGbp(inv.paidGbp, { pence: true })}
                      {inv.creditedGbp.gt(0) && <> · credited {formatGbp(inv.creditedGbp, { pence: true })}</>} ·{" "}
                      {inv.outstandingGbp.lt(0) ? (
                        <strong className="text-danger-600">refund due {formatGbp(inv.outstandingGbp.abs(), { pence: true })}</strong>
                      ) : (
                        <>still owed {formatGbp(inv.outstandingGbp, { pence: true })}</>
                      )}
                    </p>
                    {inv.payments.length > 0 && (
                      <ul className="text-xs text-ink-500">
                        {inv.payments.map((p) => (
                          <li key={p.id}>
                            {formatGbp(p.amountGbp, { pence: true })} received {formatLongDate(p.receivedAt)} by {p.method === "BANK_TRANSFER" ? "bank transfer" : p.method.toLowerCase()}
                            {p.providerReference && <> · ref {p.providerReference}</>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {(inv.status === "ISSUED" || inv.status === "PART_PAID") && (
                      <details className="rounded-md border border-sand-200 p-3">
                        <summary className="cursor-pointer font-medium">Record a payment</summary>
                        <ActionForm action={recordPaymentAction.bind(null, inv.id, tripId)} submitLabel="Record payment" size="sm" className="mt-3 grid gap-3 sm:grid-cols-2">
                          <Field label="Amount (£)" htmlFor={`amount-${inv.id}`} required>
                            <Input id={`amount-${inv.id}`} name="amountGbp" inputMode="decimal" defaultValue={inv.outstandingGbp.toFixed(2)} required />
                          </Field>
                          <Field label="Received on" htmlFor={`received-${inv.id}`} required>
                            <Input id={`received-${inv.id}`} name="receivedOn" type="date" defaultValue={today} required />
                          </Field>
                          <Field label="How" htmlFor={`method-${inv.id}`}>
                            <Select id={`method-${inv.id}`} name="method" defaultValue="BANK_TRANSFER">
                              <option value="BANK_TRANSFER">Bank transfer</option>
                              <option value="CARD">Card</option>
                              <option value="OTHER">Other</option>
                            </Select>
                          </Field>
                          <Field label="Bank reference" htmlFor={`ref-${inv.id}`}>
                            <Input id={`ref-${inv.id}`} name="reference" />
                          </Field>
                        </ActionForm>
                      </details>
                    )}
                    {inv.status === "ISSUED" && (
                      <ActionButton action={voidInvoiceAction.bind(null, inv.id, tripId)} fields={{}} variant="ghost" confirm={`Void invoice ${inv.number}? Its number stays used.`}>
                        Void this invoice
                      </ActionButton>
                    )}
                  </>
                )}
              </div>
            ))}
            {canIssue && (
              <ActionButton action={issueInvoiceAction.bind(null, tripId)} fields={{}} variant="primary" pendingLabel="Issuing…" confirm="Issue the invoice? The agency sees it straight away.">
                Issue invoice
              </ActionButton>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Deposit" description="Booking starts only once the deposit is in." />
            <div className="space-y-3 p-5 text-sm">
              <p className="text-ink-700">{DEPOSIT_TEXT[billing.deposit]}</p>
              {billing.status === "AWAITING_PAYMENT" &&
                (billing.depositWaivedAt ? (
                  <ActionButton action={setDepositWaivedAction.bind(null, tripId, false)} fields={{}} variant="ghost">
                    Wait for the deposit again
                  </ActionButton>
                ) : (
                  <ActionButton
                    action={setDepositWaivedAction.bind(null, tripId, true)}
                    fields={{}}
                    confirm="Let booking start before the deposit arrives? This is recorded against your name."
                  >
                    Start booking without the deposit
                  </ActionButton>
                ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Client money" description="Held for this trip until paid to vendors or refunded." />
            <dl className="grid grid-cols-2 gap-1 p-5 text-sm">
              <dt className="text-ink-500">Received</dt>
              <dd className="text-right tabular-nums">{formatGbp(billing.ledger.receivedGbp, { pence: true })}</dd>
              <dt className="text-ink-500">Paid to vendors</dt>
              <dd className="text-right tabular-nums">{formatGbp(billing.ledger.vendorPaidGbp, { pence: true })}</dd>
              <dt className="text-ink-500">Refunded</dt>
              <dd className="text-right tabular-nums">{formatGbp(billing.ledger.refundedGbp, { pence: true })}</dd>
              <dt className="font-medium text-ink-900">Held</dt>
              <dd className="text-right font-medium tabular-nums">{formatGbp(billing.ledger.heldGbp, { pence: true })}</dd>
            </dl>
            {billing.ledger.heldGbp.gt(0) && (
              <details className="border-t border-sand-200 p-5 text-sm">
                <summary className="cursor-pointer font-medium">Record money paid out</summary>
                <ActionForm action={recordMoneyOutAction.bind(null, tripId)} submitLabel="Record" size="sm" className="mt-3 space-y-3">
                  <Field label="Paid to" htmlFor="moneyout-kind">
                    <Select id="moneyout-kind" name="kind" defaultValue="VENDOR_PAYMENT">
                      <option value="VENDOR_PAYMENT">A vendor</option>
                      <option value="REFUND">The payer (refund)</option>
                    </Select>
                  </Field>
                  <Field label="Vendor" htmlFor="moneyout-vendor" hint="For a vendor payment.">
                    <Select id="moneyout-vendor" name="vendorId" defaultValue="">
                      <option value="">—</option>
                      {billing.vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Amount (£)" htmlFor="moneyout-amount" required>
                    <Input id="moneyout-amount" name="amountGbp" inputMode="decimal" required />
                  </Field>
                  <Field label="Paid on" htmlFor="moneyout-date" required>
                    <Input id="moneyout-date" name="paidOn" type="date" defaultValue={today} required />
                  </Field>
                  <Field label="Reference" htmlFor="moneyout-ref">
                    <Input id="moneyout-ref" name="reference" />
                  </Field>
                </ActionForm>
              </details>
            )}
          </Card>
        </div>
      </div>

      {(cancellable || billing.cancellation) && (
        <Card>
          <CardHeader title="Cancel the whole trip" description="Works out the refund from each vendor's terms as copied at booking. Nothing changes until you approve." />
          <div className="space-y-4 p-5 text-sm">
            {billing.cancellation ? (
              <>
                <Table>
                  <thead>
                    <tr>
                      <Th>Line</Th>
                      <Th className="text-right">Charged</Th>
                      <Th className="text-right">Refund</Th>
                      <Th>Why</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {billing.cancellation.lines.map((l) => (
                      <Tr key={l.position}>
                        <Td>{l.description}</Td>
                        <Td className="text-right tabular-nums">{formatGbp(l.amountGbp, { pence: true })}</Td>
                        <Td className="text-right tabular-nums">{formatGbp(l.refundGbp, { pence: true })}</Td>
                        <Td className="text-ink-600">{l.reason}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
                <p className="font-medium">Refundable: {formatGbp(billing.cancellation.totalGbp, { pence: true })}</p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton
                    action={decideCancellationAction.bind(null, billing.cancellation.id, tripId, true)}
                    fields={{}}
                    variant="danger"
                    pendingLabel="Cancelling…"
                    confirm="Cancel the trip and every open booking, and issue the credit note? This cannot be undone."
                  >
                    Approve: cancel the trip
                  </ActionButton>
                  <ActionButton action={decideCancellationAction.bind(null, billing.cancellation.id, tripId, false)} fields={{}} variant="ghost">
                    Discard
                  </ActionButton>
                </div>
              </>
            ) : (
              <ActionButton action={quoteCancellationAction.bind(null, tripId)} fields={{}} pendingLabel="Working out…">
                Work out a cancellation
              </ActionButton>
            )}
          </div>
        </Card>
      )}
    </section>
  );
}
