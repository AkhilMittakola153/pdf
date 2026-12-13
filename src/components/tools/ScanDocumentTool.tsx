"use client";

// Document scanner: photos of pages → straightened, cleaned-up PDF, in the browser.
// Each photo is analysed for the page's corners (lib/scanPage.ts); the user can drag
// the corners, pick a look and rotate. The PDF is built with Image to PDF's builder.
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { ArrowLeft, ArrowRight, Camera, Download, ExternalLink, Loader2, Maximize, RotateCcw, RotateCw, ScanLine, Trash2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import NextSteps from "@/components/NextSteps";
import Segmented, { type Option } from "@/components/Segmented";
import { fullQuad, type ScanFilter } from "@/lib/docScan";
import { downloadBlob } from "@/lib/download";
import { formatBytes, isLowMemoryDevice, makeId, safeDownloadName, validateFiles } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { buildPdfFromImages } from "@/lib/imageToPdf";
import { analysePhoto, renderScan, type NormQuad } from "@/lib/scanPage";
import { STICKY_ACTIONS } from "@/lib/ui";

const MAX_PAGES = 30;
const FILTERS: Option<ScanFilter>[] = [
  { value: "auto", label: "Auto colour" },
  { value: "gray", label: "Grey" },
  { value: "bw", label: "Black & white" },
  { value: "original", label: "Original" },
];
type PageSize = "a4" | "letter";
const SIZES: Option<PageSize>[] = [
  { value: "a4", label: "A4" },
  { value: "letter", label: "Letter" },
];

type Page = {
  id: string;
  file: File;
  previewUrl?: string; // the photo, for the corner editor
  aspect: number;
  quad: NormQuad;
  detected: NormQuad | null; // what auto-detect found
  filter: ScanFilter;
  turns: number; // quarter turns clockwise
  resultUrl?: string; // small finished page
  busy: boolean;
  error?: string;
};

type Result = { blob: Blob; url: string; name: string; pages: number };

/** The photo with the page outline and four draggable corners. */
function CornerEditor({ page, onChange }: { page: Page; onChange: (q: NormQuad) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const labels = ["top-left", "top-right", "bottom-right", "bottom-left"];

  function move(e: PointerEvent, i: number) {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    onChange(page.quad.map((p, k) => (k === i ? { x, y } : p)) as NormQuad);
  }

  function key(e: KeyboardEvent, i: number) {
    const step = e.shiftKey ? 0.02 : 0.005;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    const p = page.quad[i];
    onChange(page.quad.map((q, k) => (k === i ? { x: Math.min(1, Math.max(0, p.x + d[0])), y: Math.min(1, Math.max(0, p.y + d[1])) } : q)) as NormQuad);
  }

  const H = 1000 / page.aspect;
  const pts = page.quad.map((p) => `${p.x * 1000},${p.y * H}`).join(" ");
  return (
    <div ref={box} className="relative w-full touch-none select-none overflow-hidden rounded-lg bg-slate-800" style={{ aspectRatio: `${page.aspect}` }}>
      {page.previewUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={page.previewUrl} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      )}
      <svg viewBox={`0 0 1000 ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <polygon points={pts} fill="rgba(37,99,235,0.15)" stroke="#2563eb" strokeWidth={4} />
      </svg>
      {page.quad.map((p, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Move ${labels[i]} corner (arrow keys)`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDrag(i);
          }}
          onPointerMove={(e) => drag === i && move(e, i)}
          onPointerUp={() => setDrag(null)}
          onPointerCancel={() => setDrag(null)}
          onKeyDown={(e) => key(e, i)}
          className={`absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-blue-600/80 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-400 ${drag === i ? "scale-110" : ""}`}
          style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
        />
      ))}
    </div>
  );
}

