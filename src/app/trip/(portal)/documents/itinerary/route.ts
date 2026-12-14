import { itineraryLayout } from "@/domain/trips/itinerary-layout";
import { loadBuilderTrip } from "@/domain/trips/queries";
import { loadPortalBrand, loadPortalTrips, pickTrip } from "@/domain/trips/portal";
import { longDay } from "@/components/portal/days/plan";
import { dateRange } from "@/components/portal/my-trip/moment";
import { getCurrentClient } from "@/lib/auth/guards";
import { drawPdf, pdfResponse } from "@/lib/pdf/draw";

/** The traveller's own itinerary as a PDF (AC7.6): times, titles and places, nothing internal. */
export async function GET(request: Request) {
  const client = await getCurrentClient();
  if (!client) return new Response("Not found", { status: 404 });
  const trips = await loadPortalTrips(client.id);
  const current = pickTrip(trips, new URL(request.url).searchParams.get("trip") ?? undefined);
  const [trip, brand] = await Promise.all([
    current ? loadBuilderTrip(current.id, { kind: "client", clientId: client.id }) : null,
    loadPortalBrand(client.id),
  ]);
  if (!trip) return new Response("Not found", { status: 404 });
  const bytes = await drawPdf(
    itineraryLayout({
      brand: brand.endorsement ? `${brand.displayName} ${brand.endorsement}` : brand.displayName,
      tripName: trip.name,
      dates: dateRange(trip.startDate, trip.endDate),
      days: trip.days.map((d) => ({
        label: `Day ${d.dayNumber} · ${longDay(d.key)}`,
        items: d.blocks.map((b) => ({ time: b.time, title: b.title, place: [b.place.name, b.branchLabel ?? b.place.city].filter(Boolean).join(", ") })),
      })),
      footer: trip.name,
    }),
    { title: trip.name, producer: brand.displayName },
  );
  return pdfResponse(bytes, "itinerary.pdf");
}
