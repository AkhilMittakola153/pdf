"use client";

// Repair PDF: fixes PDFs that apps or upload forms reject as damaged.
// See lib/repairPdf.ts for how it works.
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Download, ExternalLink, Loader2, Wrench } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { repairPdf, type RepairResult } from "@/lib/repairPdf";

type Result = RepairResult & { url: string; name: string };

export default function RepairPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const run = useRef(0);
  const resultUrl = useRef<string | null>(null);

  useEffect(() => {
    const ref = resultUrl;
    const r = run;
    return () => {
      r.current++;
      if (ref.current) URL.revokeObjectURL(ref.current);
    };
  }, []);

  function clearResult() {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
    setError("");
  }

  async function handleFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    const id = ++run.current;
    clearResult();
    setFile(f);
    try {
      const out = await repairPdf(f, (m) => id === run.current && setStatus(m), () => id !== run.current);
      if (id !== run.current || !out) return;
      const url = URL.createObjectURL(out.blob);
      resultUrl.current = url;
      setResult({ ...out, url, name: safeDownloadName(`${baseName(f.name)}-repaired`, "pdf") });
    } catch (e) {
      if (id === run.current) setError(e instanceof Error ? e.message : "Something went wrong while repairing.");
    } finally {
      if (id === run.current) setStatus("");
    }
  }

  function reset() {
    run.current++;
    clearResult();
    setFile(null);
    setStatus("");
  }

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone
          pickUpHandoff
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={100}
          onFiles={(f) => void handleFiles(f)}
          title="Drop a damaged PDF here"
          hint="PDF · up to 100 MB · repairing starts right away"
        />
      )}

      {file && <PdfFileCard file={file} onReset={reset} disabled={!!status} />}

      {status && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {status}
        </p>
      )}

      {error && (
        <div role="alert" className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">{error}</p>
          {!/password/i.test(error) && <p>If you still have the original source (an email or the website you downloaded it from), download it again.</p>}
        </div>
      )}

      {result && (
        <section aria-label="Your repaired PDF" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                {result.damaged ? (
                  <Wrench className="h-5 w-5 text-green-700" aria-hidden="true" />
                ) : (
                  <CircleCheck className="h-5 w-5 text-green-700" aria-hidden="true" />
                )}
                {result.damaged ? "Repaired" : "No damage found"}
              </p>
              <p className="text-sm text-slate-700">
                {result.name} · {result.pages} page{result.pages === 1 ? "" : "s"} · {formatBytes(result.blob.size)}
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
          <p className="text-sm text-slate-700">
            {!result.damaged
              ? "The file's structure looks fine. We saved a cleanly rebuilt copy anyway, which can help if an app or upload form still rejects the original."
              : result.method === "rebuilt"
                ? "The file's internal structure was rebuilt. Pages, text and images are kept as they were."
                : result.method === "salvaged"
                  ? `The end of the file was missing, which often happens with an interrupted download. The complete pages were recovered with their text.${
                      result.lostPages > 0 ? ` ${result.lostPages} page${result.lostPages === 1 ? " was" : "s were"} lost; download the original again if you need ${result.lostPages === 1 ? "it" : "them"}.` : ""
                    }`
                  : `The file was too damaged to rebuild, so the readable pages were recovered as images (text can no longer be selected).${
                    result.lostPages > 0 ? ` ${result.lostPages} page${result.lostPages === 1 ? " couldn't" : "s couldn't"} be recovered.` : ""
                  }`}
          </p>
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/repair-pdf" />
        </section>
      )}
    </div>
  );
}
