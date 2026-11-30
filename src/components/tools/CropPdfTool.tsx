"use client";

// Crop PDF: draw a box on a page preview, then apply it to all pages, this
// page, or chosen pages. Lossless: only each page's visible area (crop box)
// changes, so text stays sharp and selectable.
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Loader2, ScanSearch, Undo2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import ImageCropper, { type CropRect } from "@/components/ImageCropper";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import Segmented, { type Option } from "@/components/Segmented";
import { MAX_EDIT_PAGES, usePdfEditorPages } from "@/hooks/usePdfEditorPages";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { cropPdf, findContentBox, type CropFrac } from "@/lib/pdfPages";
import { parsePageRange } from "@/lib/pdfRender";
import { STICKY_ACTIONS } from "@/lib/ui";

type ApplyTo = "all" | "this" | "custom";
type Result = { blob: Blob; url: string; name: string; cropped: number };

const APPLY_OPTIONS: Option<ApplyTo>[] = [
  { value: "all", label: "All pages" },
  { value: "this", label: "This page" },
  { value: "custom", label: "Choose pages" },
];
const START: CropFrac = { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
const toolbarBtn =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50";
const mm = (pt: number) => Math.round((pt * 25.4) / 72);

export default function CropPdfTool() {
  const pdf = usePdfEditorPages();
  const [page, setPage] = useState(1);
  const [crop, setCrop] = useState<CropFrac>(START);
  const [applyTo, setApplyTo] = useState<ApplyTo>("all");
  const [range, setRange] = useState("");
  const [source, setSource] = useState<{ url: string; canvas: HTMLCanvasElement } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const resultUrl = useRef<string | null>(null);

  const pageCount = pdf.infos.length;
  const imageUrl = pdf.images[page];
  const view = pdf.infos[page - 1];
  const ready = source && source.url === imageUrl ? source.canvas : null;

  useEffect(() => {
    const ref = resultUrl;
    return () => {
      if (ref.current) URL.revokeObjectURL(ref.current);
    };
  }, []);

  // Turn the rendered page image into a canvas for the crop box
  useEffect(() => {
    if (!imageUrl) return;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d")?.drawImage(img, 0, 0);
      setSource({ url: imageUrl, canvas: c });
    };
    img.src = imageUrl;
    return () => {
      alive = false;
    };
  }, [imageUrl]);

  function clearResult() {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setError("");
    setNotice("");
  }

  function handleFiles(files: File[]) {
    if (!files[0]) return;
    clearResult();
    setPage(1);
    setCrop(START);
    setRange("");
    void pdf.open(files[0]);
  }

  function reset() {
    clearResult();
    setPage(1);
    setCrop(START);
    setRange("");
    pdf.reset();
  }

  function change(next: CropFrac) {
    clearResult();
    setCrop(next);
  }

  function fitToContent() {
    if (!ready) return;
    const box = findContentBox(ready);
    if (box) change(box);
    else {
      clearResult();
      setNotice("This page looks blank, so there is nothing to fit to.");
    }
  }

  // Crop box in canvas pixels for the cropper ↔ fractions of the page
  const px: CropRect | null = ready
    ? { x: crop.x * ready.width, y: crop.y * ready.height, w: crop.w * ready.width, h: crop.h * ready.height }
    : null;
  const onCropperChange = (c: CropRect) =>
    ready && change({ x: c.x / ready.width, y: c.y / ready.height, w: c.w / ready.width, h: c.h / ready.height });

  const customPages = applyTo === "custom" && range.trim() ? parsePageRange(range, pageCount) : null;
  const rangeInvalid = applyTo === "custom" && range.trim() !== "" && customPages === null;
  const targets = applyTo === "all" ? null : applyTo === "this" ? [page] : customPages;
  const targetCount = applyTo === "all" ? pageCount : (targets?.length ?? 0);
  const canSave = !!pdf.file && !processing && targetCount > 0;

  async function save() {
    if (!pdf.file || !canSave) return;
    clearResult();
    setProcessing(true);
    try {
      const blob = await cropPdf(pdf.file, crop, targets, pdf.infos);
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      setResult({ blob, url, name: safeDownloadName(`${baseName(pdf.file.name)}-cropped`, "pdf"), cropped: targetCount });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong while cropping.");
    } finally {
      setProcessing(false);
    }
  }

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

          <section aria-labelledby="crop-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="crop-heading" className="text-lg font-semibold text-slate-900">
                Crop area
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={toolbarBtn} onClick={fitToContent} disabled={!ready}>
                  <ScanSearch className="h-4 w-4" aria-hidden="true" /> Fit to content
                </button>
                <button type="button" className={toolbarBtn} onClick={() => change(START)}>
                  <Undo2 className="h-4 w-4" aria-hidden="true" /> Reset box
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-500">
              Drag the box to move it and drag a corner to resize. Fit to content trims the white margins around this page.
            </p>

            {ready && px ? (
              <ImageCropper source={ready} aspect={null} crop={px} onChange={onCropperChange} label={`Crop area on page ${page}`} />
            ) : (
              <p className="flex items-center justify-center gap-2 rounded-lg bg-slate-100 py-24 text-sm text-slate-600" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Drawing page {page}…
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={toolbarBtn}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="text-sm text-slate-700 tabular-nums">
                  Page {page} of {pageCount}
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
              {view && (
                <p className="text-sm text-slate-600 tabular-nums">
                  Cropped page: {mm(crop.w * view.width)} × {mm(crop.h * view.height)} mm
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Segmented
                legend="Apply to"
                name="crop-apply"
                options={APPLY_OPTIONS}
                value={applyTo}
                onChange={(v) => {
                  clearResult();
                  setApplyTo(v);
                }}
              />
              {applyTo === "custom" && (
                <label className="block text-sm font-medium text-slate-700">
                  Pages
                  <input
                    type="text"
                    value={range}
                    onChange={(e) => {
                      clearResult();
                      setRange(e.target.value);
                    }}
                    placeholder={`e.g. 1-3, 5 (all ${pageCount})`}
                    className="mt-1 block w-56 rounded-lg border border-slate-300 px-3 py-2 text-base"
                  />
                </label>
              )}
              {rangeInvalid && <p className="text-sm text-amber-700">Use page numbers from 1 to {pageCount}, like 1-3, 5.</p>}
              {applyTo !== "this" && pageCount > 1 && (
                <p className="text-xs text-slate-500">The box is applied in the same position on each page, scaled to that page&apos;s size.</p>
              )}
            </div>

            {notice && (
              <p role="status" className="text-sm text-amber-700">
                {notice}
              </p>
            )}

            <div className={STICKY_ACTIONS}>
              <button
                type="button"
                onClick={save}
                disabled={!canSave}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {targetCount > 0 ? `Crop ${targetCount} page${targetCount === 1 ? "" : "s"}` : "Choose pages to crop"}
              </button>
            </div>
          </section>
        </>
      )}

      {result && (
        <section aria-label="Your cropped PDF" className="flex flex-wrap items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{result.name}</p>
            <p className="text-sm text-slate-600">
              {result.cropped} of {pageCount} pages cropped · {formatBytes(result.blob.size)}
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
            <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/crop-pdf" />
          </div>
        </section>
      )}
    </div>
  );
}
