// PDF to Excel: finds the transactions in a bank statement, or the tables in any
// other PDF, from the positions of the text (read with PDF.js by readRawPages).
// Bank statements: the header row (Date, Narration, Debit, Credit, Balance…) gives
// the columns; each row that starts with a date is a transaction, and the lines
// under or around it (wrapped narration) belong to it. Running balances are
// checked so the user can trust the result.
// This file has no browser-only imports, so it can be tested on its own.
import { pagesToBlocks, type RawItem, type RawPage } from "@/lib/pdfMarkdown";

export type Role = "sno" | "date" | "valueDate" | "description" | "ref" | "debit" | "credit" | "amount" | "drcr" | "balance" | "other";
export type Txn = {
  date: string; // ISO yyyy-mm-dd
  valueDate?: string;
  description: string;
  ref: string;
  debit: number | null;
  credit: number | null;
  balance: number | null;
  page: number;
};
export type Statement = {
  transactions: Txn[];
  openingBalance: number | null;
  hasValueDate: boolean;
  hasRef: boolean;
  /** Rows whose balance follows from the row before (previous balance − debit + credit). */
  check: { checked: number; matching: number; firstMismatch: number | null };
};
export type PlainTable = { page: number; rows: string[][] };

// ---------- Text pieces and lines ----------

type Piece = { str: string; x0: number; x1: number; y: number; size: number };
type Row = { y: number; size: number; pieces: Piece[]; text: string };

/** Split a text piece where it has 2+ spaces in a row (some PDFs write a whole table row as one piece). */
function pieces(items: RawItem[]): Piece[] {
  const out: Piece[] = [];
  for (const it of items) {
    if (!it.str.trim()) continue;
    const cw = it.w / Math.max(1, it.str.length);
    const re = /\S+(?: \S+)*/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(it.str))) out.push({ str: m[0], x0: it.x + m.index * cw, x1: it.x + (m.index + m[0].length) * cw, y: it.y, size: it.size });
  }
  return out;
}

function rowsOf(page: RawPage): Row[] {
  const rows: Row[] = [];
  for (const p of pieces(page.items).sort((a, b) => a.y - b.y || a.x0 - b.x0)) {
    const r = rows.find((l) => Math.abs(l.y - p.y) < Math.min(l.size, p.size) * 0.45);
    if (r) r.pieces.push(p);
    else rows.push({ y: p.y, size: p.size, pieces: [p], text: "" });
  }
  for (const r of rows) {
    r.pieces.sort((a, b) => a.x0 - b.x0);
    r.text = r.pieces.map((p) => p.str).join(" ");
  }
  return rows.sort((a, b) => a.y - b.y);
}

