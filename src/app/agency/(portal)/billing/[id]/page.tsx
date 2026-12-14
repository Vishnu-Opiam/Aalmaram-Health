import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoiceDocument } from "@/components/billing/invoice-document";
import { AppLink as Link, PageHeader } from "@/components/ui/primitives";
import { requireAgencyPage } from "@/lib/auth/guards";
import { loadInvoice } from "@/lib/services/billing";

export const metadata: Metadata = { title: "Invoice" };

export default async function AgencyInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAgencyPage();
  const invoice = await loadInvoice((await params).id, { agencyId: user.agency.id });
  if (!invoice) notFound();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={
          <Link href="/agency/billing" prefetch={false} className="underline">
            Billing
          </Link>
        }
        title={`${invoice.kind === "INVOICE" ? "Invoice" : "Credit note"} ${invoice.number}`}
      />
      <InvoiceDocument invoice={invoice} pdfHref={`/agency/billing/${invoice.id}/pdf`} />
    </div>
  );
}
