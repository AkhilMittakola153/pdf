"use client";

// PDF to Markdown: turns a PDF into Markdown (headings, bold/italic, lists,
// tables, links) in the browser. See lib/pdfMarkdown.ts for how it works.
// The preview is drawn from structured blocks, never from HTML in the PDF.
import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, Copy, Download, FileText, KeyRound, Loader2, ScanText } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { OcrLanguagePicker, OcrProgressBar } from "@/components/OcrControls";
import Segmented, { type Option } from "@/components/Segmented";
import { downloadBlob } from "@/lib/download";
import { baseName, displayName, safeDownloadName } from "@/lib/files";
import { ocrPdf, type OcrProgress } from "@/lib/ocr";
import { blocksToMarkdown, ocrTextToBlocks, pagesToBlocks, readRawPages, type Inline, type MdBlock, type RawPage } from "@/lib/pdfMarkdown";
import { describePdfjsError, openPdf, passwordProblem } from "@/lib/pdfRender";

type View = "preview" | "markdown";
const VIEWS: Option<View>[] = [
  { value: "preview", label: "Preview" },
  { value: "markdown", label: "Markdown" },
];

function InlineView({ inlines }: { inlines: Inline[] }) {
  return (
    <>
      {inlines.map((x, i) => {
        let node: ReactNode = x.text;
        if (x.italic) node = <em>{node}</em>;
        if (x.bold) node = <strong>{node}</strong>;
        if (x.href && /^(https?:|mailto:)/i.test(x.href))
          node = (
            <a href={x.href} target="_blank" rel="noopener noreferrer nofollow" className="text-blue-700 underline">
              {node}
            </a>
          );
        return <span key={i}>{node}</span>;
      })}
    </>
  );
}

/** Renders the converted document. Also used by PDF to Word. */
export function Preview({ blocks }: { blocks: MdBlock[] }) {
  return (
    <div className="space-y-4 text-slate-800">
      {blocks.map((b, i) => {
        if (b.type === "heading") {
          const cls = b.level === 1 ? "text-2xl font-bold" : b.level === 2 ? "text-xl font-bold" : "text-lg font-semibold";
          return (
            <p key={i} className={`${cls} text-slate-900`}>
              <InlineView inlines={b.inlines} />
            </p>
          );
        }
        if (b.type === "paragraph") return <p key={i} className="leading-relaxed"><InlineView inlines={b.inlines} /></p>;
        if (b.type === "pagebreak") return <hr key={i} className="border-slate-300" />;
        if (b.type === "list") {
          const items = b.items.map((it, k) => (
            <li key={k} className={it.depth ? "list-[circle]" : undefined} style={it.depth ? { marginLeft: `${it.depth * 1.5}rem` } : undefined}>
              <InlineView inlines={it.inlines} />
            </li>
          ));
          return b.ordered ? <ol key={i} className="list-decimal space-y-1 pl-6">{items}</ol> : <ul key={i} className="list-disc space-y-1 pl-6">{items}</ul>;
        }
        return (
          <div key={i} className="overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <tbody>
                {b.rows.map((row, r) => (
                  <tr key={r} className={r === 0 ? "bg-slate-100 font-semibold" : ""}>
                    {row.map((c, k) => (
                      <td key={k} className="border border-slate-300 px-3 py-1.5">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export default function PdfToMarkdownTool() {
  const [file, setFile] = useState<File | null>(null);
  const [raw, setRaw] = useState<RawPage[] | null>(null);
  const [ocrBlocks, setOcrBlocks] = useState<MdBlock[] | null>(null);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [removeHeaders, setRemoveHeaders] = useState(true);
  const [pageBreaks, setPageBreaks] = useState(false);
  const [view, setView] = useState<View>("preview");
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [copied, setCopied] = useState(false);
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
  const markdown = useMemo(() => (blocks ? blocksToMarkdown(blocks) : ""), [blocks]);
  const chars = raw ? raw.reduce((n, p) => n + p.items.reduce((m, i) => m + i.str.trim().length, 0), 0) : 0;
  const scanned = !!raw && !ocrBlocks && chars / Math.max(1, raw.length) < 20;
  const stats = blocks
    ? {
        headings: blocks.filter((b) => b.type === "heading").length,
        lists: blocks.filter((b) => b.type === "list").length,
        tables: blocks.filter((b) => b.type === "table").length,
        words: markdown.split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w)).length,
      }
    : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy automatically. Switch to the Markdown view, select the text and copy it.");
    }
  }

  function download() {
    if (!file) return;
    downloadBlob(new Blob([markdown], { type: "text/markdown;charset=utf-8" }), safeDownloadName(baseName(file.name), "md"));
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
            Its pages are pictures, so there is no text to convert. OCR can read the words first; the result will be plain paragraphs, without
            headings or bold text.
          </p>
          <OcrLanguagePicker value={langs} onChange={setLangs} disabled={!!ocrProgress} />
          {ocrProgress ? (
            <OcrProgressBar progress={ocrProgress} onCancel={() => run.current++} />
          ) : (
            <button type="button" onClick={() => void runOcr()} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">
              Read with OCR
            </button>
          )}
        </section>
      )}

      {file && blocks && !scanned && (
        <section aria-labelledby="md-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="md-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5" aria-hidden="true" /> {displayName(file.name, 40)}
              </h2>
              {stats && (
                <p className="mt-1 text-sm text-slate-500">
                  {stats.words.toLocaleString("en-IN")} words · {stats.headings} heading{stats.headings === 1 ? "" : "s"} · {stats.lists} list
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
                Mark page breaks (---)
              </label>
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-3">
            <Segmented legend="Show" name="md-view" options={VIEWS} value={view} onChange={setView} />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copy()} className={btn} disabled={!markdown.trim()}>
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy Markdown"}
              </button>
              <button
                type="button"
                onClick={download}
                disabled={!markdown.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" /> Download .md
              </button>
            </div>
          </div>

          {!markdown.trim() ? (
            <p className="text-sm text-slate-600">No text was found in this PDF.</p>
          ) : view === "preview" ? (
            <div className="max-h-[36rem] overflow-y-auto rounded-lg border border-slate-200 p-4 sm:p-6">
              <Preview blocks={blocks} />
            </div>
          ) : (
            <textarea
              readOnly
              value={markdown}
              aria-label="Markdown"
              className="h-[36rem] w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-sm text-slate-800"
            />
          )}
          <p className="text-xs text-slate-500">
            Works best with PDFs made on a computer. Complex layouts, tables and formulas may need a little tidying.
          </p>
        </section>
      )}
    </div>
  );
}
