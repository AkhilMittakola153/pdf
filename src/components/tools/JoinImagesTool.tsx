"use client";

// Join Images: put 2–10 photos side by side, one below another, or in a grid,
// and save them as one JPG or PNG, optionally under a KB limit for upload forms.
import { useEffect, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import FileList from "@/components/FileList";
import NextSteps from "@/components/NextSteps";
import Segmented, { type Option } from "@/components/Segmented";
import { useFileItems } from "@/hooks/useFileItems";
import { compressImage } from "@/lib/compressImage";
import { downloadBlob } from "@/lib/download";
import { formatBytes, safeDownloadName } from "@/lib/files";
import { blobToFile } from "@/lib/handoff";
import { drawJoin, layoutJoin, loadImage, type JoinGap, type JoinLayout } from "@/lib/joinImages";
import { STICKY_ACTIONS } from "@/lib/ui";

const MAX_FILES = 10;
const PREVIEW_MAX = 640; // preview canvas, longest side in pixels

type Format = "image/jpeg" | "image/png";
type Limit = "none" | "50" | "100" | "200" | "500";
type Result = { blob: Blob; url: string; name: string; width: number; height: number; reached: boolean };

const LAYOUTS: Option<JoinLayout>[] = [
  { value: "row", label: "Side by side" },
  { value: "column", label: "One below another" },
  { value: "grid", label: "Grid of 2" },
];
const GAPS: Option<JoinGap>[] = [
  { value: "none", label: "None" },
  { value: "small", label: "Small" },
  { value: "large", label: "Large" },
];
const FORMATS: Option<Format>[] = [
  { value: "image/jpeg", label: "JPG" },
  { value: "image/png", label: "PNG" },
];
const LIMITS: Option<Limit>[] = [
  { value: "none", label: "No limit" },
  { value: "50", label: "50 KB" },
  { value: "100", label: "100 KB" },
  { value: "200", label: "200 KB" },
  { value: "500", label: "500 KB" },
];

export default function JoinImagesTool() {
  const { items, add, remove, move, moveTo, update, clear } = useFileItems({ preview: true });
  const [layout, setLayout] = useState<JoinLayout>("row");
  const [gap, setGap] = useState<JoinGap>("small");
  const [format, setFormat] = useState<Format>("image/jpeg");
  const [limit, setLimit] = useState<Limit>("none");
  const [result, setResult] = useState<Result | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const images = useRef(new Map<string, HTMLImageElement>()); // loaded images by item id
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
    setError("");
  }

  /** The images in the current order, loading any that are new. */
  async function loadAll(): Promise<HTMLImageElement[]> {
    const out: HTMLImageElement[] = [];
    for (const item of items) {
      let img = images.current.get(item.id);
      if (!img) {
        if (!item.previewUrl) throw new Error(`"${item.file.name}" could not be read.`);
        img = await loadImage(item.previewUrl);
        images.current.set(item.id, img);
        update(item.id, { detail: `${img.naturalWidth} × ${img.naturalHeight} px` });
      }
      out.push(img);
    }
    return out;
  }

  // Redraw the preview whenever the photos, their order or the layout change
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const view = previewRef.current;
      if (items.length === 0) {
        if (alive) setSize(null);
        return;
      }
      try {
        const imgs = await loadAll();
        if (!alive || !view) return;
        const plan = layoutJoin(imgs.map((i) => ({ width: i.naturalWidth, height: i.naturalHeight })), layout, gap);
        const scale = Math.min(1, PREVIEW_MAX / Math.max(plan.width, plan.height));
        const small = drawJoin(imgs, layout, gap, scale);
        view.width = small.width;
        view.height = small.height;
        view.getContext("2d")?.drawImage(small, 0, 0);
        small.width = small.height = 0;
        setSize({ width: plan.width, height: plan.height });
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "These images could not be joined.");
      }
    }, 120);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // loadAll reads `items`, which is listed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, layout, gap]);

  function handleFiles(files: File[]) {
    clearResult();
    add(files.slice(0, MAX_FILES - items.length));
  }

  function removeItem(id: string) {
    clearResult();
    images.current.delete(id);
    remove(id);
  }

  function startOver() {
    clearResult();
    images.current.clear();
    clear();
  }

  async function save() {
    clearResult();
    setProcessing(true);
    try {
      await new Promise((r) => setTimeout(r, 30)); // let the spinner show
      const canvas = drawJoin(await loadAll(), layout, gap);
      const full = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The image could not be saved."))), format, format === "image/jpeg" ? 0.9 : undefined),
      );
      let blob = full;
      let width = canvas.width;
      let height = canvas.height;
      let reached = true;
      canvas.width = canvas.height = 0;
      if (format === "image/jpeg" && limit !== "none" && full.size > Number(limit) * 1024) {
        const c = await compressImage(new File([full], "joined.jpg", { type: "image/jpeg" }), {
          mode: "target",
          targetKB: Number(limit),
          format: "image/jpeg",
        });
        blob = c.blob;
        width = c.width;
        height = c.height;
        reached = c.reachedTarget;
      }
      const ext = format === "image/png" ? "png" : "jpg";
      const url = URL.createObjectURL(blob);
      resultUrl.current = url;
      setResult({ blob, url, width, height, reached, name: safeDownloadName(`joined-${items.length}-images`, ext) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong while joining the images.");
    } finally {
      setProcessing(false);
    }
  }

  const change =
    <T,>(setter: (v: T) => void) =>
    (v: T) => {
      clearResult();
      setter(v);
    };

  return (
    <div className="space-y-6">
      <Dropzone
        pickUpHandoff
        accept={["jpeg", "png", "webp"]}
        currentCount={items.length}
        maxFiles={MAX_FILES}
        maxSizeMB={25}
        onFiles={handleFiles}
        title="Drop 2 to 10 images here"
      />

      <FileList
        items={items}
        onMoveTo={(id, to) => {
          clearResult();
          moveTo(id, to);
        }}
        onMove={(id, dir) => {
          clearResult();
          move(id, dir);
        }}
        onRemove={removeItem}
      />

      {items.length === 1 && <p className="text-sm text-slate-600">Add at least one more image to join.</p>}

      {items.length > 1 && (
        <section aria-labelledby="join-heading" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 id="join-heading" className="text-lg font-semibold text-slate-900">
            Layout
          </h2>
          <div className="flex flex-wrap gap-6">
            <Segmented legend="Arrange" name="join-layout" options={LAYOUTS} value={layout} onChange={(v) => change(setLayout)(v)} />
            <Segmented legend="Space between" name="join-gap" options={GAPS} value={gap} onChange={(v) => change(setGap)(v)} />
          </div>

          <figure className="rounded-lg bg-slate-100 p-3">
            <canvas ref={previewRef} className="mx-auto block h-auto max-h-[28rem] max-w-full shadow-sm" aria-label="Preview of the joined image" />
            {size && (
              <figcaption className="mt-2 text-center text-xs text-slate-500">
                {size.width} × {size.height} px · photos are matched in size, never enlarged
              </figcaption>
            )}
          </figure>

          <div className="flex flex-wrap gap-6">
            <Segmented legend="Save as" name="join-format" options={FORMATS} value={format} onChange={(v) => change(setFormat)(v)} />
            {format === "image/jpeg" && (
              <Segmented legend="Keep file size under" name="join-limit" options={LIMITS} value={limit} onChange={(v) => change(setLimit)(v)} />
            )}
          </div>

          <div className={STICKY_ACTIONS}>
            <button
              type="button"
              onClick={save}
              disabled={processing}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Join {items.length} images
            </button>
            <button
              type="button"
              onClick={startOver}
              disabled={processing}
              className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Start over
            </button>
          </div>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {result && (
        <section aria-label="Your joined image" className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">{result.name}</p>
              <p className="text-sm text-slate-600">
                {result.width} × {result.height} px · {formatBytes(result.blob.size)}
              </p>
              {!result.reached && (
                <p className="mt-1 text-sm text-amber-800">
                  Couldn&apos;t get under {limit} KB while keeping it readable. Try fewer images, or join them one below another.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => downloadBlob(result.blob, result.name)}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download {format === "image/png" ? "PNG" : "JPG"}
            </button>
          </div>
          <NextSteps files={[blobToFile(result.blob, result.name)]} kind="image" current="/join-images" />
        </section>
      )}
    </div>
  );
}
