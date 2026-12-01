// Redact PDF: permanently black out parts of pages. Every page with at least
// one box is redrawn as an image with the boxes burned in, so the hidden text
// and images are really gone from the file (not just covered). Pages without
// boxes are copied unchanged, so their text stays selectable.
import { describePdfError } from "@/lib/mergePdf";
import { describePdfjsError, openPdf, renderPage } from "@/lib/pdfRender";
import { SITE } from "@/lib/site";

/** A box as fractions (0–1) of the page as it is shown, from the top-left corner. */
export type RedactBox = { x: number; y: number; w: number; h: number };

const DPI = 200; // sharp enough to read and print
const JPEG_QUALITY = 0.85;

export async function redactPdf(
  file: File,
  boxes: Record<number, RedactBox[]>, // page number (1-based) → boxes
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<{ blob: Blob; redacted: number } | null> {
  const { PDFDocument } = await import("pdf-lib");
  let source;
  try {
    source = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (e) {
    throw new Error(`This PDF ${describePdfError(e)}`);
  }
  let opened;
  try {
    opened = await openPdf(file);
  } catch (e) {
    throw new Error(describePdfjsError(e));
  }
  const { doc, close } = opened;
  try {
    // A new document: the original's title, author and other details are not carried over
    const out = await PDFDocument.create();
    out.setCreator(SITE.name);
    out.setProducer(`${SITE.name} (pdf-lib)`);
    let redacted = 0;

    for (let p = 1; p <= doc.numPages; p++) {
      if (isCancelled()) return null;
      onProgress(p - 1, doc.numPages);
      const list = boxes[p] ?? [];
      if (list.length === 0) {
        const [copy] = await out.copyPages(source, [p - 1]); // untouched page, text stays selectable
        out.addPage(copy);
        continue;
      }
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 1 }); // page size in points, rotation applied
      const burnIn = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.fillStyle = "#000000";
        for (const b of list) {
          // Round outwards by a pixel so no sliver of the hidden content survives
          const x0 = Math.floor(b.x * w) - 1;
          const y0 = Math.floor(b.y * h) - 1;
          ctx.fillRect(x0, y0, Math.ceil((b.x + b.w) * w) + 1 - x0, Math.ceil((b.y + b.h) * h) + 1 - y0);
        }
      };
      const r = await renderPage(doc, p, DPI / 72, "image/jpeg", JPEG_QUALITY, burnIn);
      const img = await out.embedJpg(await r.blob.arrayBuffer());
      out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      page.cleanup();
      redacted++;
    }

    onProgress(doc.numPages, doc.numPages);
    const bytes = await out.save({ useObjectStreams: true });
    return { blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), redacted };
  } finally {
    await close();
  }
}
