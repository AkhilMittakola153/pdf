"use client";

// Homepage: a slim "Not sure? Drop a file" strip. Drop any PDF or image and
// we suggest the tools that can open it.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { ArrowRight, Star, Upload, X } from "lucide-react";
import { useDeviceLimitMB } from "@/hooks/useDeviceLimit";
import { detectFileKind } from "@/lib/files";
import { handOffFiles } from "@/lib/handoff";
import { GROUP_COLOR, TOOLS, type ToolGroup } from "@/lib/tools";

// Up to the largest tool limit (Compress PDF). Each tool then checks its own limit.
const MAX_MB_COMPUTER = 300;
const MAX_MB_PHONE = 100;

export default function HomeDropzone() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState<ToolGroup | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const maxMB = useDeviceLimitMB(MAX_MB_COMPUTER, MAX_MB_PHONE);

  async function handleFiles(added: File[]) {
    setError("");
    if (added.length === 0) return;
    if (added.some((f) => f.size > maxMB * 1024 * 1024)) {
      setError(`Files must be under ${maxMB} MB each.`);
      return;
    }
    const kinds = await Promise.all(added.map(detectFileKind));
    if (kinds.some((k) => k === null)) {
      setError("Only PDF, JPG, PNG and WebP files are supported.");
      return;
    }
    const isPdf = kinds.map((k) => k === "pdf");
    if (isPdf.some(Boolean) && !isPdf.every(Boolean)) {
      setError("Please add either PDFs or images, not both at once.");
      return;
    }
    setFiles(added);
    setKind(isPdf[0] ? "pdf" : "image");
  }

  function reset() {
    setFiles([]);
    setKind(null);
    setError("");
  }

  function go(href: string, multiple: boolean) {
    handOffFiles(multiple ? files : files.slice(0, 1));
    router.push(href);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setOver(false);
    void handleFiles(Array.from<File>(e.dataTransfer.files).slice(0, 50));
  }

  if (!kind) {
    return (
      <div className="space-y-2">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-dashed px-4 py-3 text-sm transition ${
            over ? "border-blue-500 bg-blue-50 text-blue-800" : "border-slate-300 bg-white/60 text-slate-600"
          }`}
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Not sure which tool?</span>
          <button type="button" onClick={() => input.current?.click()} className="font-semibold text-blue-700 underline-offset-2 hover:underline">
            Choose or drop a file
          </button>
          <span>and we&apos;ll suggest one.</span>
          <input
            ref={input}
            type="file"
            multiple
            accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              void handleFiles(Array.from<File>(e.target.files ?? []).slice(0, 50));
              e.target.value = "";
            }}
          />
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    );
  }

  const options = TOOLS.filter((t) => t.accepts === kind).sort((a, b) => a.rank - b.rank);
  const label = kind === "pdf" ? "PDF" : "image";
  const recommended = kind === "pdf" && files.length > 1 ? "/merge-pdf" : kind === "image" ? "/image-to-pdf" : null;

  return (
    <section aria-labelledby="choose-tool" className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h2 id="choose-tool" className="text-lg font-semibold text-slate-900">
          {files.length} {label}
          {files.length === 1 ? "" : "s"} ready. What would you like to do?
        </h2>
        <button type="button" onClick={reset} aria-label="Remove files" className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((t) => {
          const Icon = t.icon;
          const firstOnly = !t.multiple && files.length > 1;
          const isRec = t.href === recommended;
          return (
            <button
              key={t.href}
              type="button"
              onClick={() => go(t.href, t.multiple)}
              className={`group flex items-center gap-3 rounded-xl border p-3 text-left transition hover:shadow-sm ${
                isRec ? "border-blue-400 bg-blue-50" : "border-slate-200 hover:border-blue-300"
              }`}
            >
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${GROUP_COLOR[t.group].tile}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-semibold text-slate-900">
                  {t.name}
                  {isRec && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-label="Recommended" />}
                </span>
                <span className="block text-xs text-slate-500">{firstOnly ? "Uses the first file" : t.short}</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