// ---------- Values ----------

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const iso = (y: number, m: number, d: number) => {
  if (y < 100) y += 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (m < 1 || m > 12 || dt.getUTCDate() !== d || y < 1990 || y > 2100) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

/** Indian statement dates: 01/04/2025, 01-04-25, 01.04.2025, 01-Apr-2025, 1 Apr 2025, 01 Apr 25, 2025-04-01. Day first. */
export function parseDate(s: string): string | null {
  const t = s.trim();
  let m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  m = t.match(/^(\d{1,2})[\s/-]?([A-Za-z]{3,4})[a-z]*[\s/,-]+(\d{2}|\d{4})$/);
  if (m && MONTHS[m[2].toLowerCase()]) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  return null;
}

/** "1,23,456.78", "₹ 500", "500.00 Cr", "(250.00)", "-" → number (Dr and brackets are negative). Null when not an amount. */
export function parseAmount(s: string): number | null {
  let t = s.replace(/₹|INR|Rs\.?/gi, "").replace(/\s+/g, " ").trim();
  if (!t || /^[-–—]$/.test(t)) return null;
  let sign = 1;
  const suffix = t.match(/\s*\(?(Cr|Dr|CR|DR|cr|dr)\)?\.?$/);
  if (suffix) {
    if (/dr/i.test(suffix[1])) sign = -1;
    t = t.slice(0, suffix.index).trim();
  }
  if (/^\(.*\)$/.test(t)) {
    sign = -sign;
    t = t.slice(1, -1);
  }
  if (t.startsWith("-")) {
    sign = -sign;
    t = t.slice(1).trim();
  }
  if (!/^\d{1,3}(,\d{2,3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(t)) return null;
  return sign * Number(t.replace(/,/g, ""));
}

// ---------- Finding the header ----------

const ROLE_WORDS: [Role, RegExp][] = [
  ["valueDate", /value\s*(date|dt)/i],
  ["date", /(^|\s)(txn|tran|trans|transaction|posting|post|book)?\.?\s*(date|dt)\.?($|\s)/i],
  ["balance", /bal(ance)?\b/i],
  ["drcr", /^(dr\s*\/\s*cr|cr\s*\/\s*dr|type|dr\.?\s*cr\.?)$/i],
  ["debit", /debit|withdrawal|withdrawls?|paid\s*out|^dr\.?$|\(dr\)/i],
  ["credit", /credit|deposit|paid\s*in|^cr\.?$|\(cr\)/i],
  ["ref", /chq|cheque|check|ref|instrument|utr/i],
  ["description", /narration|description|particulars|remarks|details|transaction\s*$/i],
  ["amount", /amount|amt/i],
  ["sno", /^(s\.?\s*no\.?|sr\.?\s*no\.?|sl\.?\s*no\.?|#)$/i],
];
const roleOf = (text: string): Role => ROLE_WORDS.find(([, re]) => re.test(text.trim()))?.[0] ?? "other";

type Column = { role: Role; x0: number; x1: number; label: string };

/** Cells of one header line: pieces about a space apart are words of one label, unless each names a different column ("Deposit Amt." "Closing Balance"). */
function headerCells(r: Row): Piece[] {
  // Work word by word: PDF.js may hand over "Amt. Deposit" as one piece
  const words: (Piece & { from: number })[] = [];
  r.pieces.forEach((p, from) => {
    const cw = (p.x1 - p.x0) / Math.max(1, p.str.length);
    for (const m of p.str.matchAll(/\S+/g)) words.push({ ...p, from, str: m[0], x0: p.x0 + m.index * cw, x1: p.x0 + (m.index + m[0].length) * cw });
  });
  const out: (Piece & { from: number })[] = [];
  for (const p of words) {
    const last = out[out.length - 1];
    const a = last ? roleOf(last.str) : "other";
    const b = roleOf(p.str);
    const twoColumns = a !== "other" && b !== "other" && b !== "amount" && a !== b;
    // "Withdrawal" + "Amt." may be set a little apart: "Amt." still belongs to it
    const suffix = b === "amount" && (a === "debit" || a === "credit") && p.x0 - (last?.x1 ?? 0) < r.size * 1.2;
    const close = last && (last.from === p.from || p.x0 - last.x1 < r.size * 0.4 || suffix);
    if (last && close && !twoColumns) out[out.length - 1] = { ...last, str: `${last.str} ${p.str}`, x1: p.x1, from: p.from };
    else out.push({ ...p });
  }
  return out;
}

/** Find a statement header on a page: a line (plus any line wrapped above/below it) naming a date, a balance and debit/credit or amount columns. */
function findHeader(rows: Row[]): { columns: Column[]; end: number } | null {
  for (let i = 0; i < rows.length; i++) {
    if (/\d{2}[/.-]\d{2}|\d,\d{3}/.test(rows[i].text)) continue; // data, not a header
    // The header may be wrapped over up to 3 lines; join cells that sit above one another
    let best: { columns: Column[]; end: number } | null = null;
    for (let span = 1; span <= 3 && i + span <= rows.length; span++) {
      const band = rows.slice(i, i + span);
      if (span > 1 && (band[span - 1].y - band[span - 2].y > band[0].size * 1.8 || /\d{2}[/.-]\d{2}|\d,\d{3}/.test(band[span - 1].text))) break;
      const cells: (Piece & { line: number })[] = [];
      band.forEach((r, line) => {
        for (const c of headerCells(r)) {
          // A label wrapped onto the next line joins the cell above it
          const over = cells.find((o) => o.line < line && Math.min(o.x1, c.x1) - Math.max(o.x0, c.x0) > 0);
          if (over) {
            over.str = `${over.str} ${c.str}`;
            over.x0 = Math.min(over.x0, c.x0);
            over.x1 = Math.max(over.x1, c.x1);
          } else cells.push({ ...c, line });
        }
      });
      cells.sort((a, b) => a.x0 - b.x0);
      const columns = cells.map((c) => ({ role: roleOf(c.str), x0: c.x0, x1: c.x1, label: c.str }));
      const has = (r: Role) => columns.some((c) => c.role === r);
      if (columns.length >= 3 && (has("date") || has("valueDate")) && has("balance") && ((has("debit") && has("credit")) || has("amount"))) best = { columns, end: i + span - 1 };
    }
    if (best) {
      // A column named only "Date" next to "Value Date" is the transaction date; with two plain dates the first is.
      const dates = best.columns.filter((c) => c.role === "date");
      dates.slice(1).forEach((c) => (c.role = "valueDate"));
      if (dates.length === 0) best.columns.find((c) => c.role === "valueDate")!.role = "date";
      return best;
    }
  }
  return null;
}

/** Which column a piece belongs to: the one it overlaps most. Otherwise text belongs to the
 *  column it starts in (text runs on to the right of its heading), and an amount to the
 *  amount column nearest its right end (amounts are right-aligned). */
function columnOf(p: Piece, cols: Column[]): number {
  let best = -1;
  let most = 0;
  cols.forEach((c, k) => {
    const overlap = Math.min(p.x1, c.x1) - Math.max(p.x0, c.x0);
    if (overlap > most) {
      most = overlap;
      best = k;
    }
  });
  if (best >= 0) return best;
  if (parseAmount(p.str) !== null) {
    let near = -1;
    cols.forEach((c, k) => {
      if (AMOUNT_ROLES.includes(c.role) && (near < 0 || Math.abs(c.x1 - p.x1) < Math.abs(cols[near].x1 - p.x1))) near = k;
    });
    if (near >= 0) return near;
  }
  let start = 0;
  cols.forEach((c, k) => {
    if (c.x0 <= p.x0 + p.size * 0.5) start = k;
  });
  return start;
}

const AMOUNT_ROLES: Role[] = ["debit", "credit", "amount", "balance"];

/** A piece that runs across several columns (PDF.js joins text from neighbouring cells into
 *  one piece, like "10 May 2025 10 May 2025", keeping a single space for the gap) is split
 *  into words. The gap's real width is lost, so a word's position is estimated from the
 *  piece's right end, which is exact: a word moves to a later column once it would start
 *  where that column starts. Returns [column, text] pairs. */
function splitAcross(p: Piece, cols: Column[]): [number, string][] {
  const spanned = cols.filter((c) => Math.min(p.x1, c.x1) - Math.max(p.x0, c.x0) > p.size * 0.5).length;
  if (spanned < 2) return [[columnOf(p, cols), p.str]];
  const cw = Math.min((p.x1 - p.x0) / Math.max(1, p.str.length), p.size * 0.6); // typical character width
  const out: [number, string][] = [];
  let cur = -1;
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(p.str))) {
    const fromRight = p.x1 - (p.str.length - m.index) * cw;
    if (cur < 0) cur = columnOf({ ...p, str: m[0], x0: p.x0, x1: p.x0 + m[0].length * cw }, cols);
    else {
      let k = cur;
      cols.forEach((c, i) => {
        // Words only move into an amount column if they are amounts
        if (i > k && c.x0 <= fromRight + p.size * 0.5 && (!AMOUNT_ROLES.includes(c.role) || parseAmount(m![0]) !== null)) k = i;
      });
      cur = k;
    }
    const last = out[out.length - 1];
    if (last && last[0] === cur) last[1] += ` ${m[0]}`;
    else out.push([cur, m[0]]);
  }
  return out;
}

// ---------- Reading the transactions ----------

const STOP = /closing\s*bal|statement\s*summary|^total|grand\s*total|end\s*of\s*statement|computer[\s-]*generated|page\s*\d+\s*(of|\/)\s*\d+|^page\s*\d+|abbreviations|legends?\s*:|carried\s*forward|^c\/f/i;
const OPENING = /opening\s*bal|b\/f|brought\s*forward/i;

type Draft = { cells: string[]; page: number; y: number; anchorY: number };

export function findStatement(pages: RawPage[]): Statement | null {
  let columns: Column[] | null = null;
  const drafts: Draft[] = [];
  let opening: number | null = null;

  for (let pi = 0; pi < pages.length; pi++) {
    const page = pages[pi];
    const rows = rowsOf(page);
    const header = findHeader(rows);
    if (header) columns = header.columns;
    if (!columns) continue;
    const cols: Column[] = columns;
    const start = header ? header.end + 1 : 0;
    const dateCol = cols.findIndex((c) => c.role === "date");
    const pageRows: { cells: string[]; y: number; anchor: boolean; size: number }[] = [];
    let lastY = header ? rows[header.end].y : -Infinity;

    for (let i = Math.max(0, start); i < rows.length; i++) {
      const r = rows[i];
      if (r.y > page.height * 0.94 || STOP.test(r.text.trim())) break;
      if (pageRows.length && r.y - lastY > r.size * 4) break; // a big gap ends the table
      const cells = cols.map(() => "");
      for (const p of r.pieces)
        for (const [k, text] of splitAcross(p, cols)) cells[k] = cells[k] ? `${cells[k]} ${text}` : text;
      const anchor = !!parseDate(cells[dateCol]);
      if (!anchor) {
        if (OPENING.test(r.text)) {
          const nums = r.pieces.map((p) => parseAmount(p.str)).filter((n): n is number => n !== null);
          if (nums.length) opening = nums[nums.length - 1];
          lastY = r.y;
          continue;
        }
        // A line that isn't part of a transaction: text in an amount column that isn't an amount
        if (cols.some((c, k) => AMOUNT_ROLES.includes(c.role) && cells[k] && parseAmount(cells[k]) === null)) {
          if (pageRows.some((x) => x.anchor)) break;
          continue;
        }
      }
      pageRows.push({ cells, y: r.y, anchor, size: r.size });
      lastY = r.y;
    }

    const firstAnchor = pageRows.findIndex((x) => x.anchor);
    if (firstAnchor < 0) continue;
    const anchors = pageRows.filter((x) => x.anchor);
    const own = new Map(anchors.map((a) => [a, { cells: [...a.cells], page: pi + 1, y: a.y, anchorY: a.y } as Draft]));
    // Which transaction does a wrapped line belong to? Rows are usually set a little further
    // apart than the lines inside a row: when that splits the page into blocks of one date
    // line each, a line belongs to its block (this handles narration centred on the date line).
    // Otherwise a line belongs to the date line above it.
    const gaps = pageRows.slice(1).map((x, k) => x.y - pageRows[k].y);
    // Line spacing inside a cell: between consecutive lines that both have narration text
    const textCol = cols.findIndex((c) => c.role === "description");
    const inCell = gaps.filter((g, k) => g > 1 && textCol >= 0 && pageRows[k].cells[textCol] && pageRows[k + 1].cells[textCol]).sort((a, b) => a - b);
    const pitch = inCell.length ? inCell[Math.floor(inCell.length / 4)] : Math.min(...gaps.filter((g) => g > 1));
    const block: number[] = [];
    pageRows.forEach((x, k) => block.push(k === 0 ? 0 : block[k - 1] + (gaps[k - 1] > pitch * 1.15 ? 1 : 0)));
    const perBlock = new Map<number, number>();
    pageRows.forEach((x, k) => x.anchor && perBlock.set(block[k], (perBlock.get(block[k]) ?? 0) + 1));
    const useBlocks = [...perBlock.values()].every((n) => n === 1) && perBlock.size === anchors.length && anchors.length > 1;
    pageRows.forEach((x, idx) => {
      if (x.anchor) return;
      let target: (typeof anchors)[number] | undefined;
      if (useBlocks) target = pageRows.find((a, k) => a.anchor && block[k] === block[idx]);
      if (!target) target = idx < firstAnchor ? undefined : anchors.filter((a) => a.y < x.y).pop();
      if (!target) return;
      const d = own.get(target)!;
      x.cells.forEach((v, k) => {
        if (!v) return;
        // Lines above the date line come first in the text
        d.cells[k] = d.cells[k] ? (x.y < d.anchorY ? `${v} ${d.cells[k]}` : `${d.cells[k]} ${v}`) : v;
      });
    });
    drafts.push(...anchors.map((a) => own.get(a)!));
  }

  if (!columns || drafts.length === 0) return null;
  const cols: Column[] = columns;
  const at = (d: Draft, role: Role) => {
    const k = cols.findIndex((c) => c.role === role);
    return k < 0 ? "" : d.cells[k].trim();
  };
  const transactions: Txn[] = drafts.map((d) => {
    let debit = parseAmount(at(d, "debit"));
    let credit = parseAmount(at(d, "credit"));
    if (cols.some((c) => c.role === "amount") && debit === null && credit === null) {
      const amt = at(d, "amount");
      const v = parseAmount(amt);
      const kind = at(d, "drcr") || amt;
      if (v !== null) {
        if (/\bdr\b|debit|withdraw/i.test(kind) || v < 0) debit = Math.abs(v);
        else credit = Math.abs(v);
      }
    }
    // "0.00" in the column that wasn't used means no amount
    if (debit === 0 && credit) debit = null;
    if (credit === 0 && debit) credit = null;
    return {
      date: parseDate(at(d, "date"))!,
      valueDate: parseDate(at(d, "valueDate")) ?? undefined,
      description: at(d, "description").replace(/\s+/g, " ").replace(/\s*\/\s*/g, "/"),
      ref: at(d, "ref"),
      debit: debit === null ? null : Math.abs(debit),
      credit: credit === null ? null : Math.abs(credit),
      balance: parseAmount(at(d, "balance")),
      page: d.page,
    };
  });

  return {
    transactions,
    openingBalance: opening,
    hasValueDate: transactions.some((t) => t.valueDate),
    hasRef: transactions.some((t) => t.ref),
    check: checkBalances(transactions, opening),
  };
}

/** Does each balance follow from the one before? Tries oldest-first and newest-first order. */
function checkBalances(t: Txn[], opening: number | null): Statement["check"] {
  const run = (list: Txn[], start: number | null) => {
    let checked = 0;
    let matching = 0;
    let firstMismatch: number | null = null;
    let prev = start;
    list.forEach((x, i) => {
      if (prev !== null && x.balance !== null) {
        checked++;
        if (Math.abs(prev - (x.debit ?? 0) + (x.credit ?? 0) - x.balance) < 0.011) matching++;
        else if (firstMismatch === null) firstMismatch = i;
      }
      prev = x.balance;
    });
    return { checked, matching, firstMismatch };
  };
  const forward = run(t, opening);
  const backward = run([...t].reverse(), null);
  if (backward.matching > forward.matching)
    return { ...backward, firstMismatch: backward.firstMismatch === null ? null : t.length - 1 - backward.firstMismatch };
  return forward;
}

/** Tables in any PDF (for files that aren't bank statements), using PDF to Markdown's table finder. */
export function findTables(pages: RawPage[]): PlainTable[] {
  const out: PlainTable[] = [];
  pages.forEach((p, i) => {
    for (const b of pagesToBlocks([p], { removeHeaders: false, pageBreaks: false })) if (b.type === "table") out.push({ page: i + 1, rows: b.rows });
  });
  return out;
}

// ---------- Sheets ----------

export type CellValue = string | number | null;
export type SheetColumn = { header: string; type: "text" | "number" | "date"; width: number };
export type Sheet = { name: string; columns: SheetColumn[]; rows: CellValue[][] };

export function statementSheet(s: Statement): Sheet {
  const columns: SheetColumn[] = [{ header: "Date", type: "date", width: 12 }];
  if (s.hasValueDate) columns.push({ header: "Value Date", type: "date", width: 12 });
  columns.push({ header: "Description", type: "text", width: 60 });
  if (s.hasRef) columns.push({ header: "Ref / Cheque No.", type: "text", width: 20 });
  columns.push({ header: "Debit", type: "number", width: 14 }, { header: "Credit", type: "number", width: 14 }, { header: "Balance", type: "number", width: 16 });
  const rows = s.transactions.map((t) => [
    t.date,
    ...(s.hasValueDate ? [t.valueDate ?? null] : []),
    t.description,
    ...(s.hasRef ? [t.ref] : []),
    t.debit,
    t.credit,
    t.balance,
  ]);
  return { name: "Transactions", columns, rows };
}

export function tableSheets(tables: PlainTable[]): Sheet[] {
  return tables.map((t, i) => {
    const width = Math.max(...t.rows.map((r) => r.length));
    const body = t.rows.slice(1);
    const columns: SheetColumn[] = Array.from({ length: width }, (_, k) => {
      const vals = body.map((r) => r[k] ?? "").filter(Boolean);
      const numeric = vals.length > 0 && vals.every((v) => parseAmount(v) !== null);
      return { header: t.rows[0][k] ?? "", type: numeric ? "number" : "text", width: Math.min(60, Math.max(10, ...t.rows.map((r) => (r[k] ?? "").length + 2))) };
    });
    const rows = body.map((r) => columns.map((c, k) => (c.type === "number" ? parseAmount(r[k] ?? "") : (r[k] ?? ""))));
    return { name: `Table ${i + 1} (page ${t.page})`, columns, rows };
  });
}

/** CSV (Excel-friendly: UTF-8 with BOM, dates as yyyy-mm-dd). Cells starting with = + - @ are prefixed so spreadsheets don't run them as formulas. */
export function sheetsToCsv(sheets: Sheet[]): string {
  const cell = (v: CellValue) => {
    if (v === null) return "";
    if (typeof v === "number") return String(v);
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const parts = sheets.map((s) => [s.columns.map((c) => cell(c.header)).join(","), ...s.rows.map((r) => r.map(cell).join(","))].join("\r\n"));
  return "﻿" + parts.join("\r\n\r\n") + "\r\n";
}
