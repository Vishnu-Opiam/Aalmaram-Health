import { getCurrentUser } from "@/lib/auth/guards";
import { openFile } from "@/lib/services/files";

/** A stored file, for signed-in staff only; anyone else gets a 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const file = await openFile(id).catch(() => null);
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
