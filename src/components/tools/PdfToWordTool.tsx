"use client";

// PDF to Word: turns a PDF into an editable .docx (headings, bold/italic, lists,
// tables, links) in the browser. The structure comes from lib/pdfMarkdown.ts and
// is written as Word XML by lib/docx.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FileText, KeyRound, Loader2, ScanText } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { OcrLanguagePicker, OcrProgressBar } from "@/components/OcrControls";
import { Preview } from "@/components/tools/PdfToMarkdownTool";
import { blocksToDocx } from "@/lib/docx";
import { downloadBlob } from "@/lib/download";
import { baseName, displayName, safeDownloadName } from "@/lib/files";
import { ocrPdf, type OcrProgress } from "@/lib/ocr";
import { ocrTextToBlocks, pagesToBlocks, readRawPages, type MdBlock, type RawPage } from "@/lib/pdfMarkdown";
import { describePdfjsError, openPdf, passwordProblem } from "@/lib/pdfRender";

export default function PdfToWordTool() {
  const [file, setFile] = useState<File | null>(null);
  const [raw, setRaw] = useState<RawPage[] | null>(null);
  const [ocrBlocks, setOcrBlocks] = useState<MdBlock[] | null>(null);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [removeHeaders, setRemoveHeaders] = useState(true);
  const [pageBreaks, setPageBreaks] = useState(false);
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);
  const passwordUsed = useRef<string | undefined>(undefined);

  useEffect(() => {
    const r = run;
    return () => {
      r.current++; // stop work if the user leaves the page
    };
  }, []);

  async function read(f: File, pw?: string) {
    const id = ++run.current;
    setFile(f);
    setRaw(null);
    setOcrBlocks(null);
    setError("");
    setProgress({ done: 0, total: 0 });
    try {
      const { doc, close } = await openPdf(f, pw);
      try {
        const pages = await readRawPages(
          doc,
          (done, total) => id === run.current && setProgress({ done, total }),
          () => id !== run.current,
        );
        if (id !== run.current || !pages) return;
        passwordUsed.current = pw;
        setLocked(null);
        setPassword("");
        setRaw(pages);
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
      if (id === run.current) setProgress(null);
    }
  }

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
        "",
        (p) => id === run.current && setOcrProgress(p),
        () => id !== run.current,
      );
      if (id !== run.current) return;
      setOcrBlocks(ocrTextToBlocks(result.map((r) => r.text)));
    } catch (e) {
      if (id === run.current)
        setError(
          e instanceof Error && /fetch|network|load/i.test(e.message)
            ? "Couldn't download the OCR language data. Check your internet connection and try again."
            : "OCR failed on this PDF. Please try again.",
        );
    } finally {
      if (id === run.current) setOcrProgress(null);
    }
  }

  function reset() {
    run.current++;
    setFile(null);
    setRaw(null);
    setOcrBlocks(null);
    setLocked(null);
    setPassword("");
    setError("");
    setProgress(null);
    setOcrProgress(null);
  }

  const blocks = useMemo(
    () => ocrBlocks ?? (raw ? pagesToBlocks(raw, { removeHeaders, pageBreaks }) : null),
    [raw, ocrBlocks, removeHeaders, pageBreaks],
  );
  const chars = raw ? raw.reduce((n, p) => n + p.items.reduce((m, i) => m + i.str.trim().length, 0), 0) : 0;
  const scanned = !!raw && !ocrBlocks && chars / Math.max(1, raw.length) < 20;
  const hasText = !!blocks && blocks.some((b) => b.type !== "pagebreak");
  const stats = blocks
    ? {
        headings: blocks.filter((b) => b.type === "heading").length,
        lists: blocks.filter((b) => b.type === "list").length,
        tables: blocks.filter((b) => b.type === "table").length,
      }
    : null;

  async function download() {
    if (!file || !blocks) return;
    setSaving(true);
    try {
      const blob = await blocksToDocx(blocks, baseName(file.name));
      downloadBlob(blob, safeDownloadName(baseName(file.name), "docx"));
    } catch {
      setError("Couldn't create the Word file. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone
          pickUpHandoff
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={100}
          onFiles={(f) => f[0] && void read(f[0])}
          title="Drop a PDF here"
          hint="PDF · up to 100 MB · converted in your browser, nothing is uploaded"
        />
      )}

      {progress && (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {progress.total ? `Reading page ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Opening the PDF…"}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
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
            <button type="submit" disabled={!password || !!progress} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              Open PDF
            </button>
            <button type="button" onClick={reset} className={btn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {file && scanned && (
        <section className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-amber-900">
            <ScanText className="h-5 w-5" aria-hidden="true" /> This PDF looks scanned
          </h2>
          <p className="text-sm text-amber-900">
            Its pages are pictures, so there is no text to convert. OCR can read the words first; the Word file will then have plain paragraphs, without
            headings or bold text.
          </p>
          <OcrLanguagePicker value={langs} onChange={setLangs} disabled={!!ocrProgress} />
          {ocrProgress ? (
            <OcrProgressBar progress={ocrProgress} onCancel={() => run.current++} />
          ) : (
            <div className="flex gap-3">
              <button type="button" onClick={() => void runOcr()} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">
                Read with OCR
              </button>
              <button type="button" onClick={reset} className={btn}>
                Choose another PDF
              </button>
            </div>
          )}
        </section>
      )}

      {file && blocks && !scanned && (
        <section aria-labelledby="docx-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="docx-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5" aria-hidden="true" /> {displayName(file.name, 40)}
              </h2>
              {stats && (
                <p className="mt-1 text-sm text-slate-500">
                  {raw?.length ?? 0} page{raw?.length === 1 ? "" : "s"} · {stats.headings} heading{stats.headings === 1 ? "" : "s"} · {stats.lists} list
                  {stats.lists === 1 ? "" : "s"} · {stats.tables} table{stats.tables === 1 ? "" : "s"}
                  {ocrBlocks && " · read with OCR"}
                </p>
              )}
            </div>
            <button type="button" onClick={reset} className={btn}>
              Choose another PDF
            </button>
          </div>

          {!ocrBlocks && (
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={removeHeaders} onChange={(e) => setRemoveHeaders(e.target.checked)} className="h-4 w-4 accent-blue-600" />
                Remove repeated headers, footers and page numbers
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={pageBreaks} onChange={(e) => setPageBreaks(e.target.checked)} className="h-4 w-4 accent-blue-600" />
                Keep page breaks
              </label>
            </div>
          )}

          <button
            type="button"
            onClick={() => void download()}
            disabled={!hasText || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
            Download Word (.docx)
          </button>

          {!hasText ? (
            <p className="text-sm text-slate-600">No text was found in this PDF.</p>
          ) : (
            <div className="max-h-[36rem] overflow-y-auto rounded-lg border border-slate-200 p-4 sm:p-6">
              <Preview blocks={blocks} />
            </div>
          )}
          <p className="text-xs text-slate-500">
            You get editable text with Word headings, lists and tables, not an exact copy of the PDF&apos;s layout. Pictures are not included. Works best
            with PDFs made on a computer.
          </p>
        </section>
      )}
    </div>
  );
}
