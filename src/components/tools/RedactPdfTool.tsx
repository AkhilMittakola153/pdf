"use client";

// Redact PDF: drag black boxes over private details, then save. Pages with
// boxes are redrawn as images so the hidden content is really removed.
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Eraser, Loader2, ShieldCheck, Undo2, X } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import { MAX_EDIT_PAGES, usePdfEditorPages } from "@/hooks/usePdfEditorPages";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { redactPdf, type RedactBox } from "@/lib/redactPdf";
import { STICKY_ACTIONS } from "@/lib/ui";

type Result = { blob: Blob; url: string; name: string; redacted: number };

const MIN_BOX = 0.005; // ignore accidental taps (0.5% of the page)
const toolbarBtn =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50";
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export default function RedactPdfTool() {
  const pdf = usePdfEditorPages();
  const [page, setPage] = useState(1);
  const [boxes, setBoxes] = useState<Record<number, RedactBox[]>>({});
  const [draft, setDraft] = useState<RedactBox | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const start = useRef<{ x: number; y: number } | null>(null);
  const cancelRef = useRef(false);
  const resultUrl = useRef<string | null>(null);

  const pageCount = pdf.infos.length;
  const pageBoxes = boxes[page] ?? [];
  const redactPages = Object.keys(boxes)
    .map(Number)
    .filter((p) => (boxes[p]?.length ?? 0) > 0)
    .sort((a, b) => a - b);
  const totalBoxes = redactPages.reduce((n, p) => n + boxes[p].length, 0);

  useEffect(() => {
    const ref = resultUrl;
    return () => {
      if (ref.current) URL.revokeObjectURL(ref.current);
    };
  }, []);

  function clearResult() {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setError("");
    setStatus("");
  }

  function handleFiles(files: File[]) {
    if (!files[0]) return;
    clearResult();
    setPage(1);
    setBoxes({});
    void pdf.open(files[0]);
  }

  function reset() {
    clearResult();
    setPage(1);
    setBoxes({});
    pdf.reset();
  }

  function setPageBoxes(p: number, next: RedactBox[]) {
    clearResult();
    setBoxes((b) => ({ ...b, [p]: next }));
  }

  // Drawing a box: positions are fractions of the page, so they work at any screen size
  function point(e: ReactPointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp01((e.clientX - r.left) / r.width), y: clamp01((e.clientY - r.top) / r.height) };
  }
  function onDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (processing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = point(e);
    setDraft({ ...start.current, w: 0, h: 0 });
  }
  function onMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = start.current;
    if (!s) return;
    const p = point(e);
    setDraft({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) });
  }
  function onUp() {
    const d = draft;
    start.current = null;
    setDraft(null);
    if (d && d.w > MIN_BOX && d.h > MIN_BOX) setPageBoxes(page, [...pageBoxes, d]);
  }

  async function save() {
    if (!pdf.file || totalBoxes === 0) return;
    clearResult();
    cancelRef.current = false;
    setProcessing(true);
    try {
      const out = await redactPdf(
        pdf.file,
        boxes,
        (done, total) => setStatus(done < total ? `Working on page ${done + 1} of ${total}…` : "Saving PDF…"),
        () => cancelRef.current,
      );
      if (!out) {
        setStatus("Cancelled. No PDF was created.");
        return;
      }
      const url = URL.createObjectURL(out.blob);
      resultUrl.current = url;
      setResult({ blob: out.blob, url, redacted: out.redacted, name: safeDownloadName(`${baseName(pdf.file.name)}-redacted`, "pdf") });
      setStatus("");
    } catch (e) {
      setStatus("");
      setError(e instanceof Error ? e.message : "Something went wrong while redacting.");
    } finally {
      setProcessing(false);
    }
  }

  const pct = (v: number) => `${v * 100}%`;
  const boxStyle = (b: RedactBox) => ({ left: pct(b.x), top: pct(b.y), width: pct(b.w), height: pct(b.h) });

  return (
    <div className="space-y-6">
      {!pdf.file && !pdf.opening && (
        <Dropzone
          pickUpHandoff
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={100}
          onFiles={handleFiles}
          title="Drop a PDF here"
          hint={`PDF · up to 100 MB and ${MAX_EDIT_PAGES} pages`}
        />
      )}

      {pdf.opening && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening PDF…
        </p>
      )}

      {(pdf.error || error) && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {pdf.error || error}
        </p>
      )}

      {pdf.file && (
        <>
          <PdfFileCard file={pdf.file} pageCount={pageCount} onReset={reset} disabled={processing} />

          <section aria-labelledby="redact-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="redact-heading" className="text-lg font-semibold text-slate-900">
                Black out private details
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={toolbarBtn} onClick={() => setPageBoxes(page, pageBoxes.slice(0, -1))} disabled={pageBoxes.length === 0 || processing}>
                  <Undo2 className="h-4 w-4" aria-hidden="true" /> Undo
                </button>
                <button type="button" className={toolbarBtn} onClick={() => setPageBoxes(page, [])} disabled={pageBoxes.length === 0 || processing}>
                  <Eraser className="h-4 w-4" aria-hidden="true" /> Clear page
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-500">
              Drag over anything you want to hide, such as an Aadhaar or account number, an address or a signature. Tap × on a box to remove it.
            </p>

            <div className="mx-auto max-w-2xl">
              {pdf.images[page] ? (
                <div className="relative select-none overflow-hidden rounded-lg border border-slate-200 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pdf.images[page]} alt={`Page ${page}`} className="block h-auto w-full" draggable={false} />
                  <div
                    className="absolute inset-0 cursor-crosshair touch-none"
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                    aria-label={`Page ${page}. Drag to draw a black box.`}
                    role="application"
                  >
                    {pageBoxes.map((b, i) => (
                      <div key={i} className="absolute bg-black" style={boxStyle(b)}>
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => setPageBoxes(page, pageBoxes.filter((_, j) => j !== i))}
                          aria-label={`Remove box ${i + 1} on page ${page}`}
                          className="absolute -right-2.5 -top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                    {draft && <div className="absolute bg-black/70 ring-2 ring-red-500" style={boxStyle(draft)} />}
                  </div>
                </div>
              ) : (
                <p className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 py-24 text-sm text-slate-600" role="status">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Drawing page {page}…
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button type="button" className={toolbarBtn} onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Previous page">
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="text-sm text-slate-700 tabular-nums">
                  Page {page} of {pageCount}
                  {pageBoxes.length > 0 && ` · ${pageBoxes.length} box${pageBoxes.length === 1 ? "" : "es"}`}
                </span>
                <button
                  type="button"
                  className={toolbarBtn}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  disabled={page >= pageCount}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {redactPages.length > 0 && (
                <p className="text-sm text-slate-600">
                  {totalBoxes} box{totalBoxes === 1 ? "" : "es"} on page{redactPages.length === 1 ? "" : "s"} {redactPages.join(", ")}
                </p>
              )}
            </div>

            <p className="text-xs text-slate-500">
              Pages with boxes become images, so their text can no longer be selected. Other pages are kept exactly as they are.
            </p>

            <div className={STICKY_ACTIONS}>
              {processing ? (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              ) : (
                <button
                  type="button"
                  onClick={save}
                  disabled={totalBoxes === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {totalBoxes === 0
                    ? "Draw a box first"
                    : `Redact ${redactPages.length} page${redactPages.length === 1 ? "" : "s"}`}
                </button>
              )}
            </div>
          </section>
        </>
      )}

      <div role="status" aria-live="polite" className="text-sm text-slate-700">
        {status && (
          <p className="flex items-center gap-2">
            {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {status}
          </p>
        )}
      </div>

      {result && (
        <section aria-label="Your redacted PDF" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{result.name}</p>
              <p className="flex items-center gap-1.5 text-sm text-slate-700">
                <ShieldCheck className="h-4 w-4 text-green-700" aria-hidden="true" />
                {result.redacted} page{result.redacted === 1 ? "" : "s"} redacted, hidden content removed · {formatBytes(result.blob.size)}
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
          <p className="text-sm text-slate-700">Open the file and check every page before you share it.</p>
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/redact-pdf" />
        </section>
      )}
    </div>
  );
}
