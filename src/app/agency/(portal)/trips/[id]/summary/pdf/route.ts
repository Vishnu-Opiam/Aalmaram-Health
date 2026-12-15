import { drawPdf, pdfResponse } from "@/lib/pdf/draw";
import { BRAND } from "@/lib/brand";
import { summaryLayout } from "@/domain/trips/summary";
import { getCurrentAgencyUser } from "@/lib/auth/guards";
import { loadAgencyTripSummary } from "@/lib/services/after-trip";

/** The agency's trip summary as a PDF (AC8.4). Another agency's trip, or one not finished, is a 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentAgencyUser();
  if (!user || !user.agreementAccepted) return new Response("Not found", { status: 404 });
  const summary = await loadAgencyTripSummary((await params).id, user.agency.id);
  if (!summary) return new Response("Not found", { status: 404 });
  const bytes = await drawPdf(summaryLayout(summary, { name: BRAND }), { title: `Trip summary: ${summary.tripName}`, producer: BRAND });
  return pdfResponse(bytes, "trip-summary.pdf");
}
