import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatLongDate } from "@/domain/shared/dates";
import { invoiceLayout, PAGE, type InvoiceForLayout } from "@/domain/billing/layout";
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

/** Draws the invoice as laid out; no clever typesetting, just the steps. */
export async function invoicePdf(inv: InvoiceView): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${inv.kind === "INVOICE" ? "Invoice" : "Credit note"} ${inv.number}`);
  doc.setProducer("Aal Care");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const steps of invoiceLayout(layoutInput(inv))) {
    const page = doc.addPage([PAGE.width, PAGE.height]);
    for (const s of steps) {
      if (s.op === "rule") {
        page.drawLine({ start: { x: PAGE.margin, y: s.y }, end: { x: PAGE.width - PAGE.margin, y: s.y }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
        continue;
      }
      const font = s.bold ? bold : regular;
      // Standard fonts cover Latin-1 only; anything else becomes "?" rather than failing the download.
      const text = s.text.replace(/[^\x20-\x7e -ÿ]/g, "?");
      const x = s.right ? s.x - font.widthOfTextAtSize(text, s.size) : s.x;
      page.drawText(text, { x, y: s.y, size: s.size, font, color: s.grey ? rgb(0.4, 0.4, 0.4) : rgb(0.1, 0.1, 0.1) });
    }
  }
  return doc.save();
}
