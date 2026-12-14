import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { requireClientPage } from "@/lib/auth/guards";
import { loadInvoice } from "@/lib/services/billing";

export const metadata: Metadata = { title: "Invoice" };

/** A direct traveller's own invoice (AC7.5). An agency's traveller is invoiced by their agency, never here. */
export default async function TravellerInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const client = await requireClientPage();
  const invoice = await loadInvoice((await params).id, { clientId: client.id });
  if (!invoice) notFound();
  return (
    <>
      <header className="pk-night py-12 md:py-16">
        <div className="pk-frame">
          <a href="/trip/documents" className="pk-label inline-flex min-h-12 items-center underline underline-offset-4">
            Documents
          </a>
          <h1 className="pk-h1 mt-2">
            {invoice.kind === "INVOICE" ? "Invoice" : "Credit note"} {invoice.number}
          </h1>
        </div>
      </header>
      <div className="pk-paper pb-16 pt-10 md:pb-24 md:pt-14">
        <div className="pk-frame">
          <InvoiceDocument invoice={invoice} pdfHref={`/trip/invoices/${invoice.id}/pdf`} />
        </div>
      </div>
    </>
  );
}
