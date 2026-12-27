// Page-level PDF operations with pdf-lib: rotate pages and split/extract pages.
// Both are lossless: pages are copied as they are (text stays selectable).
import { describePdfError } from "@/lib/mergePdf";
import { renumberUpdatedObjects } from "@/lib/pdfGenerations";
import { SITE } from "@/lib/site";

async function loadPdf(file: File) {
  const { PDFDocument } = await import("pdf-lib");
  let doc;
  try {
    doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  } catch (e) {
    throw new Error(`This PDF ${describePdfError(e)}`);
  }
  await renumberUpdatedObjects(doc); // files changed after creation would otherwise save broken for Acrobat
  return doc;
}

function toBlob(bytes: Uint8Array) {
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

const norm = (deg: number) => (((Math.round(deg / 90) * 90) % 360) + 360) % 360;

/**
 * Rotate pages. `turns` maps page number (1-based) → extra degrees
 * (90, 180, 270). The rotation is added to whatever the page already had.
 */
export async function rotatePdf(file: File, turns: Record<number, number>): Promise<Blob> {
  const { degrees } = await import("pdf-lib");
  const doc = await loadPdf(file);
  doc.getPages().forEach((page, i) => {
    const extra = norm(turns[i + 1] ?? 0);
    if (extra) page.setRotation(degrees(norm(page.getRotation().angle + extra)));
  });
  doc.setProducer(`${SITE.name} (pdf-lib)`);
  return toBlob(await doc.save({ useObjectStreams: true }));
}

/**
 * "1-3, 5, 8-10" → [[1,2,3],[5],[8,9,10]] (each comma part stays a group,
 * in the order typed). Returns null if anything is invalid.
 */
export function parseRangeGroups(text: string, max: number): number[][] | null {
  const parts = text.split(",").map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const groups: number[][] = [];
  for (const part of parts) {
    const m = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!m) return null;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b > max || a > b) return null;
    groups.push(Array.from({ length: b - a + 1 }, (_, i) => a + i));
  }
  return groups;
}

/** [1..total] cut into chunks of n pages. */
export function chunkPages(total: number, n: number): number[][] {
  const groups: number[][] = [];
  for (let start = 1; start <= total; start += n) {
    groups.push(Array.from({ length: Math.min(n, total - start + 1) }, (_, i) => start + i));
  }
  return groups;
}

/** "pages 1-3" / "page 5" / "pages 1, 4, 7" */
export function describeGroup(pages: number[]): string {
  if (pages.length === 1) return `page ${pages[0]}`;
  const consecutive = pages.every((p, i) => i === 0 || p === pages[i - 1] + 1);
  return consecutive ? `pages ${pages[0]}–${pages[pages.length - 1]}` : `pages ${pages.join(", ")}`;
}

export type SplitPart = { pages: number[]; blob: Blob };

/** Build one new PDF per group of pages. */
export async function splitPdf(
  file: File,
  groups: number[][],
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<SplitPart[] | null> {
  const { PDFDocument } = await import("pdf-lib");
  const src = await loadPdf(file);
  const parts: SplitPart[] = [];

  for (let i = 0; i < groups.length; i++) {
    if (isCancelled()) return null;
    onProgress(i, groups.length);
    await new Promise((r) => setTimeout(r, 0)); // keep the page responsive

    const out = await PDFDocument.create();
    out.setCreator(SITE.name);
    out.setProducer(`${SITE.name} (pdf-lib)`);
    const copied = await out.copyPages(src, groups[i].map((p) => p - 1));
    copied.forEach((p) => out.addPage(p));
    parts.push({ pages: groups[i], blob: toBlob(await out.save({ useObjectStreams: true })) });
  }
  onProgress(groups.length, groups.length);
  return parts;
}

/**
 * Build a new PDF from a list of pages in a new order.
 * Each entry: original page number (1-based) and extra rotation in degrees.
 * Pages left out of the list are removed.
 */
export async function organizePdf(file: File, pages: { page: number; rotate: number }[]): Promise<Blob> {
  const { PDFDocument, degrees } = await import("pdf-lib");
  const src = await loadPdf(file);
  const out = await PDFDocument.create();
  out.setCreator(SITE.name);
  out.setProducer(`${SITE.name} (pdf-lib)`);
  const copied = await out.copyPages(
    src,
    pages.map((p) => p.page - 1),
  );
  copied.forEach((pg, i) => {
    const extra = norm(pages[i].rotate);
    if (extra) pg.setRotation(degrees(norm(pg.getRotation().angle + extra)));
    out.addPage(pg);
  });
  return toBlob(await out.save({ useObjectStreams: true }));
}

/** Crop area as fractions (0–1) of the page as it is shown, measured from the top-left corner. */
export type CropFrac = { x: number; y: number; w: number; h: number };

/** Page size as shown on screen (points) and a converter to PDF coordinates (from usePdfEditorPages). */
type PageView = { width: number; height: number; toPdf: (x: number, y: number) => number[] };

/**
 * Crop pages by setting each page's crop box (the visible area). Lossless:
 * nothing is redrawn. The same fractions are used on every chosen page, so
 * pages of different sizes are cropped proportionally. Content outside the
 * box is hidden, not deleted. `pages` = 1-based page numbers, or null for all.
 */
export async function cropPdf(file: File, crop: CropFrac, pages: number[] | null, views: PageView[]): Promise<Blob> {
  const doc = await loadPdf(file);
  const targets = pages ?? doc.getPageIndices().map((i) => i + 1);
  for (const p of targets) {
    const v = views[p - 1];
    if (!v) continue;
    // Two opposite corners on screen → PDF coordinates (handles rotated pages and offset boxes)
    const [x1, y1] = v.toPdf(crop.x * v.width, crop.y * v.height);
    const [x2, y2] = v.toPdf((crop.x + crop.w) * v.width, (crop.y + crop.h) * v.height);
    doc.getPage(p - 1).setCropBox(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  }
  doc.setProducer(`${SITE.name} (pdf-lib)`);
  return toBlob(await doc.save({ useObjectStreams: true }));
}

/**
 * Find the printed area of a rendered page: the smallest box around everything
 * that isn't (nearly) white, plus a small margin. Returns null for a blank page.
 */
export function findContentBox(canvas: HTMLCanvasElement, padding = 0.015): CropFrac | null {
  const scale = Math.min(1, 400 / canvas.width); // a small copy is enough and fast
  const w = Math.max(1, Math.round(canvas.width * scale));
  const h = Math.max(1, Math.round(canvas.height * scale));
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const ctx = small.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(canvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  small.width = small.height = 0;

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const light = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (light < 235) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  const x0 = Math.max(0, minX / w - padding);
  const y0 = Math.max(0, minY / h - padding);
  const x1 = Math.min(1, (maxX + 1) / w + padding);
  const y1 = Math.min(1, (maxY + 1) / h + padding);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
