"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, FileText, KeyRound, Loader2, ScanText, TriangleAlert } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { OcrLanguagePicker, OcrProgressBar } from "@/components/OcrControls";
import { useHandoff } from "@/hooks/useHandoff";
import { downloadBlob } from "@/lib/download";
import { baseName, displayName, safeDownloadName } from "@/lib/files";
import { describePdfjsError, parsePageRange, passwordProblem } from "@/lib/pdfRender";
import { ocrPdf, type OcrProgress } from "@/lib/ocr";
import { countWords, extractPages, joinPages, looksScanned, type PageText } from "@/lib/pdfText";
import { STICKY_ACTIONS } from "@/lib/ui";

export default function PdfToTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageText[] | null>(null);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [range, setRange] = useState("");
  const [markers, setMarkers] = useState(true);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [ocrRange, setOcrRange] = useState("");
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [usedOcr, setUsedOcr] = useState(false);
  const [showOcr, setShowOcr] = useState(false);
  const run = useRef(0);
  const passwordUsed = useRef<string | undefined>(undefined);

  useEffect(() => () => void run.current++, []); // stop reading if the user leaves the page

  const total = pages?.length ?? 0;
  const pageCount = useRef(0);
  const selected = range.trim() && !usedOcr ? parsePageRange(range, total) : null;
  const rangeInvalid = range.trim() !== "" && selected === null;
  const text = pages ? joinPages(pages, selected, markers) : "";
  const words = countWords(text);
  const scanned = pages ? looksScanned(pages) : false;

  async function read(f: File, pw?: string) {
    const id = ++run.current;
    setFile(f);
    setPages(null);
    setError("");
    setRange("");
    setUsedOcr(false);
    setShowOcr(false);
    setOcrRange("");
    setProgress({ done: 0, total: 0 });
    try {
      const result = await extractPages(
        f,
        pw,
        (done, t) => id === run.current && setProgress({ done, total: t }),
        () => id !== run.current,
      );
      if (id !== run.current) return;
      passwordUsed.current = pw;
      pageCount.current = result.length;
      setLocked(null);
      setPassword("");
      setPages(result);
    } catch (e) {
      if (id !== run.current) return;
      const p = passwordProblem(e);
      if (p) setLocked({ file: f, wrong: p === "wrong" });
      else setError(describePdfjsError(e));
    } finally {
      if (id === run.current) setProgress(null);
    }
  }

  useHandoff((files) => files[0] && void read(files[0]));

  const ocrRangeInvalid = ocrRange.trim() !== "" && parsePageRange(ocrRange, pageCount.current) === null;

  async function runOcr() {
    if (!file) return;
    const id = ++run.current;
    setError("");
    setOcrProgress({ message: "Loading the OCR engine", progress: 0 });
    try {
      const result = await ocrPdf(
        file,
        passwordUsed.current,
        langs,
        ocrRange,
        (p) => id === run.current && setOcrProgress(p),
        () => id !== run.current,
      );
      if (id !== run.current && result.length === 0) return;
      setPages(result);
      setUsedOcr(true);
      setShowOcr(false);
      setRange("");
    } catch (e) {
      if (id === run.current) {
        setError(
          e instanceof Error && /fetch|network|load/i.test(e.message)
            ? "Couldn't download the OCR language data. Check your internet connection and try again."
            : "OCR failed on this PDF. Please try again, or try fewer pages.",
        );
      }
    } finally {
      setOcrProgress(null);
    }
  }

  function reset() {
    run.current++;
    setFile(null);
    setPages(null);
    setLocked(null);
    setPassword("");
    setError("");
    setProgress(null);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy automatically. Select the text and copy it instead.");
    }
  }

  function download() {
    if (!file) return;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    downloadBlob(blob, safeDownloadName(baseName(file.name), "txt"));
  }

  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={200}
          onFiles={(f) => f[0] && void read(f[0])}
          title="Add a PDF"
          hint="Text is read in your browser · nothing is uploaded"
        />
      )}

      {progress && (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {progress.total ? `Reading page ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Opening the PDF…"}
        </p>
      )}

      {locked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password) void read(locked.file, password);
          }}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <KeyRound className="h-5 w-5" aria-hidden="true" /> This PDF has a password
          </h2>
          <p className="text-sm text-slate-600">Bank statements and e-Aadhaar often have one. It&apos;s used only in this browser to open the file.</p>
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
            <button type="submit" disabled={!password || !!progress} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              Open PDF
            </button>
            <button type="button" onClick={reset} className={btn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {file && pages && (
        <section aria-labelledby="text-h" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="text-h" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5" aria-hidden="true" /> {displayName(file.name, 40)}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {total} {total === 1 ? "page" : "pages"} · {words.toLocaleString("en-IN")} words · {text.length.toLocaleString("en-IN")} characters
              </p>
            </div>
            <button type="button" onClick={reset} className={btn}>
              Use another PDF
            </button>
          </div>

          {usedOcr && (
            <p className="flex gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
              <ScanText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Text read with OCR. Check names, numbers and dates against the original, as OCR can make mistakes.
            </p>
          )}

          {scanned && !usedOcr && (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                Little or no text was found. This PDF is probably <strong>scanned</strong> (pictures of pages). Use OCR below to read the
                text from the page images.
              </p>
            </div>
          )}

          {!usedOcr && !scanned && !showOcr && !ocrProgress && (
            <button type="button" onClick={() => setShowOcr(true)} className="text-sm font-medium text-blue-700 underline">
              Text missing or garbled? Read it with OCR instead
            </button>
          )}

          {!usedOcr && (scanned || showOcr || ocrProgress) && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <ScanText className="h-5 w-5" aria-hidden="true" /> Read text with OCR
              </h3>
              <OcrLanguagePicker value={langs} onChange={setLangs} disabled={!!ocrProgress} />
              {pageCount.current > 1 && (
                <label className="block text-sm font-medium text-slate-700">
                  Pages (optional)
                  <input
                    value={ocrRange}
                    onChange={(e) => setOcrRange(e.target.value)}
                    disabled={!!ocrProgress}
                    placeholder={`e.g. 1-3 (all ${pageCount.current})`}
                    className="mt-1 block w-48 rounded-lg border border-slate-300 px-3 py-2 text-base"
                  />
                </label>
              )}
              {ocrRangeInvalid && <p className="text-sm text-amber-700">Use page numbers from 1 to {pageCount.current}, like 1-3, 5.</p>}
              <p className="text-xs text-slate-500">
                Runs on your device: the PDF is not uploaded. The first time, each language&apos;s data (a few MB) is downloaded once.
                Each page takes a few seconds, longer on phones.
              </p>
              {ocrProgress ? (
                <OcrProgressBar progress={ocrProgress} onCancel={() => run.current++} />
              ) : (
                <button
                  type="button"
                  onClick={() => void runOcr()}
                  disabled={ocrRangeInvalid}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <ScanText className="h-4 w-4" aria-hidden="true" /> Start OCR
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-end gap-5">
            {total > 1 && !usedOcr && (
              <label className="text-sm font-medium text-slate-700">
                Pages (optional)
                <input
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder={`e.g. 1-3, 5 (all ${total})`}
                  className="mt-1 block w-48 rounded-lg border border-slate-300 px-3 py-2 text-base"
                />
              </label>
            )}
            <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
              <input type="checkbox" checked={markers} onChange={(e) => setMarkers(e.target.checked)} className="h-4 w-4 accent-blue-600" />
              Show page numbers
            </label>
          </div>
          {rangeInvalid && <p className="text-sm text-amber-700">Use page numbers from 1 to {total}, like 1-3, 5.</p>}

          <textarea
            readOnly
            value={text}
            aria-label="Extracted text"
            className="h-80 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-sm leading-relaxed text-slate-800"
          />

          <div className={STICKY_ACTIONS}>
            <button
              type="button"
              onClick={() => void copy()}
              disabled={!text}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy text"}
            </button>
            <button type="button" onClick={download} disabled={!text} className={btn}>
              <Download className="h-4 w-4" aria-hidden="true" /> Download .txt
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Tables and multi-column layouts may come out in a different order than they appear on the page.
          </p>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}
    </div>
  );
}
