// Fill PDF forms: read the fillable fields (AcroForm) with PDF.js to show them
// on the page, then write the answers with pdf-lib. Runs in the browser.
import { openPdf, passwordProblem, renderPage } from "@/lib/pdfRender";
import { renumberUpdatedObjects } from "@/lib/pdfGenerations";

export type FieldKind = "text" | "checkbox" | "radio" | "select";
export type FormWidget = {
  id: string;
  name: string; // field name; radio buttons in one group share it
  kind: FieldKind;
  box: { left: number; top: number; width: number; height: number }; // % of the page
  heightPt: number; // field height in PDF points, for font sizing
  multiline: boolean;
  maxLen: number;
  readOnly: boolean;
  onValue: string; // checkbox/radio: the value this widget stands for
  options: { value: string; label: string }[];
};
export type FormPage = { page: number; image: string; widthPt: number; heightPt: number; widgets: FormWidget[] };
export type FormValues = Record<string, string | boolean>;

const RENDER_WIDTH = 1100; // px width of page images
export const MAX_FORM_PAGES = 40;

type Annot = {
  subtype?: string;
  id?: string;
  fieldName?: string;
  fieldType?: string;
  fieldValue?: unknown;
  rect?: number[];
  multiLine?: boolean;
  maxLen?: number;
  readOnly?: boolean;
  checkBox?: boolean;
  radioButton?: boolean;
  pushButton?: boolean;
  exportValue?: string;
  buttonValue?: string;
  options?: { exportValue?: string; displayValue?: string }[];
};

/** Read the pages and fillable fields. */
export async function readForm(file: File, onProgress: (done: number, total: number) => void) {
  let opened;
  try {
    opened = await openPdf(file);
  } catch (e) {
    if (passwordProblem(e)) throw new Error("This PDF is password-protected. Forms in protected PDFs can't be filled here.");
    throw e;
  }
  const { doc, close } = opened;
  const pages: FormPage[] = [];
  const values: FormValues = {};
  try {
    const total = Math.min(doc.numPages, MAX_FORM_PAGES);
    for (let p = 1; p <= total; p++) {
      onProgress(p - 1, total);
      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale: 1 });
      const annots = (await page.getAnnotations()) as Annot[];
      const widgets: FormWidget[] = [];
      for (const a of annots) {
        if (a.subtype !== "Widget" || !a.fieldName || !a.rect) continue;
        let kind: FieldKind | null = null;
        if (a.fieldType === "Tx") kind = "text";
        else if (a.fieldType === "Ch") kind = "select";
        else if (a.fieldType === "Btn" && a.checkBox) kind = "checkbox";
        else if (a.fieldType === "Btn" && a.radioButton) kind = "radio";
        if (!kind) continue; // push buttons, signature fields

        const [x1, y1] = viewport.convertToViewportPoint(a.rect[0], a.rect[1]) as number[];
        const [x2, y2] = viewport.convertToViewportPoint(a.rect[2], a.rect[3]) as number[];
        const box = {
          left: (Math.min(x1, x2) / viewport.width) * 100,
          top: (Math.min(y1, y2) / viewport.height) * 100,
          width: (Math.abs(x2 - x1) / viewport.width) * 100,
          height: (Math.abs(y2 - y1) / viewport.height) * 100,
        };
        const onValue = kind === "radio" ? (a.buttonValue ?? "") : (a.exportValue ?? "Yes");
        widgets.push({
          id: a.id ?? `${a.fieldName}-${widgets.length}`,
          name: a.fieldName,
          kind,
          box,
          heightPt: Math.abs(a.rect[3] - a.rect[1]),
          multiline: !!a.multiLine,
          maxLen: a.maxLen ?? 0,
          readOnly: !!a.readOnly,
          onValue,
          options: (a.options ?? []).map((o) => ({ value: o.exportValue ?? o.displayValue ?? "", label: o.displayValue ?? o.exportValue ?? "" })),
        });

        // Current values already in the PDF
        if (values[a.fieldName] !== undefined && kind !== "radio") continue;
        const v = a.fieldValue;
        if (kind === "text") values[a.fieldName] = typeof v === "string" ? v : "";
        else if (kind === "checkbox") values[a.fieldName] = typeof v === "string" && v !== "Off" && v !== "";
        else if (kind === "radio") {
          if (typeof v === "string" && v === onValue) values[a.fieldName] = onValue;
          else if (values[a.fieldName] === undefined) values[a.fieldName] = "";
        } else values[a.fieldName] = Array.isArray(v) ? String(v[0] ?? "") : typeof v === "string" ? v : "";
      }
      const scale = RENDER_WIDTH / viewport.width;
      const { blob } = await renderPage(doc, p, scale, "image/jpeg", 0.85);
      pages.push({ page: p, image: URL.createObjectURL(blob), widthPt: viewport.width, heightPt: viewport.height, widgets });
      page.cleanup();
    }
    onProgress(total, total);
    return { pages, values, totalPages: doc.numPages };
  } finally {
    await close();
  }
}

export function releaseForm(pages: FormPage[]) {
  for (const p of pages) URL.revokeObjectURL(p.image);
}

// Characters the standard PDF font (Helvetica, WinAnsi encoding) can write
const WIN_ANSI_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
export function unsupportedChars(text: string): string[] {
  const bad = new Set<string>();
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    const ok = ch === "\n" || ch === "\r" || ch === "\t" || (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_ANSI_EXTRA.includes(ch);
    if (!ok) bad.add(ch);
  }
  return [...bad];
}

/** Write the answers into the PDF. Returns the new PDF and names of fields that couldn't be filled. */
export async function fillPdf(file: File, values: FormValues, flatten: boolean) {
  const lib = await import("pdf-lib");
  const pdf = await lib.PDFDocument.load(await file.arrayBuffer());
  await renumberUpdatedObjects(pdf); // files changed after creation would otherwise save broken for Acrobat
  const form = pdf.getForm();
  const skipped: string[] = [];

  for (const [name, value] of Object.entries(values)) {
    const field = form.getFieldMaybe(name);
    if (!field || field.isReadOnly()) continue;
    try {
      if (field instanceof lib.PDFTextField) {
        const text = String(value ?? "");
        const max = field.getMaxLength();
        field.setText(max !== undefined ? text.slice(0, max) : text);
      } else if (field instanceof lib.PDFCheckBox) {
        if (value) field.check();
        else field.uncheck();
      } else if (field instanceof lib.PDFRadioGroup) {
        if (value && field.getOptions().includes(String(value))) field.select(String(value));
        else if (!value) field.clear();
      } else if (field instanceof lib.PDFDropdown || field instanceof lib.PDFOptionList) {
        const v = String(value ?? "");
        if (!v) field.clear();
        else if (field.getOptions().includes(v)) field.select(v);
        else skipped.push(name);
      }
    } catch {
      skipped.push(name);
    }
  }

  if (flatten) form.flatten();
  const bytes = await pdf.save();
  return { blob: new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), skipped };
}
