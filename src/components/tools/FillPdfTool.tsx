"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, FileText, Loader2, TriangleAlert } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import { useHandoff } from "@/hooks/useHandoff";
import { downloadBlob } from "@/lib/download";
import { baseName, displayName, safeDownloadName } from "@/lib/files";
import { MAX_FORM_PAGES, fillPdf, readForm, releaseForm, unsupportedChars, type FormPage, type FormValues, type FormWidget } from "@/lib/fillForm";
import { blobToFile } from "@/lib/handoff";
import { describePdfjsError } from "@/lib/pdfRender";
import { STICKY_ACTIONS } from "@/lib/ui";

export default function FillPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<FormPage[] | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [values, setValues] = useState<FormValues>({});
  const [flatten, setFlatten] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ blob: Blob; name: string; skipped: string[] } | null>(null);
  const run = useRef(0);
  const pagesRef = useRef<FormPage[] | null>(null);

  // Free page images when leaving
  useEffect(
    () => () => {
      run.current++;
      if (pagesRef.current) releaseForm(pagesRef.current);
    },
    [],
  );

  function setForm(next: FormPage[] | null) {
    if (pagesRef.current) releaseForm(pagesRef.current);
    pagesRef.current = next;
    setPages(next);
  }

  async function open(f: File) {
    const id = ++run.current;
    setFile(f);
    setForm(null);
    setResult(null);
    setError("");
    setProgress({ done: 0, total: 0 });
    try {
      const r = await readForm(f, (done, total) => id === run.current && setProgress({ done, total }));
      if (id !== run.current) {
        releaseForm(r.pages);
        return;
      }
      setForm(r.pages);
      setValues(r.values);
      setTotalPages(r.totalPages);
    } catch (e) {
      if (id === run.current) setError(e instanceof Error && e.message.includes("password") ? e.message : describePdfjsError(e));
    } finally {
      if (id === run.current) setProgress(null);
    }
  }

  useHandoff((files) => files[0] && void open(files[0]));

  function reset() {
    run.current++;
    setFile(null);
    setForm(null);
    setResult(null);
    setError("");
    setProgress(null);
  }

  function setValue(name: string, v: string | boolean) {
    setResult(null);
    setValues((prev) => ({ ...prev, [name]: v }));
  }

  const fieldCount = new Set(pages?.flatMap((p) => p.widgets.map((w) => w.name)) ?? []).size;
  const badFields = Object.entries(values)
    .filter(([, v]) => typeof v === "string" && unsupportedChars(v).length > 0)
    .map(([name, v]) => ({ name, chars: unsupportedChars(v as string) }));

  async function save() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { blob, skipped } = await fillPdf(file, values, flatten);
      const name = safeDownloadName(`${baseName(file.name)}-filled`, "pdf");
      setResult({ blob, name, skipped });
      downloadBlob(blob, name);
    } catch {
      setError("This form couldn't be saved. It may use a format that isn't supported (for example an XFA form).");
    } finally {
      setBusy(false);
    }
  }

  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={100}
          onFiles={(f) => f[0] && void open(f[0])}
          title="Add a fillable PDF form"
          hint="Application forms, declarations, bank and office forms · stays on your device"
        />
      )}

      {progress && (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {progress.total ? `Preparing page ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Opening the PDF…"}
        </p>
      )}

      {file && pages && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileText className="h-5 w-5" aria-hidden="true" /> {displayName(file.name, 40)}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {fieldCount > 0
                  ? `${fieldCount} fillable ${fieldCount === 1 ? "field" : "fields"}. Tap a highlighted box on the page to fill it.`
                  : "No fillable fields found."}
              </p>
            </div>
            <button type="button" onClick={reset} className={btn}>
              Use another PDF
            </button>
          </div>

          {fieldCount === 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              <p>
                This PDF has no fillable fields (or uses an older XFA format). You can still type anywhere on it with{" "}
                <Link href="/edit-pdf" className="font-semibold underline">
                  Edit PDF
                </Link>
                .
              </p>
            </div>
          ) : (
            <>
              {totalPages > MAX_FORM_PAGES && (
                <p className="text-sm text-amber-700">
                  Showing the first {MAX_FORM_PAGES} of {totalPages} pages. Fields on later pages keep their current values.
                </p>
              )}
              <div className="space-y-6">
                {pages.map((p) => (
                  <FormPageView key={p.page} page={p} values={values} onChange={setValue} />
                ))}
              </div>

              <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                {badFields.length > 0 && (
                  <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                    <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>
                      PDF forms can only show English letters, numbers and common symbols. These characters won&apos;t save:{" "}
                      <strong>{[...new Set(badFields.flatMap((b) => b.chars))].slice(0, 12).join(" ")}</strong>. Write &quot;Rs.&quot;
                      instead of ₹, and use English spelling for names.
                    </p>
                  </div>
                )}
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} className="mt-0.5 h-4 w-4 accent-blue-600" />
                  <span>
                    <strong>Lock the answers</strong>: turn the fields into normal text so they can&apos;t be changed (good for submitting).
                  </span>
                </label>
                <div className={STICKY_ACTIONS}>
                  <button
                    type="button"
                    onClick={() => void save()}
                    disabled={busy || badFields.length > 0}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
                    Download filled PDF
                  </button>
                </div>
                {result && (
                  <div className="space-y-3">
                    <p role="status" className="text-sm text-slate-700">
                      Saved {result.name}.{" "}
                      <button type="button" onClick={() => downloadBlob(result.blob, result.name)} className="font-medium text-blue-700 underline">
                        Download again
                      </button>
                    </p>
                    {result.skipped.length > 0 && (
                      <p className="text-sm text-amber-700">
                        {result.skipped.length} {result.skipped.length === 1 ? "field" : "fields"} couldn&apos;t be filled. Check the PDF before
                        sending it.
                      </p>
                    )}
                    <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/fill-pdf-form" />
                  </div>
                )}
              </section>
            </>
          )}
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

/** One page image with the form fields placed on top of it. */
function FormPageView({ page, values, onChange }: { page: FormPage; values: FormValues; onChange: (name: string, v: string | boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1); // CSS pixels per PDF point

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / page.widthPt);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [page.widthPt]);

  return (
    <figure className="space-y-1">
      <div ref={ref} className="relative mx-auto w-full max-w-3xl overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={page.image} alt={`Page ${page.page}`} className="block h-auto w-full select-none" draggable={false} />
        {page.widgets.map((w) => (
          <Field key={w.id} w={w} value={values[w.name]} scale={scale} onChange={onChange} />
        ))}
      </div>
      <figcaption className="text-center text-xs text-slate-500">Page {page.page}</figcaption>
    </figure>
  );
}

function Field({ w, value, scale, onChange }: { w: FormWidget; value: string | boolean | undefined; scale: number; onChange: (name: string, v: string | boolean) => void }) {
  const style = { left: `${w.box.left}%`, top: `${w.box.top}%`, width: `${w.box.width}%`, height: `${w.box.height}%` };
  const label = w.name.replace(/[._]+/g, " ").trim();
  const fontSize = Math.max(9, Math.min(w.multiline ? 12 : w.heightPt * 0.62, 16) * scale);
  const cls = "absolute rounded-sm border border-blue-400/70 bg-blue-50/60 text-slate-900 outline-none focus:border-blue-600 focus:bg-white/90 focus:ring-2 focus:ring-blue-600 disabled:cursor-not-allowed disabled:bg-slate-100/60";

  if (w.kind === "checkbox" || w.kind === "radio") {
    const checked = w.kind === "checkbox" ? value === true : value === w.onValue;
    return (
      <label className="absolute flex items-center justify-center" style={style} title={label}>
        <input
          type={w.kind}
          name={w.kind === "radio" ? `f-${w.name}` : undefined}
          checked={checked}
          disabled={w.readOnly}
          aria-label={w.kind === "radio" ? `${label}: ${w.onValue}` : label}
          onChange={(e) => onChange(w.name, w.kind === "checkbox" ? e.target.checked : w.onValue)}
          onClick={() => w.kind === "radio" && checked && onChange(w.name, "")} // tap again to clear
          className="h-full max-h-6 w-full max-w-6 cursor-pointer accent-blue-600"
        />
      </label>
    );
  }

  if (w.kind === "select") {
    return (
      <select
        value={typeof value === "string" ? value : ""}
        disabled={w.readOnly}
        aria-label={label}
        onChange={(e) => onChange(w.name, e.target.value)}
        className={`${cls} px-0.5`}
        style={{ ...style, fontSize }}
      >
        <option value="">—</option>
        {w.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  const common = {
    value: typeof value === "string" ? value : "",
    disabled: w.readOnly,
    "aria-label": label,
    title: label,
    maxLength: w.maxLen > 0 ? w.maxLen : undefined,
    style: { ...style, fontSize },
  };
  return w.multiline ? (
    <textarea {...common} onChange={(e) => onChange(w.name, e.target.value)} className={`${cls} resize-none px-1 leading-tight`} />
  ) : (
    <input type="text" {...common} onChange={(e) => onChange(w.name, e.target.value)} className={`${cls} px-1`} />
  );
}
