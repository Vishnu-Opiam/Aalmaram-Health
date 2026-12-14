import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { AppLink as Link, PageHeader } from "@/components/ui/primitives";
import { requireUserPage } from "@/lib/auth/guards";
import { loadInvoice } from "@/lib/services/billing";

export const metadata: Metadata = { title: "Invoice" };

export default async function AdminInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUserPage(`/admin/invoices/${id}`);
  const invoice = await loadInvoice(id, { staff: true });
  if (!invoice) notFound();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href={`/admin/trips/${invoice.trip.id}#billing`} prefetch={false} className="underline">
            {invoice.trip.name}
          </Link>
        }
        title={`${invoice.kind === "INVOICE" ? "Invoice" : "Credit note"} ${invoice.number}`}
      />
      <InvoiceDocument invoice={invoice} pdfHref={`/admin/invoices/${invoice.id}/pdf`} />
    </div>
  );
}
