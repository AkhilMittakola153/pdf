"use client";

// Extract images from PDF: saves every picture in a PDF as its own file, in the browser.
// Images are saved as PNG (exact); "Download all as JPG" converts them for smaller files.
import { useEffect, useRef, useState } from "react";
import { Download, FileArchive, ImageIcon, KeyRound, Loader2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { downloadBlob, downloadZip } from "@/lib/download";
import { baseName, displayName, formatBytes, safeDownloadName } from "@/lib/files";
import { findImages, imageToBlob } from "@/lib/pdfImages";
import { describePdfjsError, openPdf, passwordProblem } from "@/lib/pdfRender";

const MAX_IMAGES = 500;
const MIN_SIDE = 40; // smaller pictures are usually icons, bullets or lines

type Extracted = { name: string; page: number; width: number; height: number; blob: Blob; url: string };

/** PNG → JPG on a white background (JPG has no transparency). */
async function pngToJpg(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas is not available in this browser.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0);
    const out = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not convert."))), "image/jpeg", 0.92));
    canvas.width = canvas.height = 0;
    return out;
  } finally {
    bmp.close();
  }
}

export default function ExtractImagesTool() {
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<Extracted[] | null>(null);
  const [skippedSmall, setSkippedSmall] = useState(0);
  const [skipSmall, setSkipSmall] = useState(true);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);
  const urls = useRef<string[]>([]);
  const lastPassword = useRef<string | undefined>(undefined);

  function freeUrls() {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
    urls.current = [];
  }

  useEffect(() => {
    const r = run;
    return () => {
      r.current++; // stop work if the user leaves the page
      freeUrls();
    };
  }, []);

  async function extract(f: File, pw: string | undefined, small: boolean) {
    const id = ++run.current;
    freeUrls();
    setFile(f);
    setImages(null);
    setError("");
    setBusy(true);
    setStatus("Opening the PDF…");
    try {
      const { doc, close } = await openPdf(f, pw);
      try {
        const found = await findImages(
          doc,
          small ? MIN_SIDE : 1,
          (done, total) => id === run.current && setStatus(`Looking for images on page ${Math.min(done + 1, total)} of ${total}…`),
          () => id !== run.current,
        );
        if (!found || id !== run.current) return;
        lastPassword.current = pw;
        setLocked(null);
        setPassword("");
        // Save each image before closing the PDF (PDF.js frees its pictures on close)
        const list = found.images.slice(0, MAX_IMAGES);
        const out: Extracted[] = [];
        const stem = baseName(f.name);
        for (let i = 0; i < list.length; i++) {
          if (id !== run.current) return;
          setStatus(`Saving image ${i + 1} of ${list.length}…`);
          const im = list[i];
          try {
            const blob = await imageToBlob(im.image, "image/png");
            const url = URL.createObjectURL(blob);
            urls.current.push(url);
            out.push({ name: `${stem}-page${im.page}-${i + 1}.png`, page: im.page, width: im.width, height: im.height, blob, url });
          } catch {
            // one picture that can't be saved shouldn't stop the rest
          }
        }
        setSkippedSmall(found.skippedSmall);
        setImages(out);
        if (found.images.length > MAX_IMAGES) setError(`This PDF has ${found.images.length} images; the first ${MAX_IMAGES} are shown.`);
      } finally {
        await close();
      }
    } catch (e) {
      if (id !== run.current) return;
      const p = passwordProblem(e);
      if (p) setLocked({ file: f, wrong: p === "wrong" });
      else {
        setError(describePdfjsError(e));
        setFile(null);
      }
    } finally {
      if (id === run.current) {
        setBusy(false);
        setStatus("");
      }
    }
  }

  function reset() {
    run.current++;
    freeUrls();
    setFile(null);
    setImages(null);
    setLocked(null);
    setPassword("");
    setError("");
    setStatus("");
    setBusy(false);
  }

  async function downloadAll(format: "png" | "jpg") {
    if (!file || !images?.length) return;
    setBusy(true);
    try {
      const files =
        format === "png"
          ? images.map((im) => ({ name: im.name, blob: im.blob }))
          : await Promise.all(images.map(async (im) => ({ name: im.name.replace(/\.png$/, ".jpg"), blob: await pngToJpg(im.blob) })));
      await downloadZip(files, safeDownloadName(`${baseName(file.name)}-images`, "zip"));
    } catch {
      setError("Couldn't create the ZIP file. Try downloading the images one by one.");
    } finally {
      setBusy(false);
    }
  }

  const total = images?.reduce((n, im) => n + im.blob.size, 0) ?? 0;
  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!file && (
        <>
          <Dropzone
            pickUpHandoff
            accept={["pdf"]}
            multiple={false}
            maxSizeMB={100}
            onFiles={(f) => f[0] && void extract(f[0], undefined, skipSmall)}
            title="Drop a PDF here"
            hint="PDF · up to 100 MB · images are extracted in your browser, nothing is uploaded"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={skipSmall} onChange={(e) => setSkipSmall(e.target.checked)} className="h-4 w-4 accent-blue-600" />
            Skip tiny images (icons, bullets and lines under {MIN_SIDE} px)
          </label>
        </>
      )}

      <div role="status" aria-live="polite" className="text-sm text-slate-700">
        {status && (
          <p className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {status}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {locked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password) void extract(locked.file, password, skipSmall);
          }}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <KeyRound className="h-5 w-5" aria-hidden="true" /> This PDF has a password
          </h2>
          <p className="text-sm text-slate-600">It&apos;s used only in this browser to open the file.</p>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              autoFocus
              className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </label>
          {locked.wrong && <p className="text-sm font-medium text-red-700">That password didn&apos;t work. Try again.</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={!password || busy} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              Open PDF
            </button>
            <button type="button" onClick={reset} className={btn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {file && images && (
        <section aria-labelledby="img-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="img-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <ImageIcon className="h-5 w-5" aria-hidden="true" />
                {images.length ? `${images.length} image${images.length === 1 ? "" : "s"} found` : "No images found"}
              </h2>
              <p className="truncate text-sm text-slate-600">
                {displayName(file.name, 40)}
                {images.length > 0 && ` · ${formatBytes(total)} as PNG`}
                {skippedSmall > 0 && ` · ${skippedSmall} tiny image${skippedSmall === 1 ? "" : "s"} skipped`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {skippedSmall > 0 && (
                <button type="button" onClick={() => { setSkipSmall(false); void extract(file, lastPassword.current, false); }} disabled={busy} className={btn}>
                  Include tiny images
                </button>
              )}
              <button type="button" onClick={reset} disabled={busy} className={btn}>
                Choose another PDF
              </button>
            </div>
          </div>

          {images.length === 0 ? (
            <p className="text-sm text-slate-700">
              This PDF has no embedded pictures. Text, tables and drawings made of lines aren&apos;t images. To save whole pages as pictures, use PDF to Image.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void downloadAll("png")}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileArchive className="h-4 w-4" aria-hidden="true" />}
                  Download all (PNG, ZIP)
                </button>
                <button type="button" onClick={() => void downloadAll("jpg")} disabled={busy} className={btn}>
                  <FileArchive className="h-4 w-4" aria-hidden="true" /> Download all as JPG (smaller)
                </button>
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {images.map((im) => (
                  <li key={im.url} className="flex flex-col overflow-hidden rounded-lg border border-slate-200">
                    <div className="flex h-36 items-center justify-center bg-[repeating-conic-gradient(#f1f5f9_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={im.url} alt={`Image from page ${im.page}`} className="max-h-full max-w-full object-contain" />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-2 py-1.5 text-xs text-slate-600">
                      <span>
                        Page {im.page} · {im.width}×{im.height}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadBlob(im.blob, im.name)}
                        aria-label={`Download image from page ${im.page}, ${im.width} by ${im.height}`}
                        className="rounded p-1 text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-slate-500">
                Images are saved at the size stored in the PDF. An image used on several pages, like a logo, is listed once.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
