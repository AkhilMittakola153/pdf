"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import Segmented, { type Option } from "@/components/Segmented";
import { useHandoff } from "@/hooks/useHandoff";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { grayscalePdf, type GrayQuality, type GrayStyle } from "@/lib/grayscalePdf";
import { blobToFile } from "@/lib/handoff";
import { describePdfError, readPdfPageCount } from "@/lib/mergePdf";
import { STICKY_ACTIONS } from "@/lib/ui";

type Result = { blob: Blob; url: string; name: string };

const STYLES: Option<GrayStyle>[] = [
  { value: "gray", label: "Grayscale" },
  { value: "contrast", label: "High contrast" },
];
const QUALITIES: Option<GrayQuality>[] = [
  { value: "standard", label: "Standard (150 DPI)" },
  { value: "high", label: "High (200 DPI)" },
];

export default function GrayscalePdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [style, setStyle] = useState<GrayStyle>("gray");
  const [quality, setQuality] = useState<GrayQuality>("standard");
  const [result, setResult] = useState<Result | null>(null);
  const [opening, setOpening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const cancelRef = useRef(false);
  const resultUrl = useRef<string | null>(null);

  useEffect(() => {
    const ref = resultUrl;
    return () => {
      cancelRef.current = true;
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

  async function handleFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    clearResult();
    setFile(null);
    setOpening(true);
    try {
      setPageCount(await readPdfPageCount(f));
      setFile(f);
    } catch (e) {
      setError(`This PDF ${describePdfError(e)}`);
    } finally {
      setOpening(false);
    }
  }

  useHandoff((files) => void handleFiles(files));

  function reset() {
    cancelRef.current = true;
    clearResult();
    setFile(null);
    setPageCount(0);
  }

  async function run() {
    if (!file) return;
    clearResult();
    cancelRef.current = false;
    setProcessing(true);
    try {
      const blob = await grayscalePdf(
        file,
        style,
        quality,
        (done, total) => setStatus(done < total ? `Converting page ${done + 1} of ${total}…` : "Saving PDF…"),
        () => cancelRef.current,
      );
      if (!blob) {
        setStatus("Cancelled.");
        return;
      }
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      setResult({ blob, url, name: safeDownloadName(`${baseName(file.name)}-grayscale`, "pdf") });
      setStatus("");
    } catch (e) {
      setStatus("");
      setError(e instanceof Error ? e.message : "Something went wrong while converting.");
    } finally {
      setProcessing(false);
    }
  }

  const change = result && file ? result.blob.size / file.size - 1 : 0;

  return (
    <div className="space-y-6">
      {!file && !opening && <Dropzone accept={["pdf"]} multiple={false} maxSizeMB={100} onFiles={handleFiles} title="Drop a PDF here" />}

      {opening && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening PDF…
        </p>
      )}

      {file && (
        <>
          <PdfFileCard file={file} pageCount={pageCount} onReset={reset} disabled={processing} />

          <section aria-labelledby="gray-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 id="gray-heading" className="text-lg font-semibold text-slate-900">
              Options
            </h2>
            <div className="flex flex-wrap gap-5">
              <Segmented
                legend="Style"
                name="gray-style"
                options={STYLES}
                value={style}
                onChange={(v) => {
                  clearResult();
                  setStyle(v);
                }}
              />
              <Segmented
                legend="Quality"
                name="gray-quality"
                options={QUALITIES}
                value={quality}
                onChange={(v) => {
                  clearResult();
                  setQuality(v);
                }}
              />
            </div>
            <p className="text-sm text-slate-600">
              {style === "gray"
                ? "Keeps all shades of grey. Best for documents with photos or charts."
                : "Makes the paper white and the text dark. Best for faded or yellowed scans; photos lose detail."}
            </p>
            <p className="flex items-start gap-1.5 text-xs text-amber-700">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Pages are redrawn as images, so text can no longer be selected or searched.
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
                  onClick={run}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Convert to grayscale
                </button>
              )}
            </div>

            <div role="status" aria-live="polite" className="text-sm text-slate-700">
              {status && (
                <p className="flex items-center gap-2">
                  {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {status}
                </p>
              )}
            </div>

            {result && (
              <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm text-emerald-900">
                  Done: {formatBytes(file.size)} → <strong>{formatBytes(result.blob.size)}</strong>
                  {Math.abs(change) >= 0.03 && ` (${change < 0 ? `${Math.round(-change * 100)}% smaller` : `${Math.round(change * 100)}% larger`})`}.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => downloadBlob(result.blob, result.name)}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" /> Download
                  </button>
                  <a
                    href={result.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open
                  </a>
                </div>
                <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/grayscale-pdf" />
              </div>
            )}
          </section>
        </>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}
    </div>
  );
}
