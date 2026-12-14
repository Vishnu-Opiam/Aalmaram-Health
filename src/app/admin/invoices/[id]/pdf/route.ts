import { getCurrentUser } from "@/lib/auth/guards";
import { invoicePdfResponse } from "@/lib/pdf/response";
import { loadInvoice } from "@/lib/services/billing";

/** An invoice PDF for signed-in staff; anyone else gets a 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return new Response("Not found", { status: 404 });
  const invoice = await loadInvoice((await params).id, { staff: true });
  return invoice ? invoicePdfResponse(invoice) : new Response("Not found", { status: 404 });
}
