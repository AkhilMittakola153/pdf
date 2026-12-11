"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import Segmented, { type Option } from "@/components/Segmented";
import { usePdfPages } from "@/hooks/usePdfPages";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import {
  addPageNumbers,
  formatPageNumber,
  MARGIN_FRACTION,
  pageLabels,
  SIZE_PT,
  type PnFormat,
  type PnHorizontal,
  type PnSize,
  type PnVertical,
} from "@/lib/pageNumbers";
import { parsePageRange } from "@/lib/pdfRender";
import { STICKY_ACTIONS } from "@/lib/ui";

const POSITIONS: { v: PnVertical; h: PnHorizontal; label: string }[] = [
  { v: "top", h: "left", label: "Top left" },
  { v: "top", h: "center", label: "Top centre" },
  { v: "top", h: "right", label: "Top right" },
  { v: "bottom", h: "left", label: "Bottom left" },
  { v: "bottom", h: "center", label: "Bottom centre" },
  { v: "bottom", h: "right", label: "Bottom right" },
];
const FORMATS: Option<PnFormat>[] = [
  { value: "n", label: "1" },
  { value: "page-n", label: "Page 1" },
  { value: "n-of-total", label: "1 / 10" },
  { value: "page-n-of-total", label: "Page 1 of 10" },
];
const SIZES: Option<PnSize>[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];
type PageMode = "all" | "skip-first" | "custom";
const PAGE_MODES: Option<PageMode>[] = [
  { value: "all", label: "All pages" },
  { value: "skip-first", label: "Skip first page" },
  { value: "custom", label: "Choose pages" },
];

type Result = { blob: Blob; url: string; name: string };

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

