// Document scanner maths: find the page in a photo, straighten it (perspective
// correction) and clean it up (shadows, contrast, black & white). Works on plain
// RGBA pixel arrays, so it has no browser-only imports and can be tested on its own.

export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Point = { x: number; y: number };
/** Corners in order: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Point, Point, Point, Point];
export type ScanFilter = "auto" | "gray" | "bw" | "original";

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function luminance(img: Pixels): Uint8ClampedArray {
  const { data, width, height } = img;
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; j < out.length; i += 4, j++) out[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  return out;
}

/** Mean of a square window around every pixel (integral image, any radius in O(1) per pixel). */
export function boxBlur(src: Uint8ClampedArray, width: number, height: number, radius: number): Uint8ClampedArray {
  const W = width + 1;
  const sum = new Float64Array(W * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += src[y * width + x];
      sum[(y + 1) * W + x + 1] = sum[y * W + x + 1] + row;
    }
  }
  const out = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width, x + radius + 1);
      const s = sum[y1 * W + x1] - sum[y0 * W + x1] - sum[y1 * W + x0] + sum[y0 * W + x0];
      out[y * width + x] = s / ((x1 - x0) * (y1 - y0));
    }
  }
  return out;
}

function otsu(gray: Uint8ClampedArray): number {
  const hist = new Float64Array(256);
  for (const v of gray) hist[v]++;
  const total = gray.length;
  let sumAll = 0;
  for (let i = 0; i < 256; i++) sumAll += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let threshold = 127;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sumAll - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

/** The whole image, as a quad (used when no page is found). */
export function fullQuad(width: number, height: number): Quad {
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
}

/**
 * Find a page that is lighter than its background (paper on a table). Returns its four
 * corners, or null when there is no clear page (then the user places the corners).
 * Best run on a small copy of the photo (about 500 px across).
 */
export function detectPage(img: Pixels): Quad | null {
  const { width, height } = img;
  const gray = boxBlur(luminance(img), width, height, Math.max(1, Math.round(Math.min(width, height) / 150)));
  const t = otsu(gray);
  const fg = new Uint8Array(width * height);
  for (let i = 0; i < fg.length; i++) fg[i] = gray[i] > t ? 1 : 0;

  // Largest connected light area
  const label = new Int32Array(width * height);
  const stack = new Int32Array(width * height);
  let bestLabel = 0;
  let bestSize = 0;
  let next = 1;
  for (let start = 0; start < fg.length; start++) {
    if (!fg[start] || label[start]) continue;
    let top = 0;
    stack[top++] = start;
    label[start] = next;
    let size = 0;
    while (top) {
      const p = stack[--top];
      size++;
      const x = p % width;
      const y = (p - x) / width;
      const visit = (q: number) => {
        if (fg[q] && !label[q]) {
          label[q] = next;
          stack[top++] = q;
        }
      };
      if (x > 0) visit(p - 1);
      if (x < width - 1) visit(p + 1);
      if (y > 0) visit(p - width);
      if (y < height - 1) visit(p + width);
    }
    if (size > bestSize) {
      bestSize = size;
      bestLabel = next;
    }
    next++;
  }
  const area = width * height;
  // A page fills a good part of the photo but leaves some background around it
  if (bestSize < area * 0.12 || bestSize > area * 0.97) return null;

  // Corners: the points furthest towards each diagonal direction
  let tl = { x: 0, y: 0, v: Infinity };
  let br = { x: 0, y: 0, v: -Infinity };
  let tr = { x: 0, y: 0, v: -Infinity };
  let bl = { x: 0, y: 0, v: Infinity };
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (label[y * width + x] !== bestLabel) continue;
      const s = x + y;
      const d = x - y;
      if (s < tl.v) tl = { x, y, v: s };
      if (s > br.v) br = { x, y, v: s };
      if (d > tr.v) tr = { x, y, v: d };
      if (d < bl.v) bl = { x, y, v: d };
    }
  const quad: Quad = [
    { x: tl.x, y: tl.y },
    { x: tr.x + 1, y: tr.y },
    { x: br.x + 1, y: br.y + 1 },
    { x: bl.x, y: bl.y + 1 },
  ];
  // The light area must look like a page: the quad covers most of it and is not too thin
  const qa = quadArea(quad);
  if (qa < bestSize * 0.85 || qa > bestSize * 1.25) return null;
  const sides = quad.map((p, i) => Math.hypot(quad[(i + 1) % 4].x - p.x, quad[(i + 1) % 4].y - p.y));
  if (Math.min(...sides) < Math.max(...sides) * 0.2) return null;
  return quad;
}

export function quadArea(q: Quad): number {
  let a = 0;
  for (let i = 0; i < 4; i++) a += q[i].x * q[(i + 1) % 4].y - q[(i + 1) % 4].x * q[i].y;
  return Math.abs(a) / 2;
}

/** Output size for a straightened page: the longer of each pair of opposite sides, at most `maxSide`. */
export function outputSize(q: Quad, maxSide: number): { width: number; height: number } {
  const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  let w = Math.max(d(q[0], q[1]), d(q[3], q[2]));
  let h = Math.max(d(q[0], q[3]), d(q[1], q[2]));
  const s = Math.min(1, maxSide / Math.max(w, h));
  w = Math.max(1, Math.round(w * s));
  h = Math.max(1, Math.round(h * s));
  return { width: w, height: h };
}

