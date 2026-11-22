"use client";

// Language picker and progress bar shared by PDF to Text and Image to Text.
import { Loader2 } from "lucide-react";
import { MAX_OCR_LANGS, OCR_LANGS, type OcrProgress } from "@/lib/ocr";

export function OcrLanguagePicker({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  function toggle(code: string) {
    if (value.includes(code)) {
      if (value.length > 1) onChange(value.filter((c) => c !== code));
    } else if (value.length < MAX_OCR_LANGS) {
      onChange([...value, code]);
    }
  }
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm font-medium text-slate-700">Language of the text (up to {MAX_OCR_LANGS})</legend>
      <div className="flex flex-wrap gap-2">
        {OCR_LANGS.map((l) => {
          const on = value.includes(l.code);
          return (
            <label
              key={l.code}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium ${on ? "border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600" : "border-slate-300 bg-white text-slate-700"}`}
            >
              <input type="checkbox" checked={on} onChange={() => toggle(l.code)} className="sr-only" />
              {l.label}
            </label>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-500">Pick only the languages in the document; each extra one makes OCR slower.</p>
    </fieldset>
  );
}

export function OcrProgressBar({ progress, onCancel }: { progress: OcrProgress; onCancel?: () => void }) {
  const pct = Math.round(Math.min(1, Math.max(0, progress.progress)) * 100);
  return (
    <div role="status" aria-live="polite" className="space-y-2">
      <p className="flex items-center gap-2 text-sm text-slate-700">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {progress.message}… {pct}%
      </p>
      <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-blue-600 transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      {onCancel && (
        <button type="button" onClick={onCancel} className="text-sm font-medium text-slate-600 underline">
          Stop
        </button>
      )}
    </div>
  );
}
