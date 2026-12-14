import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { PAGE, type Step } from "@/domain/billing/layout";

/** Draws laid-out pages; no clever typesetting, just the steps. */
export async function drawPdf(pages: Step[][], meta: { title: string; producer: string }): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(meta.title);
  doc.setProducer(meta.producer);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const steps of pages) {
    const page = doc.addPage([PAGE.width, PAGE.height]);
    for (const s of steps) {
      if (s.op === "rule") {
        page.drawLine({ start: { x: PAGE.margin, y: s.y }, end: { x: PAGE.width - PAGE.margin, y: s.y }, thickness: 0.5, color: rgb(0.7, 0.7, 0.7) });
        continue;
      }
      const font = s.bold ? bold : regular;
      // Standard fonts cover Latin-1 only; anything else becomes "?" rather than failing the download.
      const text = s.text.replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
      const x = s.right ? s.x - font.widthOfTextAtSize(text, s.size) : s.x;
      page.drawText(text, { x, y: s.y, size: s.size, font, color: s.grey ? rgb(0.4, 0.4, 0.4) : rgb(0.1, 0.1, 0.1) });
    }
  }
  return doc.save();
}

/** A PDF download: always an attachment, never cached. */
export function pdfResponse(bytes: Uint8Array, fileName: string) {
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
