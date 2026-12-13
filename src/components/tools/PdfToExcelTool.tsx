"use client";

// PDF to Excel: bank statement transactions (or the tables in any PDF) to .xlsx or .csv,
// in the browser. See lib/pdfTables.ts for how statements are read.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, FileSpreadsheet, KeyRound, Loader2, ScanText, TriangleAlert } from "lucide-react";
import Dropzone from "@/components/Dropzone";
import { downloadBlob } from "@/lib/download";
import { baseName, displayName, safeDownloadName } from "@/lib/files";
import { readRawPages, type RawPage } from "@/lib/pdfMarkdown";
import { describePdfjsError, openPdf, passwordProblem } from "@/lib/pdfRender";
import { findStatement, findTables, sheetsToCsv, statementSheet, tableSheets, type CellValue, type Sheet, type Statement } from "@/lib/pdfTables";
import { sheetsToXlsx } from "@/lib/xlsx";

const PREVIEW_ROWS = 100;
const money = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const showDate = (iso: string) => iso.split("-").reverse().join("-");

function show(v: CellValue, type: Sheet["columns"][number]["type"]): string {
  if (v === null || v === "") return "";
  if (type === "number" && typeof v === "number") return money(v);
  if (type === "date" && typeof v === "string") return showDate(v);
  return String(v);
}

