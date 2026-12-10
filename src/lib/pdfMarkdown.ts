// PDF to Markdown: rebuilds document structure from the positions, sizes and
// styles of the text in a PDF (PDF.js), entirely in the browser.
// Headings come from text that is larger than the body text, bold/italic from
// the font, lists from bullet and number markers, tables from text aligned in
// columns, links from the PDF's link areas. Repeated headers/footers are dropped.
// This file has no browser-only imports, so it can be tested on its own.
import type { PDFDocumentProxy } from "pdfjs-dist";

export type Inline = { text: string; bold?: boolean; italic?: boolean; href?: string };
export type MdBlock =
  | { type: "heading"; level: 1 | 2 | 3; inlines: Inline[] }
  | { type: "paragraph"; inlines: Inline[] }
  | { type: "list"; ordered: boolean; items: { marker: string; inlines: Inline[] }[] }
  | { type: "table"; rows: string[][] }
  | { type: "pagebreak" };

/** One piece of text in display coordinates (y grows downwards, y = baseline). */
export type RawItem = { str: string; x: number; y: number; w: number; size: number; bold: boolean; italic: boolean; href?: string };
export type RawPage = { width: number; height: number; items: RawItem[] };
export type MarkdownOptions = { removeHeaders: boolean; pageBreaks: boolean };

type Line = { page: number; y: number; x0: number; x1: number; size: number; runs: RawItem[]; text: string };

const BULLET = /^\s*([•◦▪▫●○■□►▶–—*·-])\s+/;
const NUMBERED = /^\s*(\(?(?:\d{1,3}|[a-zA-Z]|[ivxIVX]{1,4})[.)])\s+/;

// ---------- 1. Reading a page with PDF.js ----------

type PdfjsItem = { str?: string; transform?: number[]; width?: number; fontName?: string };
type LinkArea = { x0: number; y0: number; x1: number; y1: number; url: string };

/** Read all pages' text pieces (with bold/italic and links) from an open PDF.js document. */
export async function readRawPages(
  doc: PDFDocumentProxy,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<RawPage[] | null> {
  const pages: RawPage[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    if (isCancelled()) return null;
    onProgress(p - 1, doc.numPages);
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    await page.getOperatorList(); // loads the fonts, which tells us which are bold or italic
    const style = (fontName?: string) => {
      try {
        const f = fontName ? (page.commonObjs.get(fontName) as { bold?: boolean; black?: boolean; italic?: boolean } | undefined) : undefined;
        return { bold: !!(f?.bold || f?.black), italic: !!f?.italic };
      } catch {
        return { bold: false, italic: false };
      }
    };
    const links: LinkArea[] = [];
    for (const a of (await page.getAnnotations()) as { subtype?: string; url?: string; rect?: number[] }[]) {
      if (a.subtype !== "Link" || !a.url || !a.rect || !/^(https?:|mailto:)/i.test(a.url)) continue;
      const [ax, ay] = vp.convertToViewportPoint(a.rect[0], a.rect[1]);
      const [bx, by] = vp.convertToViewportPoint(a.rect[2], a.rect[3]);
      links.push({ x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by), url: a.url });
    }
    const items: RawItem[] = [];
    for (const it of content.items as PdfjsItem[]) {
      if (!it.str || !it.transform) continue;
      const t = it.transform;
      const [x, y] = vp.convertToViewportPoint(t[4], t[5]);
      const size = Math.hypot(t[2], t[3]) || Math.hypot(t[0], t[1]);
      if (size < 1) continue;
      const base = { x, y, w: it.width ?? 0, size, ...style(it.fontName) };
      items.push(...splitByLinks({ ...base, str: it.str }, links));
    }
    pages.push({ width: vp.width, height: vp.height, items });
    page.cleanup();
  }
  onProgress(doc.numPages, doc.numPages);
  return pages;
}

/** Split a text piece where a link area starts or ends (characters assumed equally wide). */
function splitByLinks(item: RawItem, links: LinkArea[]): RawItem[] {
  const hit = links.filter((l) => item.y >= l.y0 - item.size * 0.3 && item.y - item.size * 0.5 <= l.y1 && item.x < l.x1 && item.x + item.w > l.x0);
  if (hit.length === 0 || item.str.length === 0) return [item];
  const cw = item.w / item.str.length;
  const hrefAt = (i: number) => {
    const cx = item.x + (i + 0.5) * cw;
    return hit.find((l) => cx >= l.x0 && cx <= l.x1)?.url;
  };
  const out: RawItem[] = [];
  let start = 0;
  for (let i = 1; i <= item.str.length; i++) {
    if (i === item.str.length || hrefAt(i) !== hrefAt(start)) {
      out.push({ ...item, str: item.str.slice(start, i), x: item.x + start * cw, w: (i - start) * cw, href: hrefAt(start) });
      start = i;
    }
  }
  return out;
}

