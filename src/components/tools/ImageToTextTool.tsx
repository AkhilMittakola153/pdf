"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ScanText } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { OcrLanguagePicker, OcrProgressBar } from "@/components/OcrControls";
import { useHandoff } from "@/hooks/useHandoff";
import { downloadBlob } from "@/lib/download";
import { displayName } from "@/lib/files";
import { ocrImages, type OcrProgress } from "@/lib/ocr";
import { countWords, type PageText } from "@/lib/pdfText";
import { STICKY_ACTIONS } from "@/lib/ui";

const MAX_IMAGES = 10;

export default function ImageToTextTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [langs, setLangs] = useState<string[]>(["eng"]);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [results, setResults] = useState<PageText[] | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const run = useRef(0);

  useEffect(() => () => void run.current++, []);

  const text = results
    ? results
        .map((r) => (files.length > 1 ? `--- ${displayName(files[r.page - 1]?.name ?? `Image ${r.page}`, 50)} ---\n${r.text}` : r.text))
        .join("\n\n")
    : "";

  function choose(f: File[]) {
    run.current++;
    setFiles(f.slice(0, MAX_IMAGES));
    setResults(null);
    setError("");
    setProgress(null);
  }

  useHandoff((f) => choose(f));

  async function start() {
    const id = ++run.current;
    setError("");
    setResults(null);
    setProgress({ message: "Loading the OCR engine", progress: 0 });
    try {
      const out = await ocrImages(files, langs, (p) => id === run.current && setProgress(p), () => id !== run.current);
      if (out.length) setResults(out);
    } catch (e) {
      if (id === run.current) {
        setError(
          e instanceof Error && /fetch|network|load/i.test(e.message)
            ? "Couldn't download the OCR language data. Check your internet connection and try again."
            : "OCR failed on this image. Try a clearer, well-lit photo.",
        );
      }
    } finally {
      setProgress(null);
    }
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

  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
  const words = countWords(text);

  return (
    <div className="space-y-6">
      {files.length === 0 ? (
        <Dropzone
          accept={["jpeg", "png", "webp"]}
          multiple
          maxFiles={MAX_IMAGES}
          maxSizeMB={50}
          onFiles={choose}
          title="Add photos or screenshots with text"
          hint={`JPG, PNG or WebP · up to ${MAX_IMAGES} images · read on your device, nothing is uploaded`}
        />
      ) : (
        <section aria-labelledby="ocr-h" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="ocr-h" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <ScanText className="h-5 w-5" aria-hidden="true" /> {files.length === 1 ? displayName(files[0].name, 40) : `${files.length} images`}
              </h2>
              {files.length > 1 && <p className="mt-1 text-sm text-slate-500">Images are read in the order shown in your file picker.</p>}
            </div>
            <button type="button" className={btn} onClick={() => choose([])} disabled={!!progress}>
              Use other images
            </button>
          </div>

          <OcrLanguagePicker value={langs} onChange={setLangs} disabled={!!progress} />

          {progress ? (
            <OcrProgressBar progress={progress} onCancel={() => run.current++} />
          ) : (
            !results && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => void start()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                >
                  <ScanText className="h-4 w-4" aria-hidden="true" /> Get text
                </button>
                <p className="text-xs text-slate-500">The first time, each language&apos;s data (a few MB) is downloaded once and then kept by your browser.</p>
              </div>
            )
          )}

          {results && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                {words.toLocaleString("en-IN")} words found. Check names, numbers and dates, as OCR can make mistakes.
              </p>
              <textarea
                value={text}
                readOnly
                aria-label="Text found in the images"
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
                <button
                  type="button"
                  onClick={() => downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), "image-text.txt")}
                  disabled={!text}
                  className={btn}
                >
                  <Download className="h-4 w-4" aria-hidden="true" /> Download .txt
                </button>
                <button type="button" onClick={() => void start()} className={btn}>
                  Read again
                </button>
              </div>
            </div>
          )}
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
