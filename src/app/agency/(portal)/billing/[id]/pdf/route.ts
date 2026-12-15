import { getCurrentAgencyUser } from "@/lib/auth/guards";
import { invoicePdfResponse } from "@/lib/pdf/response";
import { loadInvoice } from "@/lib/services/billing";

/** The agency's own invoice as a PDF. Another agency's id is a 404, never a 403. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentAgencyUser();
  if (!user || !user.agreementAccepted) return new Response("Not found", { status: 404 });
  const invoice = await loadInvoice((await params).id, { agencyId: user.agency.id });
  return invoice ? invoicePdfResponse(invoice) : new Response("Not found", { status: 404 });
}
