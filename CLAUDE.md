# PDF Suite (pdfsuite.in)

Free PDF + image tools. Static Next.js site; ALL file processing runs in the browser.
Core promise: "files never leave your device". Never add a feature that uploads files without an explicit opt-in.

## Stack
- Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4. `output: "export"` (static HTML in out/; no server, no API routes, no next/image optimisation).
- Hosting: Cloudflare Pages, auto-deploy on push to `main` (GitHub). Domain pdfsuite.in.
- Only backend: `functions/api/summarize.js` (Cloudflare Pages Function, Workers AI binding `AI`). Doesn't run on `npm run dev`.
- No DB, no auth. AdSense (layout.tsx + public/ads.txt). Next.js 16 differs from older versions: read node_modules/next/dist/docs before using unfamiliar APIs (see AGENTS.md).

## Commands
- `npm run dev` / `npm run build` (both first copy the PDF.js worker to public/pdfjs via `predev`/`prebuild`).
- Don't run dev and build at the same time. `npx serve out` previews the production build. `npm start` doesn't work.
- No automated tests: verify with `npx tsc --noEmit`, `npm run lint`, `npm run build`, then manual testing.

## Architecture
- Tool = `app/<slug>/page.tsx` (metadata via `pageMeta`, steps, FAQs, `<ToolPage>`) + `components/tools/<Name>Tool.tsx` ("use client" UI) + `lib/<feature>.ts` (pure logic, no React).
- `lib/tools.ts` is the single registry (menus, homepage, footer, related tools, NextSteps, sitemap, search). New tool -> add an entry with a `rank`; don't reorder the list.
- Uploads go through `Dropzone` -> `validateFiles` (magic-byte type check, size, count). Per-tool `maxSizeMB` is set in each tool.
- Files pass between pages in memory: `lib/handoff.ts`, `NextSteps`, `HomeDropzone`. The receiving tool's main `<Dropzone pickUpHandoff>` takes them and runs the same checks as an upload (only one Dropzone per tool may have `pickUpHandoff`).
- Device-dependent limits: `useDeviceLimitMB(computerMB, phoneMB)` (`hooks/useDeviceLimit.ts`, `isLowMemoryDevice` in lib/files.ts). Only Compress PDF (300/100 MB) and HomeDropzone use it; other tools keep fixed limits.
- qpdf (WebAssembly, `@neslinesli93/qpdf-wasm`) powers Unlock PDF and Protect PDF through `lib/qpdf.ts` (`runQpdf`). It's copied to `public/qpdf/` by `scripts/copy-qpdf.mjs` (predev/prebuild) and loaded as a plain `<script>`; never import it through the bundler (Node-only `require("fs")`). Exit code 0 or 3 = OK; qpdf can leave a partial output file on failure. This build can't recover damaged files (C++ exceptions are off in WASM), so Repair PDF uses pdf-lib rebuild + PDF.js page-image fallback; qpdf `--check` is only used to diagnose.
- Crop PDF sets each page's CropBox (`cropPdf` in lib/pdfPages.ts) using `usePdfEditorPages` view converters; content outside is hidden, not removed.
- Saving a loaded PDF with pdf-lib: call `renumberUpdatedObjects(doc)` (`lib/pdfGenerations.ts`) right after `PDFDocument.load` whenever the same document is changed and saved. PDFs with incremental updates hold objects with generation > 0 (and stale generation-0 copies); pdf-lib would write both under one number / into object streams and Acrobat reports "root object is missing or invalid". Docs built with `PDFDocument.create()` + `copyPages` don't need it.
- Extract Images: `lib/pdfImages.ts` walks each page's operator list for paint-image ops (85/86/88) and waits for PDF.js to decode each image via `objs.get(id, callback)` (images resolve asynchronously; `g_` ids live in commonObjs). Repeats are dropped by a pixel fingerprint (PDF.js renames an image used on a second page). Images must be encoded (PNG) before the PDF is closed, because PDF.js frees bitmaps on close.
- PDF to Word: reuses `pagesToBlocks` from pdfMarkdown; `lib/docx.ts` writes WordprocessingML with JSZip (Heading1–3, ListParagraph + numbering.xml with a bullet and per-list decimal numbering, Table Grid, hyperlinks only http/https/mailto). Text structure only, no images. The preview is `Preview` exported from PdfToMarkdownTool.
- Scan to PDF: `lib/docScan.ts` is pure pixel maths (Node-testable): page detection (Otsu + largest light region + diagonal-extreme corners, on a ~500 px copy), perspective warp (square→quad homography, bilinear), enhance (divide by a blurred 'paper' estimate to remove shadows; auto/gray/bw), rotate. `lib/scanPage.ts` is the canvas glue (EXIF-upright decode, previews, JPEG out). The PDF is built with `buildPdfFromImages` from Image to PDF.
- PDF to Excel: `lib/pdfTables.ts` is pure (Node-testable). Bank statements: finds the header row by column words (Date/Narration/Withdrawal/Deposit/Balance…, header may wrap over 3 lines), splits each row into columns by overlap with the header cells, a row with a date in the Date column is a transaction, wrapped narration lines join it (by row blocks when rows are spaced apart, else the date line above). Every row's balance is checked (prev − debit + credit). Other PDFs fall back to pdfMarkdown's table finder. `lib/xlsx.ts` writes .xlsx with JSZip (inline strings, real dates/numbers); CSV prefixes = + - @ cells with ' against formula injection.
- Add Page Numbers: `lib/pageNumbers.ts` draws with pdf-lib in display space and maps to page space for /Rotate 90/180/270 and offset crop boxes (`toPageSpace`), so numbers sit upright in the chosen corner. Numbering is consecutive from "First number" over the chosen pages.
- PDF to Markdown: `lib/pdfMarkdown.ts` is pure (no browser imports) and testable in Node with `--experimental-strip-types`. Bold/italic come from PDF.js font objects (`page.commonObjs.get(fontName).bold/.italic`), available only after `page.getOperatorList()`. The preview renders the MdBlock structure as React elements; never inject PDF text as HTML.
- PDF reading/rendering: `lib/pdfRender.ts` (PDF.js, worker at /pdfjs/pdf.worker.min.js; always call `close()`). PDF writing: pdf-lib, dynamically imported.
- Shared hooks: `useFileItems` (multi-file lists), `usePdfPages` (thumbnails), `usePdfEditorPages` (editor). Edit + Sign share `components/editor/PdfEditor.tsx`.
- Guides: data in `lib/guides.ts`, rendered by `app/guides/[slug]`; linked to tools via the `tool` href.
- Tool page help text: `lib/toolContent.ts` (keyed by tool href, same `Block` types as guides) is rendered by `ToolPage` under the tool, before How to use / FAQs; Related tools sit last. Added for AdSense "low value content": every tool page needs real, accurate help text. New tool -> add its section; changed tool -> update its text.
- Site constants: `lib/site.ts`. SEO helpers: `lib/seo.ts`.

## Conventions
- Lazy-load heavy libraries (`await import("pdf-lib")`, pdfjs, tesseract.js, jszip).
- Long tasks take `onProgress(done,total)` + `isCancelled()`, yield with `setTimeout(0)`, and return `null` when cancelled.
- Free memory: revoke every object URL, set canvas width/height to 0, close PDF.js docs.
- Plain-English visitor error messages (`describePdfError`, `describePdfjsError`). Output names via `safeDownloadName`.
- Tailwind only; blue = PDF, emerald = image (`GROUP_COLOR`); `STICKY_ACTIONS` for action rows; keep aria/role attributes.
- Each file starts with a short comment explaining its purpose.

## Known limits / gotchas
- Canvas limit 16.7 MP (`MAX_CANVAS_AREA`); pdf-lib can't open encrypted PDFs; Helvetica can't encode Indic text.
- PDF.js v6 has no `isEvalSupported` option.
- The browser extension hydration warning is handled by `suppressHydrationWarning` on <html>.

## Working rules
- Inspect the existing implementation before changing anything; preserve behaviour; make minimal changes.
- After changes: type-check, build, and test the affected tool by hand (desktop and mobile width).