/** Projective transform taking the unit square's corners (0,0) (1,0) (1,1) (0,1) to the quad. */
function squareToQuad(q: Quad): number[] {
  const [p0, p1, p2, p3] = q;
  const dx1 = p1.x - p2.x;
  const dx2 = p3.x - p2.x;
  const dy1 = p1.y - p2.y;
  const dy2 = p3.y - p2.y;
  const sx = p0.x - p1.x + p2.x - p3.x;
  const sy = p0.y - p1.y + p2.y - p3.y;
  let g = 0;
  let h = 0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / den;
    h = (dx1 * sy - sx * dy1) / den;
  }
  return [p1.x - p0.x + g * p1.x, p3.x - p0.x + h * p3.x, p0.x, p1.y - p0.y + g * p1.y, p3.y - p0.y + h * p3.y, p0.y, g, h];
}

/** Straighten the quad from the photo into a width × height rectangle (bilinear sampling). */
export function warp(src: Pixels, q: Quad, width: number, height: number): Pixels {
  const [a, b, c, d, e, f, g, h] = squareToQuad(q);
  const out = new Uint8ClampedArray(width * height * 4);
  const sw = src.width;
  const sh = src.height;
  const s = src.data;
  // Stay a hair inside the corners so no table shows along the edges
  const m = 0.004;
  for (let y = 0; y < height; y++) {
    const v = m + ((1 - 2 * m) * (y + 0.5)) / height;
    for (let x = 0; x < width; x++) {
      const u = m + ((1 - 2 * m) * (x + 0.5)) / width;
      const w = g * u + h * v + 1;
      let px = (a * u + b * v + c) / w - 0.5;
      let py = (d * u + e * v + f) / w - 0.5;
      px = px < 0 ? 0 : px > sw - 1 ? sw - 1 : px;
      py = py < 0 ? 0 : py > sh - 1 ? sh - 1 : py;
      const x0 = px | 0;
      const y0 = py | 0;
      const x1 = x0 + 1 < sw ? x0 + 1 : x0;
      const y1 = y0 + 1 < sh ? y0 + 1 : y0;
      const fx = px - x0;
      const fy = py - y0;
      const i00 = (y0 * sw + x0) * 4;
      const i10 = (y0 * sw + x1) * 4;
      const i01 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;
      const o = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) {
        const top = s[i00 + k] + (s[i10 + k] - s[i00 + k]) * fx;
        const bot = s[i01 + k] + (s[i11 + k] - s[i01 + k]) * fx;
        out[o + k] = top + (bot - top) * fy;
      }
      out[o + 3] = 255;
    }
  }
  return { data: out, width, height };
}

/**
 * Clean up a straightened page. Paper is rarely evenly lit, so each pixel is compared with the
 * brightness of the paper around it (a wide blur, after removing the dark text from it): this
 * turns shadowed and yellowish paper white while keeping the ink.
 * - auto: colour, paper made white, ink deepened
 * - gray: the same in shades of grey
 * - bw: black ink on white, like a photocopy
 */
export function enhance(img: Pixels, filter: ScanFilter): Pixels {
  if (filter === "original") return img;
  const { width, height, data } = img;
  const lum = luminance(img);
  // Paper brightness: blur with text removed (max-filter-like step: take the brighter of pixel and local mean)
  const r = Math.max(4, Math.round(Math.max(width, height) / 40));
  const mean = boxBlur(lum, width, height, r);
  const lifted = new Uint8ClampedArray(lum.length);
  for (let i = 0; i < lum.length; i++) lifted[i] = Math.max(lum[i], mean[i]);
  const paper = boxBlur(lifted, width, height, r);
  // Paper colour (for white balance): average of pixels that are about as bright as the paper
  const tint = [0, 0, 0];
  let count = 0;
  for (let i = 0, j = 0; j < lum.length; i += 4, j++)
    if (lum[j] > paper[j] * 0.92) {
      tint[0] += data[i];
      tint[1] += data[i + 1];
      tint[2] += data[i + 2];
      count++;
    }
  const gain = tint.map((t) => {
    const avgLum = (tint[0] * 77 + tint[1] * 150 + tint[2] * 29) / 256;
    return count && t > 0 ? Math.min(1.6, avgLum / t) : 1;
  });
  const out = new Uint8ClampedArray(data.length);
  for (let i = 0, j = 0; j < lum.length; i += 4, j++) {
    const bg = Math.max(paper[j], 24);
    if (filter === "bw") {
      const ratio = lum[j] / bg; // 1 on paper, lower on ink
      const v = clamp255(((ratio - 0.62) / (0.88 - 0.62)) * 255);
      out[i] = out[i + 1] = out[i + 2] = v;
    } else if (filter === "gray") {
      const v = clamp255(((lum[j] / bg - 0.25) / 0.7) * 255);
      out[i] = out[i + 1] = out[i + 2] = v;
    } else {
      const k = 255 / bg;
      for (let c = 0; c < 3; c++) {
        // Paper to white, then stretch so ink gets darker and colours stay
        const v = data[i + c] * k * gain[c];
        out[i + c] = clamp255((v - 64) * 1.33);
      }
    }
    out[i + 3] = 255;
  }
  return { data: out, width, height };
}

/** Rotate by quarter turns clockwise (0–3). */
export function rotate(img: Pixels, quarterTurns: number): Pixels {
  const t = ((quarterTurns % 4) + 4) % 4;
  if (t === 0) return img;
  const { width: w, height: h, data } = img;
  const W = t === 2 ? w : h;
  const H = t === 2 ? h : w;
  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [nx, ny] = t === 1 ? [h - 1 - y, x] : t === 2 ? [w - 1 - x, h - 1 - y] : [y, w - 1 - x];
      const i = (y * w + x) * 4;
      const o = (ny * W + nx) * 4;
      out[o] = data[i];
      out[o + 1] = data[i + 1];
      out[o + 2] = data[i + 2];
      out[o + 3] = data[i + 3];
    }
  return { data: out, width: W, height: H };
}
