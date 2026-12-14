import "server-only";
import { formatLongDate } from "@/domain/shared/dates";
import { invoiceLayout, type InvoiceForLayout } from "@/domain/billing/layout";
import { drawPdf } from "./draw";
import type { InvoiceView } from "@/lib/services/billing";

export function layoutInput(inv: InvoiceView): InvoiceForLayout {
  return {
    kind: inv.kind,
    number: inv.number,
    issuedAt: formatLongDate(inv.issuedAt),
    dueAt: formatLongDate(inv.dueAt),
    creditsNumber: inv.credits?.number ?? null,
    tripName: inv.trip.name,
    company: inv.company,
    billTo: inv.billToSnapshot,
    lines: inv.lines.map((l) => ({
      kind: l.kind,
      description: l.description,
      quantity: l.quantity,
      unitCostLocal: l.unitCostLocal?.toFixed(2) ?? null,
      costCurrency: l.costCurrency,
      unitAmountGbp: l.unitAmountGbp.toFixed(2),
      amountGbp: l.amountGbp.toFixed(2),
    })),
    rates: inv.rates as Record<string, string>,
    totalGbp: inv.totalGbp.toFixed(2),
    paidGbp: inv.paidGbp.toFixed(2),
    creditedGbp: inv.creditedGbp.toFixed(2),
    outstandingGbp: inv.outstandingGbp.toFixed(2),
    schedule: inv.schedule.map((s) => ({ kind: s.kind, amountGbp: s.amountGbp.toFixed(2), dueAt: formatLongDate(s.dueAt) })),
    howToPay: inv.howToPay,
  };
}

export function invoicePdf(inv: InvoiceView): Promise<Uint8Array> {
  return drawPdf(invoiceLayout(layoutInput(inv)), { title: `${inv.kind === "INVOICE" ? "Invoice" : "Credit note"} ${inv.number}`, producer: "Aal Care" });
}
