// OCR PDF: makes a scanned PDF searchable. Each scanned page is read with
// Tesseract (lib/ocr.ts) and an invisible text layer is placed exactly over it.
// The page itself is not changed or re-compressed, so it looks the same, but
// its text can now be searched, selected and copied. Runs in the browser.
import { describePdfError } from "@/lib/mergePdf";
import { renumberUpdatedObjects } from "@/lib/pdfGenerations";
import { createOcr, OCR_SCALE, type OcrProgress } from "@/lib/ocr";
import { describePdfjsError, openPdf, renderPage } from "@/lib/pdfRender";
import { SITE } from "@/lib/site";

const MIN_TEXT_CHARS = 20; // a page with more real text than this doesn't need OCR

type Box = { x: number; y: number; width: number; height: number };

/**
 * Where to draw the text layer (made in the page's displayed orientation) so it
 * lines up with the page in every viewer, including pages with a /Rotate setting.
 * Exported for testing.
 */
export function overlayPlacement(box: Box, rotation: number, layer: { width: number; height: number }) {
  const rot = (((Math.round(rotation / 90) * 90) % 360) + 360) % 360;
  const shownW = rot % 180 ? box.height : box.width;
  const shownH = rot % 180 ? box.width : box.height;
  const xScale = shownW / layer.width;
  const yScale = shownH / layer.height;
  // Rotating the layer by the page's own rotation cancels it out on screen
  const origin =
    rot === 90
      ? { x: box.x + box.width, y: box.y }
      : rot === 180
        ? { x: box.x + box.width, y: box.y + box.height }
        : rot === 270
          ? { x: box.x, y: box.y + box.height }
          : { x: box.x, y: box.y };
  return { ...origin, xScale, yScale, rotate: rot };
}

export type SearchableResult = { blob: Blob; ocrPages: number; skippedPages: number };

export async function makeSearchablePdf(
  file: File,
  langs: string[],
  skipTextPages: boolean,
  onProgress: (p: OcrProgress) => void,
  isCancelled: () => boolean,
): Promise<SearchableResult | null> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  let target;
  try {
    target = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (e) {
    throw new Error(`This PDF ${describePdfError(e)}`);
  }
  await renumberUpdatedObjects(target); // files changed after creation would otherwise save broken for Acrobat
  let opened;
  try {
    opened = await openPdf(file);
  } catch (e) {
    throw new Error(describePdfjsError(e));
  }
  const { doc, close } = opened;
  let current = "";
  const ocr = await createOcr(langs, onProgress, () => current);
  try {
    let ocrPages = 0;
    let skippedPages = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      if (isCancelled()) return null;
      const pdfjsPage = await doc.getPage(p);
      if (skipTextPages) {
        const content = await pdfjsPage.getTextContent();
        const chars = (content.items as { str?: string }[]).reduce((n, it) => n + (it.str?.trim().length ?? 0), 0);
        if (chars > MIN_TEXT_CHARS) {
          skippedPages++;
          continue;
        }
      }
      current = `Reading page ${p} of ${doc.numPages}`;
      onProgress({ message: current, progress: 0 });
      const { blob } = await renderPage(doc, p, OCR_SCALE, "image/png");
      const layerBytes = await ocr.recognizePdf(blob);
      if (isCancelled()) return null;

      const [layer] = await target.embedPdf(layerBytes, [0]);
      const page = target.getPage(p - 1);
      const place = overlayPlacement(page.getCropBox(), page.getRotation().angle, layer);
      page.drawPage(layer, { x: place.x, y: place.y, xScale: place.xScale, yScale: place.yScale, rotate: degrees(place.rotate) });
      pdfjsPage.cleanup();
      ocrPages++;
    }
    target.setProducer(`${SITE.name} (pdf-lib, Tesseract OCR)`);
    const bytes = await target.save({ useObjectStreams: true });
    return { blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), ocrPages, skippedPages };
  } finally {
    await ocr.terminate();
    await close();
  }
}
