"use client";

// Unlock PDF: removes the password and restrictions (printing, copying) from a
// PDF the user can open. Runs qpdf in the browser; the file is never uploaded.
import { useEffect, useRef, useState } from "react";
import { CircleCheck, Download, ExternalLink, KeyRound, Loader2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { lockState, unlockPdf } from "@/lib/unlockPdf";

type Result = { blob: Blob; url: string; name: string };
type Phase = "idle" | "checking" | "not-locked" | "need-password" | "unlocking" | "done";

const btn =
  "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const nextFrame = () => new Promise((r) => setTimeout(r, 30)); // lets the spinner show before qpdf runs

export default function UnlockPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const resultUrl = useRef<string | null>(null);
  const run = useRef(0); // ignores results from a file the user has already replaced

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
  }

  function finish(f: File, blob: Blob) {
    const url = URL.createObjectURL(blob);
    resultUrl.current = url;
    setResult({ blob, url, name: safeDownloadName(`${baseName(f.name)}-unlocked`, "pdf") });
    setPassword("");
    setWrong(false);
    setPhase("done");
  }

  async function handleFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    const id = ++run.current;
    clearResult();
    setPassword("");
    setWrong(false);
    setFile(f);
    setPhase("checking");
    try {
      if ((await lockState(f)) === "none") {
        if (id === run.current) setPhase("not-locked");
        return;
      }
      await nextFrame();
      const r = await unlockPdf(f); // works when only printing/copying is restricted
      if (id !== run.current) return;
      if (r.ok) finish(f, r.blob);
      else setPhase("need-password");
    } catch (e) {
      if (id !== run.current) return;
      setError(e instanceof Error ? e.message : "This PDF could not be read.");
      setFile(null);
      setPhase("idle");
    }
  }

  async function submitPassword() {
    if (!file || !password) return;
    const id = run.current;
    setError("");
    setWrong(false);
    setPhase("unlocking");
    try {
      await nextFrame();
      const r = await unlockPdf(file, password);
      if (id !== run.current) return;
      if (r.ok) finish(file, r.blob);
      else {
        setWrong(true);
        setPhase("need-password");
      }
    } catch (e) {
      if (id !== run.current) return;
      setError(e instanceof Error ? e.message : "Something went wrong while unlocking.");
      setPhase("need-password");
    }
  }

  function reset() {
    run.current++;
    clearResult();
    setFile(null);
    setPassword("");
    setWrong(false);
    setPhase("idle");
  }

  const busy = phase === "checking" || phase === "unlocking";

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone pickUpHandoff accept={["pdf"]} multiple={false} maxSizeMB={100} onFiles={(f) => void handleFiles(f)} title="Drop a PDF here" />
      )}

      {file && <PdfFileCard file={file} onReset={reset} disabled={busy} />}

      {busy && (
        <p className="flex items-center gap-2 text-sm text-slate-700" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {phase === "checking" ? "Checking the PDF…" : "Unlocking…"}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {phase === "not-locked" && file && (
        <section role="status" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-2 font-semibold text-slate-900">
            <CircleCheck className="h-5 w-5 text-green-600" aria-hidden="true" /> This PDF isn&apos;t locked
          </p>
          <p className="text-sm text-slate-600">It has no password and no restrictions, so there is nothing to remove.</p>
          <NextSteps files={[file]} kind="pdf" current="/unlock-pdf" />
        </section>
      )}

      {(phase === "need-password" || phase === "unlocking") && file && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPassword();
          }}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <KeyRound className="h-5 w-5" aria-hidden="true" /> This PDF needs a password
          </h2>
          <p className="text-sm text-slate-600">
            Type the password you use to open it. It&apos;s used only in this browser and is never sent anywhere.
          </p>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setWrong(false);
              }}
              autoComplete="off"
              autoFocus
              disabled={phase === "unlocking"}
              className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </label>
          {wrong && <p className="text-sm font-medium text-red-700">That password didn&apos;t work. Check capitals and try again.</p>}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={!password || phase === "unlocking"}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {phase === "unlocking" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Unlock PDF
            </button>
            <button type="button" onClick={reset} className={btn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {result && (
        <section aria-label="Your unlocked PDF" className="flex flex-wrap items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{result.name}</p>
            <p className="text-sm text-slate-600">No password or restrictions · {formatBytes(result.blob.size)}</p>
          </div>
          <a href={result.url} target="_blank" rel="noopener noreferrer" className={btn}>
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
            <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/unlock-pdf" />
          </div>
        </section>
      )}
    </div>
  );
}
