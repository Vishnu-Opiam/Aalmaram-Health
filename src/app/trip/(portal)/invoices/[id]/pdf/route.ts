import { getCurrentClient } from "@/lib/auth/guards";
import { invoicePdfResponse } from "@/lib/pdf/response";
import { loadInvoice } from "@/lib/services/billing";

/** A direct traveller's own invoice as a PDF; anyone else's (or an agency's) is a 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const client = await getCurrentClient();
  const invoice = client ? await loadInvoice((await params).id, { clientId: client.id }) : null;
  return invoice ? invoicePdfResponse(invoice) : new Response("Not found", { status: 404 });
}
