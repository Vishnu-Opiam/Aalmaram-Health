import "server-only";
import { invoicePdf } from "@/lib/pdf/invoice";
import type { InvoiceView } from "@/lib/services/billing";

export async function invoicePdfResponse(invoice: InvoiceView) {
  const bytes = await invoicePdf(invoice);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