// ---------- 2. Lines and columns ----------

function buildLines(items: RawItem[], page: number): Line[] {
  const sorted = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: Line[] = [];
  for (const it of sorted) {
    const line = lines.find((l) => Math.abs(l.y - it.y) < Math.min(l.size, it.size) * 0.5);
    if (line) {
      line.runs.push(it);
      line.size = Math.max(line.size, it.size);
    } else lines.push({ page, y: it.y, x0: 0, x1: 0, size: it.size, runs: [it], text: "" });
  }
  for (const l of lines) {
    l.runs.sort((a, b) => a.x - b.x);
    l.x0 = l.runs[0].x;
    l.x1 = Math.max(...l.runs.map((r) => r.x + r.w));
    l.text = joinRuns(l.runs).map((r) => r.str).join("").trim();
  }
  return lines.filter((l) => l.text !== "").sort((a, b) => a.y - b.y);
}

/** Runs of a line in order, with a space added where there's a visible gap. */
function joinRuns(runs: RawItem[]): RawItem[] {
  const out: RawItem[] = [];
  for (const r of runs) {
    const prev = out[out.length - 1];
    if (prev) {
      const gap = r.x - (prev.x + prev.w);
      if (gap > r.size * 0.18 && !prev.str.endsWith(" ") && !r.str.startsWith(" ")) out.push({ ...r, str: " " + r.str });
      else out.push(r);
    } else out.push(r);
  }
  return out;
}

/** Two-column pages: read the left column, then the right, with full-width lines in place. */
function orderedLines(page: RawPage, index: number): Line[] {
  const items = page.items.filter((i) => i.str.trim() !== "");
  const w = page.width;
  let gutter = -1;
  let best = 0;
  for (let c = w * 0.3; c <= w * 0.7; c += 2) {
    if (items.some((i) => i.x < c && i.x + i.w > c && i.str.trim().length > 1)) continue;
    const score = Math.min(items.filter((i) => i.x + i.w <= c).length, items.filter((i) => i.x >= c).length);
    if (score > best) {
      best = score;
      gutter = c;
    }
  }
  if (gutter > 0) {
    const left = buildLines(items.filter((i) => i.x + i.w <= gutter), index);
    const right = buildLines(items.filter((i) => i.x >= gutter), index);
    const avg = (ls: Line[]) => ls.reduce((n, l) => n + l.text.length, 0) / Math.max(1, ls.length);
    // Text columns: several lines of real sentences on both sides that overlap vertically (not a table)
    const overlap = left.length && right.length && Math.min(left[left.length - 1].y, right[right.length - 1].y) > Math.max(left[0].y, right[0].y);
    if (left.length >= 3 && right.length >= 3 && avg(left) >= 20 && avg(right) >= 20 && overlap) {
      const top = Math.min(left[0].y, right[0].y);
      const spanning = buildLines(items.filter((i) => i.x < gutter && i.x + i.w > gutter), index);
      return [...spanning.filter((l) => l.y < top), ...left, ...right, ...spanning.filter((l) => l.y >= top)]; // spanning lines below the columns come after them
    }
  }
  return buildLines(items, index);
}

// ---------- 3. Headers and footers ----------

function dropRepeated(pages: Line[][], heights: number[]): Line[][] {
  const zone = (l: Line, h: number) => l.y < h * 0.1 || l.y > h * 0.9;
  const key = (t: string) => t.replace(/\d+/g, "#").replace(/\s+/g, " ").trim().toLowerCase();
  const counts = new Map<string, number>();
  pages.forEach((ls, i) => new Set(ls.filter((l) => zone(l, heights[i])).map((l) => key(l.text))).forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));
  const need = Math.max(2, Math.ceil(pages.length * 0.5));
  const pageNumber = (t: string) => /^(page\s*)?\d+(\s*(of|\/)\s*\d+)?$/i.test(t.trim());
  return pages.map((ls, i) =>
    ls.filter((l) => !(zone(l, heights[i]) && ((pages.length >= 2 && (counts.get(key(l.text)) ?? 0) >= need) || pageNumber(l.text)))),
  );
}

// ---------- 4. Classifying lines into blocks ----------

const roundSize = (s: number) => Math.round(s * 2) / 2;

