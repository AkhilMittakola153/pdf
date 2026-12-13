// Browser side of the document scanner: decode a photo, find the page, and turn it
// into a straightened, cleaned-up JPEG. The pixel maths is in lib/docScan.ts.
import { detectPage, enhance, fullQuad, outputSize, rotate, warp, type Pixels, type Quad, type ScanFilter } from "@/lib/docScan";
import { MAX_CANVAS_AREA } from "@/lib/image";

/** Corners as fractions of the photo's width and height (0–1), so they fit any copy of it. */
export type NormQuad = Quad;

export type Analysed = {
  /** A copy of the photo about 1000 px across, for the corner editor. */
  previewUrl: string;
  aspect: number; // width / height of the photo
  quad: NormQuad;
  found: boolean; // was a page detected?
};

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas is not available in this browser.");
  return { canvas, ctx };
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not create the image."))), type, quality));

/** Draw the photo (upright, following its EXIF rotation) at most `maxSide` px across. */
async function drawPhoto(file: File, maxSide: number): Promise<{ canvas: HTMLCanvasElement; pixels: Pixels }> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    let s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    if (bmp.width * bmp.height * s * s > MAX_CANVAS_AREA) s = Math.sqrt(MAX_CANVAS_AREA / (bmp.width * bmp.height));
    const w = Math.max(1, Math.round(bmp.width * s));
    const h = Math.max(1, Math.round(bmp.height * s));
    const { canvas, ctx } = canvasOf(w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    return { canvas, pixels: { data: data.data, width: w, height: h } };
  } finally {
    bmp.close();
  }
}

const normalise = (q: Quad, w: number, h: number): NormQuad => q.map((p) => ({ x: p.x / w, y: p.y / h })) as NormQuad;
const scaleQuad = (q: NormQuad, w: number, h: number): Quad => q.map((p) => ({ x: p.x * w, y: p.y * h })) as Quad;

/** Make a preview copy and look for the page. */
export async function analysePhoto(file: File): Promise<Analysed> {
  const { canvas, pixels } = await drawPhoto(file, 1000);
  // Detection runs on a smaller copy: faster and less distracted by texture
  const s = Math.min(1, 500 / Math.max(pixels.width, pixels.height));
  const { canvas: small, ctx } = canvasOf(Math.round(pixels.width * s), Math.round(pixels.height * s));
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  const id = ctx.getImageData(0, 0, small.width, small.height);
  const q = detectPage({ data: id.data, width: small.width, height: small.height });
  const quad = q ? normalise(q, small.width, small.height) : fullQuad(1, 1);
  const previewUrl = URL.createObjectURL(await toBlob(canvas, "image/jpeg", 0.85));
  const aspect = pixels.width / pixels.height;
  small.width = small.height = canvas.width = canvas.height = 0; // free the memory now
  return { previewUrl, aspect, quad, found: !!q };
}

export type ScanSettings = { quad: NormQuad; filter: ScanFilter; turns: number };

/** The finished page as a JPEG, at most `maxSide` px across. */
export async function renderScan(file: File, s: ScanSettings, maxSide: number, quality = 0.85): Promise<Blob> {
  // Decode a little larger than the output so straightening keeps detail
  const { canvas, pixels } = await drawPhoto(file, Math.round(maxSide * 1.4));
  const q = scaleQuad(s.quad, pixels.width, pixels.height);
  const size = outputSize(q, maxSide);
  const page = rotate(enhance(warp(pixels, q, size.width, size.height), s.filter), s.turns);
  canvas.width = canvas.height = 0;
  const { canvas: out, ctx } = canvasOf(page.width, page.height);
  ctx.putImageData(new ImageData(new Uint8ClampedArray(page.data), page.width, page.height), 0, 0);
  const blob = await toBlob(out, "image/jpeg", quality);
  out.width = out.height = 0;
  return blob;
}