function SheetPreview({ sheet, highlight }: { sheet: Sheet; highlight?: number | null }) {
  const rows = sheet.rows.slice(0, PREVIEW_ROWS);
  return (
    <div className="max-h-[28rem] overflow-auto rounded-lg border border-slate-200">
      <table className="min-w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-slate-100">
          <tr>
            {sheet.columns.map((c, i) => (
              <th key={i} scope="col" className={`whitespace-nowrap border-b border-slate-300 px-3 py-2 font-semibold text-slate-800 ${c.type === "number" ? "text-right" : "text-left"}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className={ri === highlight ? "bg-amber-100" : ri % 2 ? "bg-slate-50" : ""}>
              {sheet.columns.map((c, i) => (
                <td key={i} className={`border-b border-slate-100 px-3 py-1.5 align-top ${c.type === "number" ? "whitespace-nowrap text-right tabular-nums" : c.type === "date" ? "whitespace-nowrap" : ""}`}>
                  {show(r[i], c.type)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {sheet.rows.length > PREVIEW_ROWS && (
        <p className="border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Showing the first {PREVIEW_ROWS} of {sheet.rows.length.toLocaleString("en-IN")} rows. The download has all of them.
        </p>
      )}
    </div>
  );
}

function StatementSummary({ s }: { s: Statement }) {
  const t = s.transactions;
  const dates = t.map((x) => x.date).sort();
  const debits = t.reduce((n, x) => n + (x.debit ?? 0), 0);
  const credits = t.reduce((n, x) => n + (x.credit ?? 0), 0);
  const { checked, matching, firstMismatch } = s.check;
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">
        <span className="font-semibold text-slate-900">{t.length.toLocaleString("en-IN")} transactions</span> from {showDate(dates[0])} to{" "}
        {showDate(dates[dates.length - 1])} · Debits ₹{money(debits)} · Credits ₹{money(credits)}
      </p>
      {checked > 0 &&
        (matching === checked ? (
          <p className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Balance check passed: every balance equals the previous balance minus the debit plus the credit ({checked.toLocaleString("en-IN")} rows checked).
          </p>
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {checked - matching} of {checked.toLocaleString("en-IN")} balances don&apos;t follow from the row before
            {firstMismatch !== null && <> (first at row {firstMismatch + 1}{firstMismatch < PREVIEW_ROWS ? ", highlighted below" : ""})</>}. Please compare those rows with
            the PDF before you rely on them.
          </p>
        ))}
    </div>
  );
}

type Found = { kind: "statement"; statement: Statement; sheets: Sheet[] } | { kind: "tables"; sheets: Sheet[] } | { kind: "none" };

export default function PdfToExcelTool() {
  const [file, setFile] = useState<File | null>(null);
  const [raw, setRaw] = useState<RawPage[] | null>(null);
  const [locked, setLocked] = useState<{ file: File; wrong: boolean } | null>(null);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);

  useEffect(() => {
    const r = run;
    return () => {
      r.current++; // stop reading if the user leaves the page
    };
  }, []);

  async function read(f: File, pw?: string) {
    const id = ++run.current;
    setFile(f);
    setRaw(null);
    setError("");
    setProgress({ done: 0, total: 0 });
    try {
      const { doc, close } = await openPdf(f, pw);
      try {
        const pages = await readRawPages(
          doc,
          (done, total) => id === run.current && setProgress({ done, total }),
          () => id !== run.current,
        );
        if (id !== run.current || !pages) return;
        setLocked(null);
        setPassword("");
        setRaw(pages);
      } finally {
        await close();
      }
    } catch (e) {
      if (id !== run.current) return;
      const p = passwordProblem(e);
      if (p) setLocked({ file: f, wrong: p === "wrong" });
      else {
        setError(describePdfjsError(e));
        setFile(null);
      }
    } finally {
      if (id === run.current) setProgress(null);
    }
  }

  function reset() {
    run.current++;
    setFile(null);
    setRaw(null);
    setLocked(null);
    setPassword("");
    setError("");
    setProgress(null);
  }

  const found = useMemo((): Found | null => {
    if (!raw) return null;
    const statement = findStatement(raw);
    if (statement) return { kind: "statement", statement, sheets: [statementSheet(statement)] };
    const sheets = tableSheets(findTables(raw));
    return sheets.length ? { kind: "tables", sheets } : { kind: "none" };
  }, [raw]);

  const chars = raw ? raw.reduce((n, p) => n + p.items.reduce((m, i) => m + i.str.trim().length, 0), 0) : 0;
  const scanned = !!raw && chars / Math.max(1, raw.length) < 20;

  async function downloadExcel() {
    if (!file || !found || found.kind === "none") return;
    setBusy(true);
    try {
      downloadBlob(await sheetsToXlsx(found.sheets), safeDownloadName(baseName(file.name), "xlsx"));
    } catch {
      setError("Couldn't create the Excel file. Please try the CSV download instead.");
    } finally {
      setBusy(false);
    }
  }

  function downloadCsv() {
    if (!file || !found || found.kind === "none") return;
    downloadBlob(new Blob([sheetsToCsv(found.sheets)], { type: "text/csv;charset=utf-8" }), safeDownloadName(baseName(file.name), "csv"));
  }

  const btn =
    "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!file && (
        <Dropzone
          pickUpHandoff
          accept={["pdf"]}
          multiple={false}
          maxSizeMB={100}
          onFiles={(f) => f[0] && void read(f[0])}
          title="Drop a bank statement or any PDF with tables"
          hint="PDF · up to 100 MB · converted in your browser, nothing is uploaded"
        />
      )}

      {progress && (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-700">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {progress.total ? `Reading page ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Opening the PDF…"}
        </p>
      )}

      {error && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}

      {locked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password) void read(locked.file, password);
          }}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <KeyRound className="h-5 w-5" aria-hidden="true" /> This PDF has a password
          </h2>
          <p className="text-sm text-slate-600">
            Bank statements often do: the password is usually in the email the statement came with. It&apos;s used only in this browser to open the file.
          </p>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
              autoFocus
              className="mt-1 block w-full max-w-xs rounded-lg border border-slate-300 px-3 py-2 text-base"
            />
          </label>
          {locked.wrong && <p className="text-sm font-medium text-red-700">That password didn&apos;t work. Try again.</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={!password || !!progress} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              Open PDF
            </button>
            <button type="button" onClick={reset} className={btn}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {file && raw && found && (
        <section aria-labelledby="xl-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="xl-heading" className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <FileSpreadsheet className="h-5 w-5 text-green-700" aria-hidden="true" />
                {found.kind === "statement" ? "Bank statement" : found.kind === "tables" ? `${found.sheets.length} table${found.sheets.length === 1 ? "" : "s"} found` : "No tables found"}
              </h2>
              <p className="truncate text-sm text-slate-600">
                {displayName(file.name)} · {raw.length} page{raw.length === 1 ? "" : "s"}
              </p>
            </div>
            <button type="button" onClick={reset} className={btn}>
              Choose another PDF
            </button>
          </div>

          {found.kind === "statement" && <StatementSummary s={found.statement} />}

          {found.kind === "none" &&
            (scanned ? (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <ScanText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  This PDF looks scanned: its pages are pictures, so there is no text to read. Run it through{" "}
                  <Link href="/ocr-pdf" className="font-semibold underline">
                    OCR PDF
                  </Link>{" "}
                  first, then convert the searchable PDF here.
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-700">
                We couldn&apos;t find a bank statement or a table in this PDF. Tables need their columns lined up; for plain text, try{" "}
                <Link href="/pdf-to-text" className="font-semibold text-blue-700 underline">
                  PDF to Text
                </Link>
                .
              </p>
            ))}

          {found.kind !== "none" && (
            <>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void downloadExcel()}
                  disabled={busy}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
                  Download Excel (.xlsx)
                </button>
                <button type="button" onClick={downloadCsv} className={btn}>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download CSV
                </button>
              </div>
              {found.sheets.map((s, i) => (
                <div key={i} className="space-y-2">
                  {found.kind === "tables" && <h3 className="text-sm font-semibold text-slate-800">{s.name}</h3>}
                  <SheetPreview sheet={s} highlight={found.kind === "statement" ? found.statement.check.firstMismatch : null} />
                </div>
              ))}
              <p className="text-xs text-slate-500">
                {found.kind === "statement"
                  ? "Dates and amounts are saved as real Excel dates and numbers, so you can sort, filter and add them up."
                  : "Columns that hold only numbers are saved as numbers. Check the result against the PDF before relying on it."}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
