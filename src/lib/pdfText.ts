// PDF to Text: read the text layer of a PDF in the browser with PDF.js.
// Works for PDFs made on a computer (Word, exports, e-statements).
// Scanned PDFs are pictures of pages and have no text layer (that needs OCR).
import { openPdf } from "@/lib/pdfRender";

export type PageText = { page: number; text: string; words: number };

type Item = { str?: string; hasEOL?: boolean; transform?: number[]; height?: number };

/** Turn one page's text items into lines, starting a new line when the text moves down. */
export function itemsToText(items: Item[]): string {
  let out = "";
  let lastY: number | null = null;
  let lastH = 0;
  for (const it of items) {
    const str = it.str ?? "";
    const y = it.transform?.[5];
    const h = Math.abs(it.height ?? it.transform?.[3] ?? 0);
    if (y !== undefined && lastY !== null && str && !out.endsWith("\n")) {
      const jump = Math.abs(y - lastY);
      if (jump > Math.max(lastH, h) * 0.6) out += "\n";
      else if (!out.endsWith(" ") && !str.startsWith(" ")) out += " ";
    }
    out += str;
    if (it.hasEOL) out += "\n";
    if (y !== undefined && str) {
      lastY = y;
      lastH = h;
    }
  }
  return out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string) {
  return text ? text.split(/\s+/).filter(Boolean).length : 0;
}

/** Extract every page's text. Throws PDF.js errors (including password errors) unchanged. */
export async function extractPages(
  file: File,
  password: string | undefined,
  onProgress: (done: number, total: number) => void,
  isCancelled: () => boolean,
): Promise<PageText[]> {
  const { doc, close } = await openPdf(file, password);
  try {
    const pages: PageText[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      if (isCancelled()) break;
      onProgress(p - 1, doc.numPages);
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const text = itemsToText(content.items as Item[]);
      pages.push({ page: p, text, words: countWords(text) });
      page.cleanup();
    }
    onProgress(doc.numPages, doc.numPages);
    return pages;
  } finally {
    await close();
  }
}

/** Join selected pages into one text, optionally with "--- Page N ---" markers. */
export function joinPages(pages: PageText[], selected: number[] | null, markers: boolean) {
  const chosen = selected ? pages.filter((p) => selected.includes(p.page)) : pages;
  return chosen
    .map((p) => (markers ? `--- Page ${p.page} ---\n${p.text}` : p.text))
    .filter((t) => t.trim() !== "")
    .join("\n\n");
}

/** A PDF with almost no text per page is probably scanned. */
export function looksScanned(pages: PageText[]) {
  if (pages.length === 0) return false;
  const words = pages.reduce((n, p) => n + p.words, 0);
  return words / pages.length < 5;
}
