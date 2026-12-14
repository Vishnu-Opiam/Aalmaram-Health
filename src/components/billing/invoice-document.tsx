import { Download } from "lucide-react";
import { Badge, buttonClasses } from "@/components/ui/primitives";
import { INVOICE_STATUS_LABELS } from "@/domain/billing/invoice";
import { formatGbp } from "@/domain/health-check/pricing";
import { formatLongDate } from "@/domain/shared/dates";
import type { InvoiceView } from "@/lib/services/billing";

const LINE_NOTE = { PACKAGE_PARTNER_COST: "Vendor cost, at cost", ADDON_VENDOR_COST: "Vendor cost, at cost", FEE: "Our fee", ADJUSTMENT: null } as const;

/** An invoice or credit note as printed, for staff and the agency alike. Shows only what the PDF shows. */
export function InvoiceDocument({ invoice, pdfHref }: { invoice: InvoiceView; pdfHref: string }) {
  const isInvoice = invoice.kind === "INVOICE";
  const money = (v: Parameters<typeof formatGbp>[0]) => formatGbp(v, { pence: true });
  return (
    <article className="space-y-8 rounded-lg border border-sand-200 bg-white p-6 text-sm sm:p-10" aria-label={`${isInvoice ? "Invoice" : "Credit note"} ${invoice.number}`}>
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-lg font-semibold text-ink-900">{invoice.company.name}</p>
          <p className="whitespace-pre-line text-ink-500">{invoice.company.address}</p>
          <p className="text-ink-500">{invoice.company.email}</p>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold tracking-wide text-ink-900">{isInvoice ? "INVOICE" : "CREDIT NOTE"}</p>
          <p>No. {invoice.number}</p>
          <p>Issued {formatLongDate(invoice.issuedAt)}</p>
          {isInvoice ? <p>Due {formatLongDate(invoice.dueAt)}</p> : <p>Credits {invoice.credits?.number}</p>}
          <Badge tone={invoice.status === "PAID" ? "success" : invoice.status === "VOID" ? "neutral" : "warning"} className="mt-2">
            {INVOICE_STATUS_LABELS[invoice.status]}
          </Badge>
        </div>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Bill to</p>
          <p className="font-medium text-ink-900">{invoice.billToSnapshot.name}</p>
          {invoice.billToSnapshot.lines.map((l) => (
            <p key={l} className="text-ink-600">
              {l}
            </p>
          ))}
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Trip</p>
          <p className="font-medium text-ink-900">{invoice.trip.name}</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left">
          <thead>
            <tr className="border-b border-sand-200 text-xs uppercase tracking-wide text-ink-500">
              <th scope="col" className="py-2 font-medium">Description</th>
              <th scope="col" className="py-2 text-right font-medium">Qty</th>
              <th scope="col" className="py-2 text-right font-medium">Unit</th>
              <th scope="col" className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((l) => (
              <tr key={l.position} className="border-b border-sand-100 align-top">
                <td className="py-3 pr-4">
                  <p className="text-ink-900">{l.description}</p>
                  {l.unitCostLocal && l.costCurrency ? (
                    <p className="text-xs text-ink-500">
                      Vendor&rsquo;s price {l.costCurrency} {l.unitCostLocal.toFixed(2)} at {(invoice.rates as Record<string, string>)[l.costCurrency]} {l.costCurrency} per £
                    </p>
                  ) : (
                    LINE_NOTE[l.kind] && <p className="text-xs text-ink-500">{LINE_NOTE[l.kind]}</p>
                  )}
                </td>
                <td className="py-3 text-right tabular-nums">{l.quantity}</td>
                <td className="py-3 text-right tabular-nums">{money(l.unitAmountGbp)}</td>
                <td className="py-3 text-right tabular-nums">{money(l.amountGbp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="ml-auto grid max-w-xs grid-cols-2 gap-1 text-right">
        <dt className="font-medium">{isInvoice ? "Total" : "Credit"}</dt>
        <dd className="font-medium tabular-nums">{money(invoice.totalGbp)}</dd>
        {isInvoice && invoice.paidGbp.gt(0) && (
          <>
            <dt className="text-ink-600">Paid</dt>
            <dd className="tabular-nums">−{money(invoice.paidGbp)}</dd>
          </>
        )}
        {isInvoice && invoice.creditedGbp.gt(0) && (
          <>
            <dt className="text-ink-600">Credited</dt>
            <dd className="tabular-nums">−{money(invoice.creditedGbp)}</dd>
          </>
        )}
        {isInvoice && (
          <>
            <dt className="font-semibold">{invoice.outstandingGbp.lt(0) ? "Refund due" : "To pay"}</dt>
            <dd className="font-semibold tabular-nums">{money(invoice.outstandingGbp.abs())}</dd>
          </>
        )}
      </dl>

      {isInvoice && invoice.status !== "VOID" && (
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">When to pay</p>
            <ul className="mt-1 space-y-1">
              {invoice.schedule.map((s) => (
                <li key={s.kind}>
                  {s.kind === "DEPOSIT" ? "Deposit" : invoice.schedule.length > 1 ? "Balance" : "Full amount"}: {money(s.amountGbp)} by {formatLongDate(s.dueAt)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">How to pay</p>
            <p className="mt-1 whitespace-pre-line">{invoice.howToPay}</p>
          </div>
        </div>
      )}

      <a href={pdfHref} className={buttonClasses("secondary", "sm")} download>
        <Download className="h-4 w-4" aria-hidden="true" /> Download PDF
      </a>
    </article>
  );
}
