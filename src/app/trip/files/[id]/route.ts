import { getCurrentClient } from "@/lib/auth/guards";
import { openTravellerFile } from "@/lib/services/files";

/** A travel document of the signed-in traveller's own trip (AC7.6); anything else is a 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const client = await getCurrentClient();
  const file = client ? await openTravellerFile((await params).id, client.id) : null;
  if (!file) return new Response("Not found", { status: 404 });
  const body = Buffer.isBuffer(file.object.body) ? new Uint8Array(file.object.body) : file.object.body;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      // Always a download: a PDF or image never renders inside our origin.
      "Content-Disposition": `attachment; filename="${file.fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
