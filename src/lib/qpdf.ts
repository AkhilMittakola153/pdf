// qpdf (WebAssembly) for Unlock PDF and Protect PDF. It is loaded from
// /public/qpdf only when needed (copied there by scripts/copy-qpdf.mjs), as a
// plain script: never import it through the bundler (it has Node-only code).
// Note: this build can't use qpdf's damaged-file recovery (C++ exceptions are
// off in WebAssembly), so Repair PDF uses pdf-lib/PDF.js instead.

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
        else reject(new Error("The PDF engine could not be started."));
      };
      s.onerror = () => reject(new Error("The PDF engine could not be loaded. Check your internet connection and try again."));
      document.head.appendChild(s);
    });
    factory.catch(() => {
      factory = null; // allow a retry
    });
  }
  return factory;
}

/**
 * Run qpdf on a file. `args` use "/in.pdf" for the input and "/out.pdf" for
 * the output. ok = exit code 0 (done) or 3 (done with warnings). qpdf may leave
 * a partial output file when it fails, so only trust `output` when ok. Commands
 * that write no file (e.g. --check) return output null.
 */
export async function runQpdf(file: File, args: string[]): Promise<{ ok: boolean; output: Uint8Array | null }> {
  const create = await loadQpdf();
  const qpdf = await create({ locateFile: () => QPDF_WASM, noInitialRun: true, print: () => {}, printErr: () => {} });
  qpdf.FS.writeFile("/in.pdf", new Uint8Array(await file.arrayBuffer()));
  let code: number;
  try {
    code = qpdf.callMain(args);
  } catch (e) {
    code = typeof (e as { status?: unknown })?.status === "number" ? (e as { status: number }).status : 2;
  }
  const ok = code === 0 || code === 3;
  let output: Uint8Array | null = null;
  if (ok) {
    try {
      output = qpdf.FS.readFile("/out.pdf");
    } catch {
      // no output file for this command
    }
  }
  return { ok, output };
}
