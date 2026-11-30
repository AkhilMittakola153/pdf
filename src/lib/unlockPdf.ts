// Unlock PDF: removes a PDF's password and restrictions with qpdf (WebAssembly),
// entirely in the browser. qpdf is loaded from /public/qpdf only when needed
// (copied there by scripts/copy-qpdf.mjs), so other pages stay fast.

type QpdfInstance = {
  callMain: (args: string[]) => number;
  FS: { writeFile: (path: string, data: Uint8Array) => void; readFile: (path: string) => Uint8Array };
};
type QpdfFactory = (opts: object) => Promise<QpdfInstance>;

const QPDF_JS = "/qpdf/qpdf.js";
const QPDF_WASM = "/qpdf/qpdf.wasm";

let factory: Promise<QpdfFactory> | null = null;

/** Load qpdf once, as a plain script (it is not bundled). */
function loadQpdf(): Promise<QpdfFactory> {
  if (!factory) {
    factory = new Promise<QpdfFactory>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = QPDF_JS;
      s.async = true;
      s.onload = () => {
        const f = (window as unknown as { Module?: QpdfFactory }).Module;
        if (typeof f === "function") resolve(f);
        else reject(new Error("The unlock engine could not be started."));
      };
      s.onerror = () => reject(new Error("The unlock engine could not be loaded. Check your internet connection and try again."));
      document.head.appendChild(s);
    });
    factory.catch(() => {
      factory = null; // allow a retry
    });
  }
  return factory;
}

export type PdfLockState = "none" | "locked";

/** "none" = not encrypted at all (nothing to unlock), "locked" = has a password or restrictions. */
export async function lockState(file: File): Promise<PdfLockState> {
  const { PDFDocument, EncryptedPDFError } = await import("pdf-lib");
  try {
    await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
    return "none";
  } catch (e) {
    if (e instanceof EncryptedPDFError || (e instanceof Error && e.message.toLowerCase().includes("encrypt"))) return "locked";
    throw new Error("This file is damaged or not a valid PDF.");
  }
}

export type UnlockResult = { ok: true; blob: Blob } | { ok: false; reason: "password" };

/**
 * Remove encryption. Without a password this works for PDFs that open freely
 * but block printing or copying. With a password it unlocks PDFs that ask for
 * one when opened. Returns reason "password" if a (correct) password is needed.
 */
export async function unlockPdf(file: File, password?: string): Promise<UnlockResult> {
  const create = await loadQpdf();
  const qpdf = await create({ locateFile: () => QPDF_WASM, noInitialRun: true, print: () => {}, printErr: () => {} });
  qpdf.FS.writeFile("/in.pdf", new Uint8Array(await file.arrayBuffer()));

  const args = ["/in.pdf", "--decrypt", "/out.pdf"];
  if (password) args.unshift(`--password=${password}`);
  let code: number;
  try {
    code = qpdf.callMain(args);
  } catch (e) {
    code = typeof (e as { status?: unknown })?.status === "number" ? (e as { status: number }).status : 2;
  }
  // 0 = done, 3 = done with warnings (the file is still fine). qpdf may leave a
  // partial output file when it fails, so the exit code decides, not the file.
  if (code !== 0 && code !== 3) return { ok: false, reason: "password" };
  const out = qpdf.FS.readFile("/out.pdf");
  return { ok: true, blob: new Blob([new Uint8Array(out)], { type: "application/pdf" }) };
}