export default function ScanDocumentTool() {
  const [pages, setPages] = useState<Page[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [errors, setErrors] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const pagesRef = useRef<Page[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const resultUrl = useRef<string | null>(null);

  useEffect(() => {
    pagesRef.current = pages; // timers read the latest pages from here
  }, [pages]);

  // Free all image memory when leaving the page
  useEffect(() => {
    const p = pagesRef;
    const r = resultUrl;
    const t = timers.current;
    return () => {
      t.forEach(clearTimeout);
      p.current.forEach((x) => {
        if (x.previewUrl) URL.revokeObjectURL(x.previewUrl);
        if (x.resultUrl) URL.revokeObjectURL(x.resultUrl);
      });
      if (r.current) URL.revokeObjectURL(r.current);
    };
  }, []);

  function clearResult() {
    if (resultUrl.current) URL.revokeObjectURL(resultUrl.current);
    resultUrl.current = null;
    setResult(null);
  }

  function update(id: string, patch: Partial<Page>) {
    setPages((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  /** Redraw a page's small result shortly after its settings change. */
  function refresh(id: string, delay = 250) {
    const t = timers.current;
    clearTimeout(t.get(id));
    t.set(
      id,
      setTimeout(async () => {
        const p = pagesRef.current.find((x) => x.id === id);
        if (!p) return;
        try {
          const blob = await renderScan(p.file, { quad: p.quad, filter: p.filter, turns: p.turns }, 700, 0.8);
          const now = pagesRef.current.find((x) => x.id === id);
          if (!now) return;
          if (now.resultUrl) URL.revokeObjectURL(now.resultUrl);
          update(id, { resultUrl: URL.createObjectURL(blob), busy: false });
        } catch {
          update(id, { busy: false, error: "This photo couldn't be processed." });
        }
      }, delay),
    );
  }

  async function addFiles(files: File[]) {
    clearResult();
    const room = MAX_PAGES - pagesRef.current.length;
    const fresh: Page[] = files.slice(0, Math.max(0, room)).map((file) => ({
      id: makeId(),
      file,
      aspect: 3 / 4,
      quad: fullQuad(1, 1),
      detected: null,
      filter: "auto",
      turns: 0,
      busy: true,
    }));
    if (files.length > room) setErrors([`A PDF can have up to ${MAX_PAGES} scanned pages; ${files.length - room} photo(s) were skipped.`]);
    setPages((ps) => [...ps, ...fresh]);
    if (!current && fresh[0]) setCurrent(fresh[0].id);
    for (const p of fresh) {
      try {
        const a = await analysePhoto(p.file);
        update(p.id, { previewUrl: a.previewUrl, aspect: a.aspect, quad: a.quad, detected: a.found ? a.quad : null });
        refresh(p.id, 60);
      } catch {
        update(p.id, { busy: false, error: "This photo couldn't be opened." });
      }
    }
  }

  async function camera(list: FileList | null) {
    if (!list?.length) return;
    const res = await validateFiles(Array.from(list), { accept: ["jpeg", "png", "webp"], maxSizeMB: 40, maxFiles: MAX_PAGES - pages.length });
    setErrors(res.errors);
    if (res.valid.length) void addFiles(res.valid);
    if (cameraRef.current) cameraRef.current.value = "";
  }

  function change(id: string, patch: Partial<Page>) {
    clearResult();
    update(id, { ...patch, busy: true });
    refresh(id); // runs after a short pause, once React has stored the change
  }

  function remove(id: string) {
    clearResult();
    const p = pages.find((x) => x.id === id);
    if (p?.previewUrl) URL.revokeObjectURL(p.previewUrl);
    if (p?.resultUrl) URL.revokeObjectURL(p.resultUrl);
    const rest = pages.filter((x) => x.id !== id);
    setPages(rest);
    if (current === id) setCurrent(rest[0]?.id ?? null);
  }

  function moveBy(id: string, d: number) {
    clearResult();
    setPages((ps) => {
      const i = ps.findIndex((x) => x.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= ps.length) return ps;
      const next = [...ps];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function startOver() {
    clearResult();
    pages.forEach((p) => {
      if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      if (p.resultUrl) URL.revokeObjectURL(p.resultUrl);
    });
    setPages([]);
    setCurrent(null);
    setErrors([]);
  }

  async function createPdf() {
    clearResult();
    cancelRef.current = false;
    setProcessing(true);
    setErrors([]);
    try {
      const maxSide = isLowMemoryDevice() ? 1800 : 2400;
      const files: File[] = [];
      const usable = pages.filter((p) => !p.error);
      for (let i = 0; i < usable.length; i++) {
        if (cancelRef.current) {
          setStatus("Cancelled.");
          return;
        }
        setStatus(`Cleaning up page ${i + 1} of ${usable.length}…`);
        await new Promise((r) => setTimeout(r, 0));
        const p = usable[i];
        const blob = await renderScan(p.file, { quad: p.quad, filter: p.filter, turns: p.turns }, maxSide);
        files.push(new File([blob], `page-${i + 1}.jpg`, { type: "image/jpeg" }));
      }
      const built = await buildPdfFromImages(
        files,
        { pageSize, orientation: "auto", margin: "none" },
        "Scanned document",
        (done, total) => setStatus(done < total ? `Adding page ${done + 1} of ${total} to the PDF…` : "Saving PDF…"),
        () => cancelRef.current,
      );
      if (!built) {
        setStatus("Cancelled.");
        return;
      }
      const url = URL.createObjectURL(built.blob);
      resultUrl.current = url;
      const stamp = new Date().toISOString().slice(0, 10);
      setResult({ blob: built.blob, url, name: safeDownloadName(`scan-${stamp}`, "pdf"), pages: built.pageCount });
      setStatus("");
    } catch (e) {
      setStatus("");
      setErrors([e instanceof Error ? e.message : "Something went wrong while creating the PDF."]);
    } finally {
      setProcessing(false);
    }
  }

  const page = pages.find((p) => p.id === current) ?? null;
  const index = page ? pages.indexOf(page) : -1;
  const ready = pages.length > 0 && pages.every((p) => !p.busy) && pages.some((p) => !p.error);
  const iconBtn = "inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40";

  return (
    <div className="space-y-6">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => void camera(e.target.files)}
        aria-hidden="true"
        tabIndex={-1}
      />

      {pages.length === 0 && (
        <>
          <Dropzone
            pickUpHandoff
            accept={["jpeg", "png", "webp"]}
            maxFiles={MAX_PAGES}
            maxSizeMB={40}
            onFiles={(f) => void addFiles(f)}
            title="Drop photos of your pages"
            hint="JPG, PNG or WebP · one photo per page · processed in your browser, nothing is uploaded"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => cameraRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
              <Camera className="h-5 w-5" aria-hidden="true" /> Take a photo
            </button>
            <p className="text-sm text-slate-600">On a phone, this opens the camera. Place the page on a darker surface for the best edge detection.</p>
          </div>
        </>
      )}

      {errors.length > 0 && (
        <div role="alert" className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}

      {pages.length > 0 && (
        <section aria-labelledby="scan-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="scan-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <ScanLine className="h-5 w-5" aria-hidden="true" /> {pages.length} page{pages.length === 1 ? "" : "s"}
            </h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => cameraRef.current?.click()} disabled={processing || pages.length >= MAX_PAGES} className={iconBtn}>
                <Camera className="h-4 w-4" aria-hidden="true" /> Add a photo
              </button>
              <label className={`${iconBtn} cursor-pointer has-[:disabled]:opacity-40`}>
                Add from files
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={processing || pages.length >= MAX_PAGES}
                  className="sr-only"
                  onChange={async (e) => {
                    const list = e.target.files;
                    if (list?.length) {
                      const res = await validateFiles(Array.from(list), { accept: ["jpeg", "png", "webp"], maxSizeMB: 40, maxFiles: MAX_PAGES - pages.length });
                      setErrors(res.errors);
                      if (res.valid.length) void addFiles(res.valid);
                    }
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="button" onClick={startOver} disabled={processing} className={iconBtn}>
                Start over
              </button>
            </div>
          </div>

          {/* Page strip */}
          <ol className="flex gap-3 overflow-x-auto pb-2" aria-label="Pages">
            {pages.map((p, i) => (
              <li key={p.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setCurrent(p.id)}
                  aria-current={p.id === current}
                  aria-label={`Page ${i + 1}${p.error ? " (couldn't be processed)" : ""}`}
                  className={`relative flex h-28 w-20 items-center justify-center overflow-hidden rounded-lg border-2 bg-slate-100 ${p.id === current ? "border-blue-600" : "border-slate-200"}`}
                >
                  {p.resultUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.resultUrl} alt="" className="h-full w-full object-contain" />
                  ) : p.error ? (
                    <span className="p-1 text-center text-xs text-red-700">Error</span>
                  ) : (
                    <Loader2 className="h-5 w-5 animate-spin text-slate-500" aria-hidden="true" />
                  )}
                  <span className="absolute bottom-1 left-1 rounded bg-slate-900/70 px-1.5 text-xs text-white">{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>

          {page && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">
                  Page {index + 1}: drag the corners to the edges of the page
                  {!page.detected && page.previewUrl && <span className="block font-normal text-amber-700">The page edges weren&apos;t found automatically, so place the corners yourself.</span>}
                </p>
                {page.previewUrl ? (
                  <CornerEditor page={page} onChange={(q) => change(page.id, { quad: q })} />
                ) : (
                  <p className="flex items-center gap-2 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Finding the page…
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {page.detected && (
                    <button type="button" onClick={() => change(page.id, { quad: page.detected! })} className={iconBtn}>
                      <ScanLine className="h-4 w-4" aria-hidden="true" /> Detected edges
                    </button>
                  )}
                  <button type="button" onClick={() => change(page.id, { quad: fullQuad(1, 1) })} className={iconBtn}>
                    <Maximize className="h-4 w-4" aria-hidden="true" /> Whole photo
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <Segmented legend="Look" name="scan-filter" options={FILTERS} value={page.filter} onChange={(v) => change(page.id, { filter: v })} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => change(page.id, { turns: (page.turns + 3) % 4 })} className={iconBtn}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" /> Rotate left
                  </button>
                  <button type="button" onClick={() => change(page.id, { turns: (page.turns + 1) % 4 })} className={iconBtn}>
                    <RotateCw className="h-4 w-4" aria-hidden="true" /> Rotate right
                  </button>
                  <button type="button" onClick={() => moveBy(page.id, -1)} disabled={index === 0} className={iconBtn} aria-label="Move page earlier">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Earlier
                  </button>
                  <button type="button" onClick={() => moveBy(page.id, 1)} disabled={index === pages.length - 1} className={iconBtn} aria-label="Move page later">
                    Later <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => remove(page.id)} className={`${iconBtn} text-red-700`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </button>
                </div>
                <figure className="space-y-1">
                  <div className="relative flex min-h-48 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 p-2">
                    {page.resultUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={page.resultUrl} alt={`Page ${index + 1} after scanning`} className={`max-h-[28rem] w-auto shadow ${page.busy ? "opacity-60" : ""}`} />
                    )}
                    {page.busy && <Loader2 className="absolute h-6 w-6 animate-spin text-slate-600" aria-hidden="true" />}
                  </div>
                  <figcaption className="text-center text-xs text-slate-500">Result preview</figcaption>
                </figure>
                {page.error && <p className="text-sm text-red-700">{page.error}</p>}
              </div>
            </div>
          )}

          <Segmented legend="PDF page size" name="scan-size" options={SIZES} value={pageSize} onChange={(v) => setPageSize(v)} />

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
                onClick={() => void createPdf()}
                disabled={!ready}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Create PDF
              </button>
            )}
          </div>
        </section>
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
        <section aria-label="Your scanned PDF" className="flex flex-wrap items-center gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-slate-900">{result.name}</p>
            <p className="text-sm text-slate-600">
              {result.pages} page{result.pages === 1 ? "" : "s"} · {formatBytes(result.blob.size)}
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
            <NextSteps files={[blobToFile(result.blob, result.name)]} kind="pdf" current="/scan-to-pdf" />
          </div>
        </section>
      )}
    </div>
  );
}
