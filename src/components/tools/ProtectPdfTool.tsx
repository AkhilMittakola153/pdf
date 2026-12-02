"use client";

// Protect PDF: add a password (AES-256) and optional limits on printing,
// copying and editing. Runs in the browser; the password is never sent anywhere.
import { useEffect, useRef, useState } from "react";
import { Download, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import PdfFileCard from "@/components/PdfFileCard";
import { downloadBlob } from "@/lib/download";
import { baseName, formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { protectPdf, type Restrictions } from "@/lib/protectPdf";
import { STICKY_ACTIONS } from "@/lib/ui";

type Result = { blob: Blob; name: string; restricted: boolean };

const MIN_LENGTH = 6;
const RESTRICTIONS: { key: keyof Restrictions; label: string }[] = [
  { key: "print", label: "Block printing" },
  { key: "copy", label: "Block copying text and images" },
  { key: "edit", label: "Block editing" },
];

export default function ProtectPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [block, setBlock] = useState<Restrictions>({ print: false, copy: false, edit: false });
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const run = useRef(0);

  // Forget the password when leaving the page
  useEffect(() => {
    const r = run;
    return () => {
      r.current++;
    };
  }, []);

  function clearResult() {
    setResult(null);
    setError("");
  }

  function handleFiles(files: File[]) {
    if (!files[0]) return;
    clearResult();
    setFile(files[0]);
  }

  function reset() {
    run.current++;
    clearResult();
    setFile(null);
    setPassword("");
    setConfirm("");
    setBlock({ print: false, copy: false, edit: false });
  }

  const tooShort = password.length > 0 && password.length < MIN_LENGTH;
  const mismatch = confirm.length > 0 && confirm !== password;
  const canSave = !!file && password.length >= MIN_LENGTH && confirm === password && !processing;
  const restricted = block.print || block.copy || block.edit;

  async function save() {
    if (!file || !canSave) return;
    const id = ++run.current;
    clearResult();
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 30)); // let the spinner show
      const blob = await protectPdf(file, password, block);
      if (id !== run.current) return;
      setResult({ blob, restricted, name: safeDownloadName(`${baseName(file.name)}-protected`, "pdf") });
      setPassword("");
      setConfirm("");
    } catch (e) {
      if (id === run.current) setError(e instanceof Error ? e.message : "Something went wrong while protecting the PDF.");
    } finally {
      if (id === run.current) setProcessing(false);
    }
  }

  const input = "mt-1 block w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-base";

  return (
    <div className="space-y-6">
      {!file && <Dropzone pickUpHandoff accept={["pdf"]} multiple={false} maxSizeMB={100} onFiles={handleFiles} title="Drop a PDF here" />}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {file && !result && (
        <>
          <PdfFileCard file={file} onReset={reset} disabled={processing} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <LockKeyhole className="h-5 w-5 text-blue-600" aria-hidden="true" /> Set a password
            </h2>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-700">
                Password (at least {MIN_LENGTH} characters)
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    clearResult();
                    setPassword(e.target.value);
                  }}
                  autoComplete="new-password"
                  className={input}
                />
              </label>
              {tooShort && <p className="text-sm text-amber-700">Use at least {MIN_LENGTH} characters.</p>}
              <label className="block text-sm font-medium text-slate-700">
                Type it again
                <input
                  type={show ? "text" : "password"}
                  value={confirm}
                  onChange={(e) => {
                    clearResult();
                    setConfirm(e.target.value);
                  }}
                  autoComplete="new-password"
                  className={input}
                />
              </label>
              {mismatch && <p className="text-sm text-amber-700">The passwords don&apos;t match.</p>}
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                {show ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                {show ? "Hide password" : "Show password"}
              </button>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-slate-700">Optional: also limit what people can do after opening it</legend>
              {RESTRICTIONS.map((r) => (
                <label key={r.key} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={block[r.key]}
                    onChange={(e) => {
                      clearResult();
                      setBlock((b) => ({ ...b, [r.key]: e.target.checked }));
                    }}
                    className="h-4 w-4 accent-blue-600"
                  />
                  {r.label}
                </label>
              ))}
              {restricted && (
                <p className="text-xs text-slate-500">Most PDF readers respect these limits, but some apps ignore them. The password itself is the real protection.</p>
              )}
            </fieldset>

            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Remember this password. If you forget it, the PDF can&apos;t be opened, and we can&apos;t recover it: it never leaves your device.
            </p>

            <div className={STICKY_ACTIONS}>
              <button
                type="submit"
                disabled={!canSave}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Protect PDF
              </button>
            </div>
          </form>
        </>
      )}

      {result && file && (
        <section aria-label="Your protected PDF" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{result.name}</p>
              <p className="flex items-center gap-1.5 text-sm text-slate-700">
                <LockKeyhole className="h-4 w-4 text-green-700" aria-hidden="true" />
                Password protected (AES-256){result.restricted && ", with limits"} · {formatBytes(result.blob.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, result.name)}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF
            </button>
            <button type="button" onClick={reset} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Protect another PDF
            </button>
          </div>
          <p className="text-sm text-slate-700">Share the password separately, for example by phone or SMS, not in the same email as the file.</p>
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/protect-pdf" />
        </section>
      )}
    </div>
  );
}
