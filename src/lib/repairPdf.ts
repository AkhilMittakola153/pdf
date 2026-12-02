// Repair PDF: fixes PDFs that apps or upload forms reject as "damaged".
// 1. Rebuild: pdf-lib reads the objects one by one (it doesn't trust the broken
//    index), and saving writes a fresh, correct structure. Text stays selectable.
// 2. Salvage a cut-off file (e.g. an interrupted download): keep everything up
//    to the last complete object, add the missing closing section, and copy
//    only the pages whose content survived. Text stays selectable.
// 3. If that fails but PDF.js can still show the pages, the readable pages
//    are redrawn as images into a new PDF.
// (qpdf's own recovery isn't available in the browser build; see lib/qpdf.ts.)
import { describePdfjsError, openPdf, renderPage } from "@/lib/pdfRender";
import { runQpdf } from "@/lib/qpdf";
import { SITE } from "@/lib/site";

export type RepairResult = {
  blob: Blob;
  method: "rebuilt" | "salvaged" | "images";
  damaged: boolean; // false = qpdf found no problems; a clean copy was made anyway
  pages: number; // pages in the repaired PDF
  lostPages: number; // pages that couldn't be recovered (salvaged and image methods)
};

const IMAGE_DPI = 150;

const toFile = (bytes: Uint8Array, name: string) => new File([new Uint8Array(bytes)], name, { type: "application/pdf" });

/** Bytes ↔ a "binary string" (one character per byte), so text searches work on any file. */
function bytesToBinary(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return s;
}
function binaryToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

/** Cut-off file: keep up to the last complete object and add a closing trailer pointing to the catalog. */
function closeTruncated(bytes: Uint8Array): Uint8Array | null {
  const s = bytesToBinary(bytes);
  const end = s.lastIndexOf("endobj");
  if (end < 0) return null;
  const head = s.slice(0, end + 6);
  const catalog = [...head.matchAll(/(\d+)\s+(\d+)\s+obj\s*<<(?:(?!endobj)[\s\S])*?\/Type\s*\/Catalog/g)].pop();
  if (!catalog) return null;
  return binaryToBytes(`${head}\ntrailer\n<< /Root ${catalog[1]} ${catalog[2]} R >>\n%%EOF\n`);
}

/** Does PDF.js open this and find at least one page? Returns the page count, or 0. */
async function opensFine(file: File): Promise<number> {
  try {
    const { doc, close } = await openPdf(file);
    const n = doc.numPages;
    await doc.getPage(1); // the first page must really load
    await close();
    return n;
  } catch {
    return 0;
  }
}

export async function repairPdf(
  file: File,
  onStatus: (message: string) => void,
  isCancelled: () => boolean,
): Promise<RepairResult | null> {
  const { PDFDocument, EncryptedPDFError } = await import("pdf-lib");

  // Diagnose: qpdf --check reports structural damage (it can't fix it in the browser)
  onStatus("Checking the PDF…");
  let damaged = true;
  try {
    damaged = !(await runQpdf(file, ["--check", "/in.pdf"])).ok;
  } catch {
    // engine didn't load: assume damaged and try to repair anyway
  }
  if (isCancelled()) return null;

  // Method 1: rebuild the structure
  onStatus("Rebuilding the PDF structure…");
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false, throwOnInvalidObject: false });
    if (doc.getPageCount() > 0) {
      const bytes = await doc.save({ useObjectStreams: false }); // plain structure, readable by older apps too
      const pages = await opensFine(toFile(bytes, file.name));
      if (pages > 0) return { blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), method: "rebuilt", damaged, pages, lostPages: 0 };
    }
  } catch (e) {
    if (e instanceof EncryptedPDFError || (e instanceof Error && /encrypt/i.test(e.message))) {
      throw new Error("This PDF has a password. Unlock it first with Unlock PDF, then repair it.");
    }
    // otherwise fall through to method 2
  }
  if (isCancelled()) return null;

  // Method 2: salvage a cut-off file, keeping only pages whose content survived
  onStatus("Recovering the complete pages…");
  try {
    const closed = closeTruncated(new Uint8Array(await file.arrayBuffer()));
    if (closed) {
      const { PDFName, PDFArray, PDFNumber } = await import("pdf-lib");
      // updateMetadata false: otherwise new objects could take the numbers of missing ones
      const src = await PDFDocument.load(closed, { updateMetadata: false, throwOnInvalidObject: false });
      const complete: number[] = [];
      src.getPages().forEach((page, i) => {
        const ref = page.node.get(PDFName.of("Contents"));
        const contents = ref ? src.context.lookup(ref) : undefined;
        const parts = contents instanceof PDFArray ? contents.asArray().map((r) => src.context.lookup(r)) : [contents];
        if (contents && parts.every(Boolean)) complete.push(i);
      });
      if (complete.length > 0) {
        const out = await PDFDocument.create();
        (await out.copyPages(src, complete)).forEach((p) => out.addPage(p));
        out.setProducer(`${SITE.name} (pdf-lib)`);
        const bytes = await out.save({ useObjectStreams: false });
        const pages = await opensFine(toFile(bytes, file.name));
        if (pages > 0) {
          const declared = src.catalog.lookup(PDFName.of("Pages"));
          const count = declared && "lookup" in declared ? (declared as { lookup: (n: unknown) => unknown }).lookup(PDFName.of("Count")) : undefined;
          const total = count instanceof PDFNumber ? count.asNumber() : complete.length;
          return {
            blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
            method: "salvaged",
            damaged: true,
            pages,
            lostPages: Math.max(0, total - pages),
          };
        }
      }
    }
  } catch {
    // fall through to method 3
  }
  if (isCancelled()) return null;

  // Method 3: redraw whatever pages can still be shown
  let opened;
  try {
    opened = await openPdf(file);
  } catch (e) {
    if (e instanceof Error && e.name === "PasswordException") throw new Error(describePdfjsError(e));
    throw new Error("This PDF is too damaged to repair: no readable pages were found.");
  }
  const { doc, close } = opened;
  try {
    const out = await PDFDocument.create();
    out.setCreator(SITE.name);
    out.setProducer(`${SITE.name} (pdf-lib)`);
    let lost = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      if (isCancelled()) return null;
      onStatus(`Recovering page ${p} of ${doc.numPages}…`);
      try {
        const page = await doc.getPage(p);
        const vp = page.getViewport({ scale: 1 });
        const r = await renderPage(doc, p, IMAGE_DPI / 72, "image/jpeg", 0.85);
        const img = await out.embedJpg(await r.blob.arrayBuffer());
        out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
      } catch {
        lost++; // this page is beyond repair
      }
    }
    if (out.getPageCount() === 0) throw new Error("This PDF is too damaged to repair: no readable pages were found.");
    const bytes = await out.save({ useObjectStreams: true });
    return { blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), method: "images", damaged: true, pages: out.getPageCount(), lostPages: lost };
  } finally {
    await close();
  }
}
