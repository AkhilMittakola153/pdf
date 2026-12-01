"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import Segmented, { type Option } from "@/components/Segmented";
import { useDeviceLimitMB } from "@/hooks/useDeviceLimit";
import { compressPdf, compressToTarget, LEVELS, type Level } from "@/lib/compressPdf";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { describePdfError, readPdfPageCount } from "@/lib/mergePdf";
import { STICKY_ACTIONS } from "@/lib/ui";

// Larger files on computers; phones have less memory and the tab could crash.
const MAX_MB_COMPUTER = 300;
const MAX_MB_PHONE = 100;

/** Did the browser run out of memory? */
function isOutOfMemory(e: unknown): boolean {
  if (e instanceof RangeError) return true; // e.g. "Array buffer allocation failed"
  const msg = e instanceof Error ? e.message.toLowerCase() : "";
  return msg.includes("out of memory") || msg.includes("allocation failed");
}

type Target = { bytes: number; reached: boolean; keepsText: boolean; alreadySmall: boolean };
type Result = { blob: Blob; url: string; name: string; imagesFound: number; imagesShrunk: number; level: Level; target?: Target };
type Mode = "level" | "target";
type Unit = "KB" | "MB";

const MODES: Option<Mode>[] = [
  { value: "level", label: "Level" },
  { value: "target", label: "Target size" },
];
const PRESETS: { label: string; value: string; unit: Unit }[] = [
  { label: "100 KB", value: "100", unit: "KB" },
  { label: "200 KB", value: "200", unit: "KB" },
  { label: "500 KB", value: "500", unit: "KB" },
  { label: "1 MB", value: "1", unit: "MB" },
];
const MIN_TARGET = 20 * 1024; // below this a readable PDF page rarely fits
const toBytes = (text: string, unit: Unit) => {
  const n = Number(text);
  return Number.isFinite(n) && n > 0 ? Math.round(n * (unit === "MB" ? 1024 * 1024 : 1024)) : 0; // 1 KB = 1024 bytes, like most upload forms
};

