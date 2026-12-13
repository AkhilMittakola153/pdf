// Extract images from PDF: lists the pictures drawn on each page (with PDF.js) and
// saves them as PNG or JPG files. An image used on several pages (a logo) is listed once.
import type { PDFDocumentProxy } from "pdfjs-dist";

// PDF.js drawing operations that paint a picture (values from pdfjs-dist's OPS table)
const PAINT_IMAGE = 85; // paintImageXObject
const PAINT_INLINE_IMAGE = 86; // paintInlineImageXObject
const PAINT_IMAGE_REPEAT = 88; // paintImageXObjectRepeat

/** Image data as PDF.js hands it over: a decoded bitmap (browsers) or raw pixels. */
export type PdfjsImage = {
  width: number;
  height: number;
  bitmap?: ImageBitmap;
  data?: Uint8ClampedArray | Uint8Array;
  kind?: number; // 1 = 1 bit grey, 2 = RGB, 3 = RGBA
};

export type FoundImage = { page: number; width: number; height: number; image: PdfjsImage };

type ObjStore = { get: (id: string, callback: (v: unknown) => void) => void };

/** Wait for PDF.js to finish decoding an image (it may still be working on it after the operator list is ready). */
function waitForObject(store: ObjStore, id: string): Promise<PdfjsImage | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), 15_000); // a format PDF.js can't decode never arrives
    try {
      store.get(id, (v) => {
        clearTimeout(timer);
        resolve(v as PdfjsImage);
      });
    } catch {
      clearTimeout(timer);
      resolve(undefined);
    }
  });
}

/** A short summary of an image's pixels, to spot the same picture used again under another name. */
function fingerprint(img: PdfjsImage): string {
  let sample: ArrayLike<number> | undefined = img.data;
  if (!sample && img.bitmap && typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = 12;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(img.bitmap, 0, 0, 12, 12);
      sample = ctx.getImageData(0, 0, 12, 12).data;
    }
    c.width = c.height = 0;
  }
  let h = 0;
  if (sample) {
    const step = Math.max(1, Math.floor(sample.length / 256));
    for (let i = 0; i < sample.length; i += step) h = (h * 31 + sample[i]) >>> 0;
  }
  return `${img.width}x${img.height}:${img.kind ?? "b"}:${h}`;
}

/** Find the images on every page, largest-first within a page, skipping repeats and anything smaller than `minSide` px. */
export async function findImages(
  doc: PDFDocumentProxy,
  minSide: number,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<{ images: FoundImage[]; skippedSmall: number } | null> {
  const images: FoundImage[] = [];
  const seen = new Set<string>();
  let skippedSmall = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    if (isCancelled()) return null;
    onProgress(p - 1, doc.numPages);
    const page = await doc.getPage(p);
    const ops = await page.getOperatorList();
    const onPage: FoundImage[] = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
      const fn = ops.fnArray[i];
      if (fn !== PAINT_IMAGE && fn !== PAINT_INLINE_IMAGE && fn !== PAINT_IMAGE_REPEAT) continue;
      const arg = ops.argsArray[i]?.[0];
      let img: PdfjsImage | undefined;
      let key: string;
      if (typeof arg === "string") {
        key = arg.startsWith("g_") ? arg : `${p}:${arg}`; // "g_" images are shared across pages
        if (seen.has(key)) continue;
        img = await waitForObject((arg.startsWith("g_") ? page.commonObjs : page.objs) as unknown as ObjStore, arg);
      } else {
        key = `${p}:inline:${i}`;
        img = arg as PdfjsImage;
      }
      seen.add(key);
      if (!img || !img.width || !img.height || (!img.bitmap && !img.data)) continue;
      const print = fingerprint(img);
      if (seen.has(print)) continue;
      seen.add(print);
      if (Math.min(img.width, img.height) < minSide) {
        skippedSmall++;
        continue;
      }
      onPage.push({ page: p, width: img.width, height: img.height, image: img });
    }
    onPage.sort((a, b) => b.width * b.height - a.width * a.height);
    images.push(...onPage);
  }
  onProgress(doc.numPages, doc.numPages);
  return { images, skippedSmall };
}

/** Raw PDF.js pixels as RGBA (for drawing on a canvas). */
export function toRgba(img: PdfjsImage): Uint8ClampedArray<ArrayBuffer> {
  const { width, height, data, kind } = img;
  const n = width * height;
  const out = new Uint8ClampedArray(n * 4);
  if (!data) return out;
  if (kind === 3) out.set(data.subarray(0, n * 4));
  else if (kind === 2)
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      out[i * 4] = data[j];
      out[i * 4 + 1] = data[j + 1];
      out[i * 4 + 2] = data[j + 2];
      out[i * 4 + 3] = 255;
    }
  else {
    // 1 bit per pixel, rows padded to whole bytes; a set bit is white
    const rowBytes = (width + 7) >> 3;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const v = data[y * rowBytes + (x >> 3)] & (128 >> (x & 7)) ? 255 : 0;
        const o = (y * width + x) * 4;
        out[o] = out[o + 1] = out[o + 2] = v;
        out[o + 3] = 255;
      }
  }
  return out;
}

/** Save one image as PNG (exact, keeps transparency) or JPG (smaller, on white). Browser only. */
export async function imageToBlob(img: PdfjsImage, format: "image/png" | "image/jpeg"): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas is not available in this browser.");
  if (format === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, img.width, img.height);
  }
  if (img.bitmap) ctx.drawImage(img.bitmap, 0, 0);
  else {
    const px = new ImageData(toRgba(img), img.width, img.height);
    if (format === "image/jpeg") {
      // putImageData replaces pixels (ignoring the white fill), so draw through a second canvas
      const tmp = document.createElement("canvas");
      tmp.width = img.width;
      tmp.height = img.height;
      tmp.getContext("2d")?.putImageData(px, 0, 0);
      ctx.drawImage(tmp, 0, 0);
      tmp.width = tmp.height = 0;
    } else ctx.putImageData(px, 0, 0);
  }
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not save the image."))), format, format === "image/jpeg" ? 0.92 : undefined),
  );
  canvas.width = canvas.height = 0;
  return blob;
}
