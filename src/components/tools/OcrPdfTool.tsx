"use client";

// OCR PDF: turns a scanned PDF into a searchable one. Pages look exactly the
// same; an invisible text layer is added so text can be searched and copied.
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, ExternalLink, Loader2, ScanText } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import { OcrLanguagePicker, OcrProgressBar } from "@/components/OcrControls";
import PdfFileCard from "@/components/PdfFileCard";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { describePdfError, readPdfPageCount } from "@/lib/mergePdf";
import type { OcrProgress } from "@/lib/ocr";
import { makeSearchablePdf } from "@/lib/searchablePdf";
import { STICKY_ACTIONS } from "@/lib/ui";

type Result = { blob: Blob; url: string; name: string; ocrPages: number; skippedPages: number };

export default function OcrPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [opening, setOpening] = useState(false);
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [skipText, setSkipText] = useState(true);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const run = useRef(0); // a new number stops the previous run
  const resultUrl = useRef<string | null>(null);

  useEffect(() => {
    const ref = resultUrl;
    const r = run;
    return () => {
      r.current++; // stop OCR if the user leaves the page
      if (ref.current) URL.revokeObjectURL(ref.current);
    };
  }, []);

  function clearResult() {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setNotice("");
    setError("");
  }

  async function handleFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    clearResult();
    setFile(null);
    setOpening(true);
    try {
      setPageCount(await readPdfPageCount(f)); // also catches password-protected or broken PDFs
      setFile(f);
    } catch (e) {
      setError(`This PDF ${describePdfError(e)}`);
    } finally {
      setOpening(false);
    }
  }

  function reset() {
    run.current++;
    clearResult();
    setFile(null);
    setPageCount(0);
    setProgress(null);
  }

  async function start() {
    if (!file) return;
    const id = ++run.current;
    clearResult();
    setProgress({ message: "Loading the OCR engine", progress: 0 });
    try {
      const out = await makeSearchablePdf(
        file,
        langs,
        skipText,
        (p) => id === run.current && setProgress(p),
        () => id !== run.current,
      );
      if (id !== run.current) return;
      if (!out) return;
      if (out.ocrPages === 0) {
        setNotice("Every page already has real text, so this PDF is already searchable. Nothing was changed.");
        return;
      }
      const url = URL.createObjectURL(out.blob);
      resultUrl.current = url;
      setResult({ ...out, url, name: safeDownloadName(`${baseName(file.name)}-searchable`, "pdf") });
    } catch (e) {
      if (id !== run.current) return;
      const msg = e instanceof Error ? e.message : "";
      setError(
        /fetch|network|load/i.test(msg)
          ? "Couldn't download the OCR language data. Check your internet connection and try again."
          : msg.startsWith("This PDF")
            ? msg
            : "OCR failed on this PDF. Please try again, or split it into smaller parts first.",
      );
    } finally {
      if (id === run.current) setProgress(null);
    }
  }

  const busy = progress !== null;

  return (
    <div className="space-y-6">
      {!file && !opening && (
        <Dropzone pickUpHandoff accept={["pdf"]} multiple={false} maxSizeMB={100} onFiles={(f) => void handleFiles(f)} title="Drop a scanned PDF here" />
      )}

      {opening && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening PDF…
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {file && (
        <>
          <PdfFileCard file={file} pageCount={pageCount} onReset={reset} disabled={busy} />

          <section aria-labelledby="ocr-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 id="ocr-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <ScanText className="h-5 w-5 text-blue-600" aria-hidden="true" /> Make it searchable
            </h2>
            <OcrLanguagePicker value={langs} onChange={(v) => { clearResult(); setLangs(v); }} disabled={busy} />
            <label className="flex items-start gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={skipText}
                onChange={(e) => {
                  clearResult();
                  setSkipText(e.target.checked);
                }}
                disabled={busy}
                className="mt-0.5 h-4 w-4 accent-blue-600"
              />
              <span>
                Skip pages that already have text <span className="text-slate-500">(faster, and avoids repeated text)</span>
              </span>
            </label>
            <p className="text-xs text-slate-500">
              Runs on your device: the PDF is not uploaded. Each page takes a few seconds, longer on phones. The first time, each
              language&apos;s data (a few MB) is downloaded once.
            </p>

            <div className={STICKY_ACTIONS}>
              {busy ? (
                <OcrProgressBar progress={progress} onCancel={() => { run.current++; setProgress(null); }} />
              ) : (
                <button
                  type="button"
                  onClick={() => void start()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Make PDF searchable
                </button>
              )}
            </div>
          </section>
        </>
      )}

      {notice && (
        <p role="status" className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {notice}
        </p>
      )}

      {result && (
        <section aria-label="Your searchable PDF" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{result.name}</p>
              <p className="text-sm text-slate-700">
                {result.ocrPages} page{result.ocrPages === 1 ? "" : "s"} made searchable
                {result.skippedPages > 0 && ` · ${result.skippedPages} already had text`} · {formatBytes(result.blob.size)}
              </p>
            </div>
            <a
              href={result.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open
            </a>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, result.name)}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </button>
          </div>
          <p className="text-sm text-slate-700">Open it and press Ctrl+F (or Find on a phone) to search. OCR can misread some words, especially in poor scans.</p>
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/ocr-pdf" />
        </section>
      )}
    </div>
  );
}