export default function CompressPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [level, setLevel] = useState<Level>("balanced");
  const [mode, setMode] = useState<Mode>("level");
  const [targetText, setTargetText] = useState("200");
  const [unit, setUnit] = useState<Unit>("KB");
  const [allowRaster, setAllowRaster] = useState(true);
  const [result, setResult] = useState<Result | null>(null);
  const [opening, setOpening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const cancelRef = useRef(false);
  const resultUrl = useRef<string | null>(null);
  const maxMB = useDeviceLimitMB(MAX_MB_COMPUTER, MAX_MB_PHONE);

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
      setError(
        isOutOfMemory(e)
          ? "Your browser ran out of memory opening this file. Try it on a computer, or split the PDF into smaller parts first."
          : `This PDF ${describePdfError(e)}`,
      );
    } finally {
      setOpening(false);
    }
  }

  function reset() {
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
      const out = await compressPdf(
        file,
        level,
        (done, total) =>
          setStatus(
            done < total
              ? level === "maximum"
                ? `Redrawing page ${done + 1} of ${total}…`
                : `Shrinking image ${done + 1} of ${total}…`
              : "Saving PDF…",
          ),
        () => cancelRef.current,
      );
      if (!out) {
        setStatus("Cancelled.");
        return;
      }
      const url = URL.createObjectURL(out.blob);
      resultUrl.current = url;
      setResult({
        ...out,
        url,
        level,
        name: safeDownloadName(`${baseName(file.name)}-compressed`, "pdf"),
      });
      setStatus("");
    } catch (e) {
      setStatus("");
      setError(
        isOutOfMemory(e)
          ? "Your browser ran out of memory with this file. Try it on a computer, choose Maximum, or split the PDF into smaller parts first."
          : e instanceof Error
            ? e.message
            : "Something went wrong while compressing.",
      );
    } finally {
      setProcessing(false);
    }
  }

  const targetBytes = toBytes(targetText, unit);
  const targetInvalid = mode === "target" && targetBytes < MIN_TARGET;
  const targetLabel = formatBytes(targetBytes).replace(".0 ", " "); // "1 MB", not "1.0 MB"

  async function runTarget() {
    if (!file || targetInvalid) return;
    clearResult();
    cancelRef.current = false;
    setProcessing(true);
    try {
      const out = await compressToTarget(file, targetBytes, allowRaster, setStatus, () => cancelRef.current);
      if (!out) {
        setStatus("Cancelled.");
        return;
      }
      const url = URL.createObjectURL(out.blob);
      resultUrl.current = url;
      setResult({
        blob: out.blob,
        url,
        level,
        imagesFound: 0,
        imagesShrunk: 0,
        // Only promise "under 200KB" in the name when it really is
        name: safeDownloadName(`${baseName(file.name)}-${out.reached ? `under-${targetLabel.replace(/\s+/g, "")}` : "compressed"}`, "pdf"),
        target: { bytes: targetBytes, reached: out.reached, keepsText: out.keepsText, alreadySmall: out.alreadySmall },
      });
      setStatus("");
    } catch (e) {
      setStatus("");
      setError(
        isOutOfMemory(e)
          ? "Your browser ran out of memory with this file. Try it on a computer, or split the PDF into smaller parts first."
          : e instanceof Error
            ? e.message
            : "Something went wrong while compressing.",
      );
    } finally {
      setProcessing(false);
    }
  }

  const saved = result && file ? 1 - result.blob.size / file.size : 0;
  const worthIt = saved >= 0.03; // at least 3 % smaller

  return (
    <div className="space-y-6">
      {!file && !opening && (
        <Dropzone
          pickUpHandoff
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={maxMB}
          onFiles={handleFiles}
          title="Drop a PDF here"
          hint={`PDF · up to ${maxMB} MB · large files can take a few minutes`}
        />
      )}

      {opening && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Opening PDF…
        </p>
      )}

      {file && (
        <>
          <PdfFileCard file={file} pageCount={pageCount} onReset={reset} disabled={processing} />

          <section aria-labelledby="level-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 id="level-heading" className="text-lg font-semibold text-slate-900">
              How to compress
            </h2>

            <Segmented
              legend="Compress by"
              name="compress-mode"
              options={MODES}
              value={mode}
              onChange={(v) => {
                clearResult();
                setMode(v);
              }}
            />

            {mode === "target" && (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-700">Make the PDF smaller than</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PRESETS.map((p) => {
                      const on = targetText === p.value && unit === p.unit;
                      return (
                        <button
                          key={p.label}
                          type="button"
                          aria-pressed={on}
                          onClick={() => {
                            clearResult();
                            setTargetText(p.value);
                            setUnit(p.unit);
                          }}
                          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${
                            on ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-700 hover:border-blue-400 hover:bg-blue-50"
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <label htmlFor="target-size" className="sr-only">
                      Target size
                    </label>
                    <input
                      id="target-size"
                      type="number"
                      inputMode="decimal"
                      min={1}
                      value={targetText}
                      onChange={(e) => {
                        clearResult();
                        setTargetText(e.target.value);
                      }}
                      className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-base"
                    />
                    <label htmlFor="target-unit" className="sr-only">
                      Unit
                    </label>
                    <select
                      id="target-unit"
                      value={unit}
                      onChange={(e) => {
                        clearResult();
                        setUnit(e.target.value as Unit);
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-base"
                    >
                      <option value="KB">KB</option>
                      <option value="MB">MB</option>
                    </select>
                    <span className="text-sm text-slate-500">Your PDF is {formatBytes(file.size)}</span>
                  </div>
                  {targetInvalid && <p className="mt-2 text-sm text-amber-700">Enter a size of at least 20 KB.</p>}
                  {!targetInvalid && targetBytes >= file.size && (
                    <p className="mt-2 text-sm text-emerald-700">Your PDF is already smaller than this.</p>
                  )}
                </div>

                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={allowRaster}
                    onChange={(e) => {
                      clearResult();
                      setAllowRaster(e.target.checked);
                    }}
                    className="mt-0.5 h-4 w-4 accent-blue-600"
                  />
                  <span>
                    If needed, turn pages into images to reach the size.{" "}
                    <span className="text-slate-500">Smaller files, but the text can no longer be selected. Fine for most upload forms.</span>
                  </span>
                </label>
                <p className="text-xs text-slate-500">
                  The best quality that fits is used. Photos are shrunk first; pages are only turned into images if that isn&apos;t enough.
                </p>
              </div>
            )}

            <fieldset className={mode === "level" ? "grid gap-3 sm:grid-cols-3" : "hidden"}>
              <legend className="sr-only">Compression level</legend>
              {(Object.keys(LEVELS) as Level[]).map((key) => {
                const l = LEVELS[key];
                const on = level === key;
                return (
                  <label
                    key={key}
                    className={`cursor-pointer rounded-xl border-2 p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600 ${
                      on ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="level"
                      value={key}
                      checked={on}
                      onChange={() => {
                        clearResult();
                        setLevel(key);
                      }}
                      className="sr-only"
                    />
                    <span className="block font-semibold text-slate-900">
                      {l.label}
                      {key === "balanced" && (
                        <span className="ml-2 rounded-full bg-blue-600 px-2 py-0.5 text-xs font-medium text-white">
                          Recommended
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-sm text-slate-600">{l.description}</span>
                    <span
                      className={`mt-2 flex items-center gap-1 text-xs font-medium ${
                        l.keepsText ? "text-emerald-700" : "text-amber-700"
                      }`}
                    >
                      {l.keepsText ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {l.keepsText ? "Text stays selectable" : "Text can no longer be selected"}
                    </span>
                  </label>
                );
              })}
            </fieldset>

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
                  onClick={mode === "target" ? runTarget : run}
                  disabled={targetInvalid}
                  className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {mode === "target" && !targetInvalid ? `Compress to under ${targetLabel}` : "Compress PDF"}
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

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {result && file && !result.target && worthIt && (
        <section aria-label="Your compressed PDF" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-2xl font-bold text-green-700">{Math.round(saved * 100)}% smaller</p>
              <p className="text-sm text-slate-700">
                {formatBytes(file.size)} → <span className="font-semibold">{formatBytes(result.blob.size)}</span>
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{result.name}</p>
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
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/compress-pdf" />
        </section>
      )}

      {result && file && !result.target && !worthIt && (
        <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-semibold">This PDF is already well optimised.</p>
          <p className="mt-1">
            {result.level === "maximum"
              ? "Even as images, the file would not be meaningfully smaller. Your original is the best version."
              : result.imagesFound === 0
                ? "It has no photos that can be shrunk (it is mostly text or drawings). Try Maximum if it is a scanned document."
                : "Its images are already compressed. Try Strong, or Maximum if it is a scanned document."}
          </p>
        </div>
      )}

      {result && file && result.target?.alreadySmall && (
        <div role="status" className="space-y-3 rounded-2xl border border-green-200 bg-green-50 p-5 text-sm text-slate-800">
          <p className="flex items-center gap-2 font-semibold text-green-800">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Already under {targetLabel}
          </p>
          <p>Your PDF is {formatBytes(file.size)}, so it can be uploaded as it is. No compression needed.</p>
          <NextSteps files={[file]} kind="pdf" current="/compress-pdf" />
        </div>
      )}

      {result && file && result.target && !result.target.alreadySmall && (
        <section
          aria-label="Your compressed PDF"
          className={`space-y-4 rounded-2xl border p-5 ${result.target.reached ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              {result.target.reached ? (
                <p className="flex items-center gap-2 text-2xl font-bold text-green-700">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" /> Under {targetLabel}
                </p>
              ) : (
                <p className="flex items-center gap-2 text-lg font-bold text-amber-800">
                  <TriangleAlert className="h-5 w-5" aria-hidden="true" /> Couldn&apos;t get under {targetLabel}
                </p>
              )}
              <p className="text-sm text-slate-700">
                {formatBytes(file.size)} → <span className="font-semibold">{formatBytes(result.blob.size)}</span>
                {!result.target.reached && result.blob !== file && " (the smallest possible)"}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">{result.name}</p>
            </div>
            {result.blob !== file && (
              <>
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
              </>
            )}
          </div>

          {result.target.reached && !result.target.keepsText && (
            <p className="text-sm text-slate-700">To fit, pages were turned into images, so the text can no longer be selected. Open it to check it&apos;s easy to read.</p>
          )}

          {!result.target.reached && (
            <div className="text-sm text-amber-900">
              <p className="font-medium">Ways to get it smaller:</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {!allowRaster && <li>Tick “If needed, turn pages into images” and try again.</li>}
                <li>Remove pages you don&apos;t need with Organize PDF, then compress again.</li>
                <li>Split the PDF and upload it in parts, if the form allows several files.</li>
                <li>Choose a larger size, if the form allows it.</li>
              </ul>
            </div>
          )}

          {result.blob !== file && <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/compress-pdf" />}
        </section>
      )}
    </div>
  );
}
