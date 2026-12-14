import "server-only";
import { invoicePdf } from "@/lib/pdf/invoice";
import type { InvoiceView } from "@/lib/services/billing";
import { pdfResponse } from "./draw";

export async function invoicePdfResponse(invoice: InvoiceView) {
  return pdfResponse(await invoicePdf(invoice), `${invoice.number}.pdf`);
}
