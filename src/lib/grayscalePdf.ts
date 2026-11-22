// Grayscale PDF: redraw each page as a grey image and rebuild the PDF.
// "High contrast" also darkens faded text and turns grey paper white, which
// helps with scans. Runs in the browser; text becomes part of the image.
import { SITE } from "@/lib/site";
import { describePdfjsError, openPdf, renderPage } from "@/lib/pdfRender";

export type GrayStyle = "gray" | "contrast";
export type GrayQuality = "standard" | "high";
export const GRAY_DPI: Record<GrayQuality, number> = { standard: 150, high: 200 };
const JPEG_QUALITY = 0.8;

/** Convert canvas pixels to grey in place. High contrast stretches the tones so paper is white and ink is dark. */
export function grayPixels(d: Uint8ClampedArray, style: GrayStyle) {
  const n = d.length / 4;
  const g = new Uint8ClampedArray(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    g[i] = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
  }

  let lut: Uint8ClampedArray | null = null;
  if (style === "contrast") {
    const hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) hist[g[i]]++;
    const pick = (fraction: number) => {
      let acc = 0;
      for (let v = 0; v < 256; v++) {
        acc += hist[v];
        if (acc >= n * fraction) return v;
      }
      return 255;
    };
    const lo = pick(0.02); // darkest ink
    let hi = pick(0.6); // most of a page is paper: this is the paper's grey
    if (hi - lo < 40) hi = Math.min(255, lo + 40); // nearly blank or uniform page: don't over-stretch
    lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) {
      const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
      lut[v] = Math.round(255 * Math.pow(t, 1.2)); // slight curve keeps text bold
    }
  }

  for (let i = 0; i < n; i++) {
    const v = lut ? lut[g[i]] : g[i];
    const o = i * 4;
    d[o] = d[o + 1] = d[o + 2] = v;
  }
}

export async function grayscalePdf(
  file: File,
  style: GrayStyle,
  quality: GrayQuality,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<Blob | null> {
  const { PDFDocument } = await import("pdf-lib");
  let opened;
  try {
    opened = await openPdf(file);
  } catch (e) {
    throw new Error(describePdfjsError(e));
  }
  const { doc, close } = opened;
  const toGray = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const img = ctx.getImageData(0, 0, w, h);
    grayPixels(img.data, style);
    ctx.putImageData(img, 0, 0);
  };
  try {
    const out = await PDFDocument.create();
    out.setCreator(SITE.name);
    out.setProducer(`${SITE.name} (pdf-lib)`);
    for (let p = 1; p <= doc.numPages; p++) {
      if (isCancelled()) return null;
      onProgress(p - 1, doc.numPages);
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 1 }); // page size in points, rotation applied
      const r = await renderPage(doc, p, GRAY_DPI[quality] / 72, "image/jpeg", JPEG_QUALITY, toGray);
      const img = await out.embedJpg(await r.blob.arrayBuffer());
      out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      page.cleanup();
    }
    onProgress(doc.numPages, doc.numPages);
    const bytes = await out.save({ useObjectStreams: true });
    return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
  } finally {
    await close();
  }
}
