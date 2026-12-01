// OCR (optical character recognition) with Tesseract.js, fully in the browser.
// The image never leaves the device. The first time a language is used, its
// language data (a few MB) is downloaded once and then kept in the browser cache.
// Tesseract.js is loaded only when OCR starts, so other pages stay fast.
import type { PageText } from "@/lib/pdfText";
import { countWords } from "@/lib/pdfText";
import { openPdf, parsePageRange, renderPage } from "@/lib/pdfRender";

export const OCR_LANGS = [
  { code: "eng", label: "English" },
  { code: "hin", label: "Hindi" },
  { code: "tel", label: "Telugu" },
  { code: "tam", label: "Tamil" },
  { code: "kan", label: "Kannada" },
  { code: "mal", label: "Malayalam" },
  { code: "mar", label: "Marathi" },
  { code: "ben", label: "Bengali" },
  { code: "guj", label: "Gujarati" },
] as const;
export const MAX_OCR_LANGS = 3;

export type OcrProgress = { message: string; progress: number }; // progress 0–1 for the current step
type Logger = { status: string; progress: number };

export const OCR_SCALE = 300 / 72; // render PDF pages at about 300 DPI, which OCR reads best

function describeStatus(status: string) {
  if (status.includes("traineddata")) return "Downloading language data (first time only)";
  if (status.includes("core")) return "Loading the OCR engine";
  if (status.includes("initializ")) return "Starting the OCR engine";
  return "Reading text";
}

/** Start an OCR worker for the chosen languages. Call terminate() when done. */
export async function createOcr(langs: string[], onProgress: (p: OcrProgress) => void, prefix = () => "") {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(langs.join("+"), 1, {
    logger: (m: Logger) => {
      const base = describeStatus(m.status);
      onProgress({ message: base === "Reading text" ? prefix() || base : base, progress: m.progress ?? 0 });
    },
  });
  return {
    async recognize(image: Blob | HTMLCanvasElement) {
      const { data } = await worker.recognize(image);
      return (data.text ?? "").replace(/\n{3,}/g, "\n\n").trim();
    },
    /** OCR an image and return a one-page PDF with only the invisible text layer (for searchable PDFs). */
    async recognizePdf(image: Blob | HTMLCanvasElement) {
      const { data } = await worker.recognize(image, { pdfTextOnly: true }, { pdf: true, text: false });
      if (!data.pdf) throw new Error("The text layer could not be created.");
      return new Uint8Array(data.pdf);
    },
    terminate: () => worker.terminate(),
  };
}

/** OCR the chosen pages of a (scanned) PDF. */
export async function ocrPdf(
  file: File,
  password: string | undefined,
  langs: string[],
  range: string,
  onProgress: (p: OcrProgress) => void,
  isCancelled: () => boolean,
): Promise<PageText[]> {
  const { doc, close } = await openPdf(file, password);
  let current = "";
  const ocr = await createOcr(langs, onProgress, () => current);
  try {
    const pages = (range.trim() && parsePageRange(range, doc.numPages)) || Array.from({ length: doc.numPages }, (_, i) => i + 1);
    const out: PageText[] = [];
    for (const [i, p] of pages.entries()) {
      if (isCancelled()) break;
      current = `Reading page ${i + 1} of ${pages.length}`;
      onProgress({ message: current, progress: 0 });
      const { blob } = await renderPage(doc, p, OCR_SCALE, "image/png");
      const text = await ocr.recognize(blob);
      out.push({ page: p, text, words: countWords(text) });
    }
    return out;
  } finally {
    await ocr.terminate();
    await close();
  }
}

/** OCR several images, one after another. */
export async function ocrImages(
  files: File[],
  langs: string[],
  onProgress: (p: OcrProgress) => void,
  isCancelled: () => boolean,
): Promise<PageText[]> {
  let current = "";
  const ocr = await createOcr(langs, onProgress, () => current);
  try {
    const out: PageText[] = [];
    for (const [i, f] of files.entries()) {
      if (isCancelled()) break;
      current = files.length > 1 ? `Reading image ${i + 1} of ${files.length}` : "Reading text";
      onProgress({ message: current, progress: 0 });
      const text = await ocr.recognize(f);
      out.push({ page: i + 1, text, words: countWords(text) });
    }
    return out;
  } finally {
    await ocr.terminate();
  }
}
