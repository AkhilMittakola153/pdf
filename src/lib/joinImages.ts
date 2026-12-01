// Join images into one picture: side by side, one below another, or a grid
// of two columns. Images are scaled to match (same height in a row, same
// width in a column) and never enlarged. Used by the Join Images tool.
import { MAX_CANVAS_AREA } from "@/lib/image";

export type JoinLayout = "row" | "column" | "grid";
export type JoinGap = "none" | "small" | "large";
export type Size = { width: number; height: number };
export type Placed = { x: number; y: number; w: number; h: number };

const GAP_FRACTION: Record<JoinGap, number> = { none: 0, small: 0.02, large: 0.05 };
export const MAX_SIDE = 6000; // longest side of the joined image, in pixels

/** Images in one row, scaled to the same height (the smallest one, so nothing is enlarged). */
function row(sizes: Size[], gapFrac: number) {
  const h = Math.min(...sizes.map((s) => s.height));
  const gap = Math.round(h * gapFrac);
  let x = 0;
  const rects: Placed[] = sizes.map((s) => {
    const w = (s.width * h) / s.height;
    const r = { x, y: 0, w, h };
    x += w + gap;
    return r;
  });
  return { width: x - gap, height: h, rects };
}

/**
 * Where each image goes, in pixels of the final picture. The result is scaled
 * down if it would be too big for a canvas (phones) or larger than MAX_SIDE.
 */
export function layoutJoin(sizes: Size[], layout: JoinLayout, gap: JoinGap): { width: number; height: number; rects: Placed[] } {
  if (sizes.length === 0) return { width: 0, height: 0, rects: [] };
  const g = GAP_FRACTION[gap];
  let width: number;
  let height: number;
  let rects: Placed[];

  if (layout === "row") {
    ({ width, height, rects } = row(sizes, g));
  } else if (layout === "column") {
    // Same as a row with width and height swapped
    const r = row(sizes.map((s) => ({ width: s.height, height: s.width })), g);
    width = r.height;
    height = r.width;
    rects = r.rects.map((p) => ({ x: p.y, y: p.x, w: p.h, h: p.w }));
  } else {
    // Rows of two, each scaled to the same width (the narrowest full row). A lone
    // image in the last row gets one cell's width, centred, and is never enlarged.
    const rows: ReturnType<typeof row>[] = [];
    for (let i = 0; i < sizes.length; i += 2) rows.push(row(sizes.slice(i, i + 2), g));
    const full = rows.filter((r) => r.rects.length === 2);
    width = Math.min(...(full.length ? full : rows).map((r) => r.width));
    const gapPx = Math.round(width * g);
    rects = [];
    let y = 0;
    for (const r of rows) {
      const lone = r.rects.length === 1 && full.length > 0;
      const s = lone ? Math.min(1, (width - gapPx) / 2 / r.width) : width / r.width;
      const offset = (width - r.width * s) / 2; // 0 for full rows
      for (const p of r.rects) rects.push({ x: offset + p.x * s, y: y + p.y * s, w: p.w * s, h: p.h * s });
      y += r.height * s + gapPx;
    }
    height = y - gapPx;
  }

  // Keep within limits that every browser can draw
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_CANVAS_AREA / (width * height)));
  const round = (v: number) => Math.round(v * scale);
  return {
    width: Math.max(1, round(width)),
    height: Math.max(1, round(height)),
    rects: rects.map((p) => ({ x: round(p.x), y: round(p.y), w: Math.max(1, round(p.w)), h: Math.max(1, round(p.h)) })),
  };
}

/** Load an image (from a blob: URL). Browsers apply the phone's rotation automatically. */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This image could not be opened."));
    img.src = url;
  });
}

/** Draw the joined picture. `scale` < 1 makes a small preview with the same layout. */
export function drawJoin(images: HTMLImageElement[], layout: JoinLayout, gap: JoinGap, scale = 1): HTMLCanvasElement {
  const plan = layoutJoin(
    images.map((i) => ({ width: i.naturalWidth, height: i.naturalHeight })),
    layout,
    gap,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(plan.width * scale));
  canvas.height = Math.max(1, Math.round(plan.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas is not available in this browser.");
  ctx.fillStyle = "#ffffff"; // background for gaps and transparent PNGs
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  images.forEach((img, i) => {
    const r = plan.rects[i];
    ctx.drawImage(img, r.x * scale, r.y * scale, r.w * scale, r.h * scale);
  });
  return canvas;
}