function bodySize(lines: Line[]): number {
  const weight = new Map<number, number>();
  for (const l of lines) weight.set(roundSize(l.size), (weight.get(roundSize(l.size)) ?? 0) + l.text.length);
  return [...weight.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 12;
}

/** Cells of a line: runs separated by a wide gap (table columns). */
function cells(l: Line): { x: number; text: string }[] {
  const out: { x: number; text: string }[] = [];
  let prevEnd = -Infinity;
  for (const r of l.runs) {
    if (r.x - prevEnd > l.size * 1.5 || out.length === 0) out.push({ x: r.x, text: r.str });
    else out[out.length - 1].text += (r.x - prevEnd > r.size * 0.18 && !r.str.startsWith(" ") ? " " : "") + r.str;
    prevEnd = r.x + r.w;
  }
  return out.map((c) => ({ x: c.x, text: c.text.trim() })).filter((c) => c.text !== "");
}

function toInlines(lines: Line[]): Inline[] {
  const out: Inline[] = [];
  lines.forEach((l, li) => {
    let runs = joinRuns(l.runs);
    if (li > 0) {
      const prev = out[out.length - 1];
      // Re-join a word hyphenated across lines ("every-" + "one")
      if (prev && /[a-z]-$/i.test(prev.text) && /^[a-z]/.test(runs[0]?.str.trimStart() ?? "")) {
        prev.text = prev.text.slice(0, -1);
        runs = [{ ...runs[0], str: runs[0].str.trimStart() }, ...runs.slice(1)];
      } else runs = [{ ...runs[0], str: " " + runs[0].str.trimStart() }, ...runs.slice(1)];
    }
    for (const r of runs) {
      const last = out[out.length - 1];
      if (last && last.bold === r.bold && last.italic === r.italic && last.href === r.href) last.text += r.str;
      else out.push({ text: r.str, bold: r.bold, italic: r.italic, href: r.href });
    }
  });
  if (out.length) {
    out[0].text = out[0].text.trimStart();
    out[out.length - 1].text = out[out.length - 1].text.trimEnd();
  }
  return out.filter((i) => i.text !== "");
}

function stripMarker(inlines: Inline[], re: RegExp): { marker: string; inlines: Inline[] } {
  const m = inlines[0]?.text.match(re);
  if (!m) return { marker: "", inlines };
  return { marker: m[1], inlines: [{ ...inlines[0], text: inlines[0].text.slice(m[0].length) }, ...inlines.slice(1)].filter((i) => i.text !== "") };
}

export function pagesToBlocks(pages: RawPage[], opts: MarkdownOptions): MdBlock[] {
  let byPage = pages.map((p, i) => orderedLines(p, i));
  if (opts.removeHeaders) byPage = dropRepeated(byPage, pages.map((p) => p.height));
  const all = byPage.flat();
  if (all.length === 0) return [];

  const body = bodySize(all);
  const headingSizes = [...new Set(all.filter((l) => l.size >= body * 1.15 && l.text.length < 150).map((l) => roundSize(l.size)))].sort((a, b) => b - a);
  const sizeLevel = (l: Line): 1 | 2 | 3 | 0 => {
    if (l.size < body * 1.15 || l.text.length >= 150) return 0;
    const i = headingSizes.indexOf(roundSize(l.size));
    return i === 0 ? 1 : i === 1 ? 2 : 3;
  };
  // Word-style headings: a short line that is entirely bold, at body size, with no ending punctuation
  const boldLevel = Math.min(3, headingSizes.length + 1) as 1 | 2 | 3;
  const isBoldHeading = (l: Line) =>
    l.text.length < 80 && /\p{L}/u.test(l.text) && !/[.,;:]$/.test(l.text) && l.runs.every((r) => r.bold || r.str.trim() === "") && !BULLET.test(l.text);
  const levelOf = (l: Line): 1 | 2 | 3 | 0 => sizeLevel(l) || (isBoldHeading(l) ? boldLevel : 0);

  const blocks: MdBlock[] = [];
  let i = 0;
  let prev: Line | null = null;
  while (i < all.length) {
    const l = all[i];
    if (opts.pageBreaks && prev && l.page !== prev.page) blocks.push({ type: "pagebreak" });

    // Table: 3+ consecutive lines with the same number (2+) of aligned cells
    const c0 = cells(l);
    if (c0.length >= 2 && sizeLevel(l) === 0) {
      let j = i + 1;
      while (j < all.length && all[j].page === l.page) {
        const cj = cells(all[j]);
        if (cj.length !== c0.length || cj.some((c, k) => Math.abs(c.x - c0[k].x) > l.size * 3)) break;
        j++;
      }
      if (j - i >= 3) {
        blocks.push({ type: "table", rows: all.slice(i, j).map((r) => cells(r).map((c) => c.text)) });
        prev = all[j - 1];
        i = j;
        continue;
      }
    }

    // Heading (lines of the same size directly below join it)
    const level = levelOf(l);
    if (level) {
      const group = [l];
      let j = i + 1;
      while (j < all.length && all[j].page === l.page && levelOf(all[j]) === level && all[j].y - group[group.length - 1].y < l.size * 1.6) group.push(all[j++]);
      blocks.push({ type: "heading", level, inlines: toInlines(group).map((x) => ({ ...x, bold: false })) });
      prev = group[group.length - 1];
      i = j;
      continue;
    }

    // List item (continuation lines are indented under it)
    const bullet = BULLET.test(l.text);
    const numbered = !bullet && NUMBERED.test(l.text);
    if (bullet || numbered) {
      const group = [l];
      let j = i + 1;
      while (
        j < all.length &&
        all[j].page === l.page &&
        !BULLET.test(all[j].text) &&
        !NUMBERED.test(all[j].text) &&
        !levelOf(all[j]) &&
        all[j].x0 > l.x0 + l.size * 0.5 &&
        all[j].y - group[group.length - 1].y < l.size * 1.6
      )
        group.push(all[j++]);
      const item = stripMarker(toInlines(group), bullet ? BULLET : NUMBERED);
      const last = blocks[blocks.length - 1];
      if (last?.type === "list" && last.ordered === numbered) last.items.push(item);
      else blocks.push({ type: "list", ordered: numbered, items: [item] });
      prev = group[group.length - 1];
      i = j;
      continue;
    }

    // Paragraph: following lines join while the spacing stays normal
    const group = [l];
    let j = i + 1;
    while (j < all.length) {
      const n = all[j];
      const p = group[group.length - 1];
      if (levelOf(n) || BULLET.test(n.text) || NUMBERED.test(n.text) || Math.abs(n.size - p.size) > p.size * 0.15) break;
      if (cells(n).length >= 2 && cells(all[j + 1] ?? n).length === cells(n).length && j + 1 < all.length) break; // a table starts
      if (n.page === p.page) {
        if (n.y - p.y > p.size * 1.75 || n.y < p.y) break;
      } else {
        // Across a page: only continue a sentence that clearly runs on
        if (opts.pageBreaks || /[.!?:;]["')\]]?$/.test(p.text) || !/^[a-z]/.test(n.text)) break;
      }
      group.push(n);
      j++;
    }
    blocks.push({ type: "paragraph", inlines: toInlines(group) });
    prev = group[group.length - 1];
    i = j;
  }
  return blocks;
}

// ---------- 5. Markdown text ----------

const escapeText = (s: string) => s.replace(/([\\`*_[\]<>|])/g, "\\$1");

function inlineMd(inlines: Inline[]): string {
  return inlines
    .map((x) => {
      const lead = x.text.match(/^\s*/)?.[0] ?? "";
      const trail = x.text.match(/\s*$/)?.[0] ?? "";
      let core = escapeText(x.text.trim());
      if (!core) return x.text;
      if (x.bold && x.italic) core = `***${core}***`;
      else if (x.bold) core = `**${core}**`;
      else if (x.italic) core = `*${core}*`;
      if (x.href) core = `[${core}](${x.href.replace(/[()\s]/g, encodeURIComponent)})`;
      return lead + core + trail;
    })
    .join("");
}

/** Escape text at the start of a paragraph that Markdown would read as a heading, list or quote. */
const safeStart = (s: string) => s.replace(/^(\s*)([#>+-]|\d+[.)])(\s)/, "$1\\$2$3");

export function blocksToMarkdown(blocks: MdBlock[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "heading") out.push(`${"#".repeat(b.level)} ${inlineMd(b.inlines)}`);
    else if (b.type === "paragraph") out.push(safeStart(inlineMd(b.inlines)));
    else if (b.type === "pagebreak") out.push("---");
    else if (b.type === "list") {
      out.push(
        b.items
          .map((it, n) => {
            const num = it.marker.match(/\d+/)?.[0];
            const prefix = b.ordered ? (num ? `${num}.` : `${n + 1}.`) : "-";
            return `${prefix} ${inlineMd(it.inlines)}`;
          })
          .join("\n"),
      );
    } else if (b.type === "table") {
      const width = Math.max(...b.rows.map((r) => r.length));
      const row = (r: string[]) => `| ${Array.from({ length: width }, (_, k) => escapeText(r[k] ?? "")).join(" | ")} |`;
      out.push([row(b.rows[0]), `| ${Array(width).fill("---").join(" | ")} |`, ...b.rows.slice(1).map(row)].join("\n"));
    }
  }
  return out.join("\n\n").trim() + "\n";
}

/** Plain OCR text (scanned PDFs) to paragraphs: no headings or styles can be detected. */
export function ocrTextToBlocks(pageTexts: string[]): MdBlock[] {
  return pageTexts.flatMap((t) =>
    t
      .split(/\n\s*\n/)
      .map((p) => p.replace(/-\n(?=[a-z])/g, "").replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean)
      .map((p): MdBlock => ({ type: "paragraph", inlines: [{ text: p }] })),
  );
}
