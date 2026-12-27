// Add page numbers to a PDF with pdf-lib. Numbers are drawn into each page at
// the chosen corner or edge, and stay upright and in place on rotated pages.
import { describePdfError } from "@/lib/mergePdf";
import { renumberUpdatedObjects } from "@/lib/pdfGenerations";
import { SITE } from "@/lib/site";

export type PnVertical = "top" | "bottom";
export type PnHorizontal = "left" | "center" | "right";
export type PnFormat = "n" | "page-n" | "n-of-total" | "page-n-of-total";
export type PnSize = "small" | "medium" | "large";

export type PageNumberOptions = {
  vertical: PnVertical;
  horizontal: PnHorizontal;
  format: PnFormat;
  size: PnSize;
  startAt: number; // number shown on the first numbered page
  pages: number[] | null; // pages to number (1-based); null = all pages
};

/** Font size in points on an A4/Letter page; scaled for larger or smaller pages. */
export const SIZE_PT: Record<PnSize, number> = { small: 9, medium: 11, large: 14 };
/** Distance from the page edge as a share of the page's shorter side (also used by the preview). */
export const MARGIN_FRACTION = 0.05;

/** Text for one page. `n` is the number shown, `total` the number shown on the last numbered page. */
export function formatPageNumber(format: PnFormat, n: number, total: number): string {
  switch (format) {
    case "n":
      return String(n);
    case "page-n":
      return `Page ${n}`;
    case "n-of-total":
      return `${n} / ${total}`;
    case "page-n-of-total":
      return `Page ${n} of ${total}`;
  }
}

/** The number each numbered page shows: the first shows `startAt`, and each next numbered page one more. */
export function pageLabels(pages: number[], startAt: number): { page: number; n: number }[] {
  return pages.map((p, i) => ({ page: p, n: startAt + i }));
}

const norm = (deg: number) => (((Math.round(deg / 90) * 90) % 360) + 360) % 360;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Convert a point as the reader sees the page (origin bottom-left) to the page's own coordinates. */
function toPageSpace(dx: number, dy: number, rot: number, box: { x: number; y: number; width: number; height: number }) {
  const { x, y, width: W, height: H } = box;
  if (rot === 90) return { x: x + W - dy, y: y + dx };
  if (rot === 180) return { x: x + W - dx, y: y + H - dy };
  if (rot === 270) return { x: x + dy, y: y + H - dx };
  return { x: x + dx, y: y + dy };
}

export async function addPageNumbers(
  file: File,
  o: PageNumberOptions,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<Blob | null> {
  const { PDFDocument, StandardFonts, rgb, degrees } = await import("pdf-lib");
  let doc;
  try {
    doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (e) {
    throw new Error(`This PDF ${describePdfError(e)}`);
  }
  await renumberUpdatedObjects(doc); // files changed after creation would otherwise save broken for Acrobat

  const font = await doc.embedFont(StandardFonts.Helvetica);
  const all = doc.getPages();
  const targets = (o.pages ?? all.map((_, i) => i + 1)).filter((p) => p >= 1 && p <= all.length);
  const labels = pageLabels(targets, o.startAt);
  const total = labels.length ? labels[labels.length - 1].n : 0;

  for (let i = 0; i < labels.length; i++) {
    if (isCancelled()) return null;
    onProgress(i, labels.length);
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0));

    const page = all[labels[i].page - 1];
    const box = page.getCropBox();
    const rot = norm(page.getRotation().angle);
    const dispW = rot % 180 ? box.height : box.width;
    const dispH = rot % 180 ? box.width : box.height;
    const short = Math.min(dispW, dispH);
    const size = SIZE_PT[o.size] * clamp(short / 595, 0.5, 4);
    const margin = short * MARGIN_FRACTION;
    const text = formatPageNumber(o.format, labels[i].n, total);
    const w = font.widthOfTextAtSize(text, size);

    // Start of the text's baseline, as the reader sees the page
    const dx = o.horizontal === "left" ? margin : o.horizontal === "right" ? dispW - margin - w : (dispW - w) / 2;
    const dy = o.vertical === "bottom" ? margin : dispH - margin - size * 0.72; // 0.72 ≈ height of digits
    const at = toPageSpace(dx, dy, rot, box);
    page.drawText(text, { x: at.x, y: at.y, size, font, color: rgb(0.1, 0.1, 0.1), rotate: degrees(rot) });
  }

  onProgress(labels.length, labels.length);
  doc.setProducer(`${SITE.name} (pdf-lib)`);
  const bytes = await doc.save({ useObjectStreams: true });
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
