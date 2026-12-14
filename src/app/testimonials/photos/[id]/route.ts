import { openTestimonialPhoto } from "@/lib/services/feedback";

/**
 * A photo on a published testimonial (AC8.5). Public, but only while the quote
 * is approved and the traveller's photo consent stands; every other file is a
 * 404. Short cache, so a withdrawal takes effect within minutes.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const file = await openTestimonialPhoto((await params).id);
  // Only images are ever stored for feedback (sniffed on upload); shown inline on the site.
  if (!file || !file.contentType.startsWith("image/")) return new Response("Not found", { status: 404 });
  const body = Buffer.isBuffer(file.object.body) ? new Uint8Array(file.object.body) : file.object.body;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