/** Page image with the number drawn where it will go (approximate, for an A4-like page). */
function Preview(p: { thumb?: string; text: string; v: PnVertical; h: PnHorizontal; size: PnSize }) {
  const [aspect, setAspect] = useState(1 / 1.414);
  const W = 1000;
  const H = W / aspect;
  const short = Math.min(W, H);
  const fs = (SIZE_PT[p.size] / 595) * short;
  const m = short * MARGIN_FRACTION;
  const x = p.h === "left" ? m : p.h === "right" ? W - m : W / 2;
  const y = p.v === "bottom" ? H - m : m + fs * 0.72;
  return (
    <div className="relative mx-auto w-full max-w-[16rem] overflow-hidden rounded border border-slate-300 bg-white shadow-sm" style={{ aspectRatio: `${aspect}` }}>
      {p.thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={p.thumb}
          alt=""
          className="absolute inset-0 h-full w-full"
          onLoad={(e) => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        />
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        {p.text && (
          <text
            x={x}
            y={y}
            textAnchor={p.h === "left" ? "start" : p.h === "right" ? "end" : "middle"}
            fontFamily="Helvetica, Arial, sans-serif"
            fontSize={fs}
            fill="#1a1a1a"
          >
            {p.text}
          </text>
        )}
      </svg>
    </div>
  );
}

export default function PageNumbersTool() {
  const pdf = usePdfPages(2); // pages 1 and 2 for the preview (page 2 when the first is skipped)
  const [position, setPosition] = useState(4); // bottom centre
  const [format, setFormat] = useState<PnFormat>("n");
  const [size, setSize] = useState<PnSize>("medium");
  const [startText, setStartText] = useState("1");
  const [pageMode, setPageMode] = useState<PageMode>("all");
  const [rangeText, setRangeText] = useState("");

  const [result, setResult] = useState<Result | null>(null);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const cancelRef = useRef(false);
  const resultUrl = useRef<string | null>(null);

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
    setStatus("");
    setError("");
  }

  function handleFiles(files: File[]) {
    if (!files[0]) return;
    clearResult();
    void pdf.open(files[0]);
  }

  function reset() {
    clearResult();
    pdf.reset();
  }

  const change = <T,>(setter: (v: T) => void) => (v: T) => {
    clearResult();
    setter(v);
  };

  const all = Array.from({ length: pdf.pageCount }, (_, i) => i + 1);
  const pages = pageMode === "all" ? all : pageMode === "skip-first" ? all.slice(1) : parsePageRange(rangeText, pdf.pageCount);
  const rangeInvalid = pageMode === "custom" && !pages;
  const startAt = /^\d{1,5}$/.test(startText.trim()) ? Number(startText.trim()) : NaN;
  const startInvalid = !Number.isInteger(startAt);
  const noPages = !!pages && pages.length === 0 && pdf.pageCount > 0;
  const canRun = !rangeInvalid && !startInvalid && !noPages && !processing;

  const pos = POSITIONS[position];
  const labels = pages && !startInvalid ? pageLabels(pages, startAt) : [];
  const total = labels.length ? labels[labels.length - 1].n : 0;
  // Preview the first numbered page if it's page 1 or 2, otherwise page 1 without a number
  const shown = labels.find((l) => l.page <= 2);
  const previewPage = shown?.page ?? 1;
  const previewText = shown ? formatPageNumber(format, shown.n, total) : "";

  async function run() {
    if (!pdf.file || !pages || startInvalid) return;
    clearResult();
    cancelRef.current = false;
    setProcessing(true);
    try {
      const blob = await addPageNumbers(
        pdf.file,
        { vertical: pos.v, horizontal: pos.h, format, size, startAt, pages },
        (done, n) => setStatus(done < n ? `Numbering page ${done + 1} of ${n}…` : "Saving PDF…"),
        () => cancelRef.current,
      );
      if (!blob) {
        setStatus("Cancelled.");
        return;
      }
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      setResult({ blob, url, name: safeDownloadName(`${baseName(pdf.file.name)}-numbered`, "pdf") });
      setStatus("");
    } catch (e) {
      setStatus("");
      setError(e instanceof Error ? e.message : "Something went wrong while adding page numbers.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      {!pdf.file && !pdf.opening && (
        <Dropzone pickUpHandoff accept={["pdf"]} multiple={false} maxSizeMB={100} onFiles={handleFiles} title="Drop a PDF here" />
      )}

      {pdf.opening && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening PDF…
        </p>
      )}

      {pdf.file && (
        <>
          <PdfFileCard file={pdf.file} pageCount={pdf.pageCount} onReset={reset} disabled={processing} />

          <section aria-labelledby="pn-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 id="pn-heading" className="text-lg font-semibold text-slate-900">
              Page numbers
            </h2>

            <div className="grid gap-6 md:grid-cols-[1fr_auto]">
              <div className="space-y-5">
                <fieldset>
                  <legend className="text-sm font-medium text-slate-700">Position</legend>
                  <div className="mt-2 grid w-full max-w-xs grid-cols-3 gap-2">
                    {POSITIONS.map((p, i) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => change(setPosition)(i)}
                        aria-pressed={position === i}
                        className={`rounded-lg border px-2 py-2 text-xs font-medium ${
                          position === i ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="flex flex-wrap gap-5">
                  <Segmented legend="Format" name="pn-format" options={FORMATS} value={format} onChange={(v) => change(setFormat)(v)} />
                  <Segmented legend="Size" name="pn-size" options={SIZES} value={size} onChange={(v) => change(setSize)(v)} />
                </div>

                <div className="space-y-2">
                  <Segmented legend="Pages to number" name="pn-pages" options={PAGE_MODES} value={pageMode} onChange={(v) => change(setPageMode)(v)} />
                  {pageMode === "custom" && (
                    <div className="max-w-xs">
                      <input
                        type="text"
                        value={rangeText}
                        onChange={(e) => change(setRangeText)(e.target.value)}
                        placeholder="e.g. 3-12"
                        aria-label="Pages to number"
                        className={inputClass}
                      />
                      {rangeInvalid && rangeText.trim() && (
                        <p className="mt-1 text-sm text-amber-700">Enter pages between 1 and {pdf.pageCount}.</p>
                      )}
                    </div>
                  )}
                  {noPages && <p className="text-sm text-amber-700">This PDF has only one page, so there is nothing to number after skipping it.</p>}
                </div>

                <div className="max-w-[10rem]">
                  <label htmlFor="pn-start" className="block text-sm font-medium text-slate-700">
                    First number
                  </label>
                  <input
                    id="pn-start"
                    type="text"
                    inputMode="numeric"
                    value={startText}
                    onChange={(e) => change(setStartText)(e.target.value)}
                    className={inputClass}
                  />
                  {startInvalid && <p className="mt-1 text-sm text-amber-700">Enter a whole number, such as 1.</p>}
                </div>
                {labels.length > 0 && (
                  <p className="text-sm text-slate-600">
                    Page {labels[0].page} will show “{formatPageNumber(format, labels[0].n, total)}” and page {labels[labels.length - 1].page} “
                    {formatPageNumber(format, total, total)}”.
                  </p>
                )}
              </div>

              <figure className="w-full md:w-64">
                <Preview thumb={pdf.thumbs[previewPage]} text={previewText} v={pos.v} h={pos.h} size={size} />
                <figcaption className="mt-2 text-center text-xs text-slate-500">
                  Preview of page {previewPage}
                  {!shown && " (not numbered)"}
                </figcaption>
              </figure>
            </div>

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
                  onClick={run}
                  disabled={!canRun}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add page numbers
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

      {(pdf.error || error) && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {pdf.error || error}
        </p>
      )}

      {result && (
        <section aria-label="Your numbered PDF" className="flex flex-wrap items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{result.name}</p>
            <p className="text-sm text-slate-600">
              {labels.length} of {pdf.pageCount} pages numbered · {formatBytes(result.blob.size)}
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
          <div className="w-full">
            <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/add-page-numbers" />
          </div>
        </section>
      )}
    </div>
  );
}
