// Written help for each tool page: how the tool works, when to use it, tips and limits.
// Shown by components/ToolPage.tsx under the tool, keyed by the tool's href.
// Uses the same blocks as the guides (lib/guides.ts). Keep it accurate to what the
// tool really does: if a tool changes, update its section here.
import type { Block } from "@/lib/guides";

export const TOOL_CONTENT: Record<string, Block[]> = {
  "/compress-pdf": [
    { type: "h2", text: "How PDF compression works" },
    {
      type: "p",
      text: "Most of the size of a PDF comes from the pictures inside it: scanned pages, photos, logos and screenshots. Text and vector drawings take very little space. Compress PDF works on those pictures. Balanced and Strong lower the resolution and JPEG quality of each embedded image and leave the text alone, so words stay sharp and can still be selected and searched. Maximum goes further and redraws every page as one image, the way a scanner would, which gives the smallest file but turns the text into a picture.",
    },
    { type: "h2", text: "Which setting to use" },
    {
      type: "list",
      items: [
        "Email attachments: start with Balanced. Most mail services limit attachments to around 20–25 MB, and Balanced usually brings a photo-heavy PDF well under that while keeping it good enough to print.",
        "Government, exam and job portals: use Target size and type the limit exactly as the form states, for example 200 KB or 1 MB. The tool tries stronger settings one after another and keeps the best-looking version that fits.",
        "Scanned documents: Strong or Maximum. A scan is already a picture of a page, so turning it into an image costs nothing and saves a lot of space.",
        "Reports you will keep or print: Balanced. Keep your original file as well, because compression can't be undone.",
      ],
    },
    { type: "h2", text: "Why some PDFs barely shrink" },
    {
      type: "p",
      text: "A PDF that is mostly typed text, such as a letter exported from Word, is often already only a few hundred kilobytes, and there is little left to remove. PDFs created by a good scanner app may already use well-compressed images. In those cases the tool tells you the file is already compact. If you still need it smaller, try Maximum, remove pages you don't need with Split PDF, or check whether the form accepts a different format.",
    },
    {
      type: "tip",
      text: "Hitting a strict limit like 100 KB with a multi-page scan? Split the document first and upload only the pages the form asks for, then compress each part. Fewer pages leave more room for readable quality.",
    },
    { type: "h2", text: "Privacy and limits" },
    {
      type: "p",
      text: "Compression runs on your own device using your browser, so contracts, statements and ID copies are never uploaded. Very large PDFs (hundreds of pages or files over 100 MB) need a lot of memory, so they work best on a computer. On a phone, compress large files in parts.",
    },
  ],
  "/merge-pdf": [
    { type: "h2", text: "When merging PDFs helps" },
    {
      type: "p",
      text: "Many application forms, college portals and offices accept only one file per upload. Merge PDF lets you combine an application form, ID proof, certificates and payment receipt into a single document in the order the reviewer expects. It is also useful for joining monthly statements into one yearly file, or putting the chapters of a project report together before printing.",
    },
    { type: "h2", text: "What happens to your pages" },
    {
      type: "p",
      text: "Pages are copied exactly as they are. Text stays sharp and selectable, images are not recompressed, and each page keeps its own size and orientation, so an A4 letter and a landscape spreadsheet page can sit in the same file. Bookmarks, form fields and some interactive features may not carry over, because they belong to the original files rather than to the pages.",
    },
    { type: "h2", text: "Tips for a tidy merged file" },
    {
      type: "list",
      items: [
        "Name your files with numbers first (01-form.pdf, 02-aadhaar.pdf) so they appear in the right order when you add them.",
        "Have photos of documents? Turn them into a PDF with Image to PDF or Scan to PDF, then merge.",
        "If one file has a password, remove it first with Unlock PDF, since a locked file can't be opened for copying.",
        "After merging, use Organize PDF to fine-tune the page order, delete a blank page or rotate a sideways scan.",
        "If the merged file is too big for the upload limit, run it through Compress PDF with Target size.",
      ],
    },
    {
      type: "tip",
      text: "Want page numbers that run straight through the merged document? Merge first, then use Add Page Numbers on the combined file.",
    },
    { type: "h2", text: "Private by design" },
    {
      type: "p",
      text: "Merging happens inside your browser. Your files are read from your device, combined in memory and handed back to you as a download. Nothing is sent to a server, which matters when the documents include identity proofs, salary slips or bank statements.",
    },
  ],
  "/pdf-to-word": [
    { type: "h2", text: "What the converter recreates" },
    {
      type: "p",
      text: "PDF to Word reads the text of each page together with its position, size and style, and works out the structure of the document: which lines are headings, which form paragraphs, which are bullet or numbered lists, and which are tables. It then writes a real Word document where headings use Word's heading styles, lists are proper Word lists and tables are Word tables. That makes the result easy to edit, restyle and navigate, rather than a jumble of text boxes.",
    },
    { type: "h2", text: "Good uses" },
    {
      type: "list",
      items: [
        "Updating a resume or cover letter when you only have the PDF.",
        "Reusing the text of a report, notice or circular in a new document.",
        "Editing a letter or agreement template that was shared as a PDF.",
        "Getting tables out of a document into a format you can change.",
      ],
    },
    { type: "h2", text: "What it does not copy" },
    {
      type: "p",
      text: "The goal is editable text, not a pixel-perfect copy. Exact positions, decorative fonts, colours, background shapes and pictures are not carried over. Documents with complex layouts, such as magazines, brochures or multi-column newsletters, may need some tidying after conversion. Simple, text-based documents like letters, reports, resumes and notes convert best.",
    },
    { type: "h2", text: "Scanned PDFs and passwords" },
    {
      type: "p",
      text: "A scanned PDF contains pictures of pages instead of text. The tool detects this and offers OCR, which reads the words from the images on your device; the result is plain paragraphs without headings. If the PDF has a password, type it when asked. It is used only in your browser to open the file.",
    },
    {
      type: "tip",
      text: "Turn on Remove repeated headers, footers and page numbers to keep running headers and page numbers out of your Word file. Use Keep page breaks if you want Word pages to match the original pages.",
    },
  ],
  "/pdf-to-excel": [
    { type: "h2", text: "Built for bank statements" },
    {
      type: "p",
      text: "Bank statements are the most common reason people need a PDF in Excel: for income tax returns, loan and visa applications, budgeting, or reconciling business accounts. The converter looks for the column headings banks use, such as Date, Narration, Particulars, Withdrawal, Deposit, Debit, Credit and Balance, and uses their positions to split every row into the right columns. Narrations that wrap over two or three lines are joined back into one cell.",
    },
    { type: "h2", text: "The balance check" },
    {
      type: "p",
      text: "For every transaction the tool checks that the balance equals the previous balance, minus the debit, plus the credit. When every row passes, you can be confident that no transaction was missed and no amount was misread. If a row doesn't add up, it is highlighted so you can compare it with the PDF before relying on the numbers. Statements listed newest-first are handled too.",
    },
    { type: "h2", text: "What you get" },
    {
      type: "list",
      items: [
        "An Excel file where dates are real Excel dates and amounts are real numbers, so you can sort, filter and use SUM or PivotTables straight away.",
        "A CSV file for importing into accounting software or Google Sheets.",
        "Reference and cheque numbers kept as text, so long numbers aren't rounded off by Excel.",
        "For PDFs that aren't bank statements, any table with lined-up columns is saved, one sheet per table.",
      ],
    },
    {
      type: "tip",
      text: "Statement PDFs are usually password-protected. The password is normally explained in the email the statement came with. Type it when asked; it is used only in your browser.",
    },
    { type: "h2", text: "Limits worth knowing" },
    {
      type: "p",
      text: "The tool reads statements that contain real text, which is what net banking downloads and emailed statements are. A photographed or scanned statement has no text, so run it through OCR PDF first and check the balance check carefully, because OCR can misread digits. Your statement is processed on your device and never uploaded.",
    },
  ],
  "/edit-pdf": [
    { type: "h2", text: "What you can do" },
    {
      type: "list",
      items: [
        "Text: type anywhere on a page, choose the size and colour, and move it into place.",
        "White-out: cover a mistake, an old date or a field you want to fill again.",
        "Highlight: mark important lines, as you would with a highlighter pen.",
        "Draw: underline, circle or tick by hand.",
        "Image: insert a logo, stamp or photo.",
        "Sign: add your signature, drawn, typed or from a photo.",
      ],
    },
    { type: "h2", text: "Changing existing text" },
    {
      type: "p",
      text: "A PDF stores text as positioned characters rather than editable paragraphs, which is why almost no free editor can retype existing words reliably. The dependable method is to cover the old text with White-out and type the new text on top with the Text tool, matching the size. For printed forms without fillable fields, use the Text tool to type answers directly into the blanks.",
    },
    { type: "h2", text: "White-out is not redaction" },
    {
      type: "p",
      text: "White-out and black boxes drawn here only hide content visually. The original text is still inside the file and can be copied or found by search. To remove account numbers, Aadhaar numbers or other private details for good, use Redact PDF, which burns the boxes into the page.",
    },
    {
      type: "tip",
      text: "Everything you add stays movable until you save: use Select to move, resize or delete items, and Undo to step back. After saving, the additions become part of the page, so keep your original file.",
    },
    { type: "h2", text: "Compatible and private" },
    {
      type: "p",
      text: "The saved PDF opens in Adobe Acrobat, browsers and phone PDF apps. Editing happens on your device, so the document is never uploaded. The Text tool currently supports English letters, numbers and common symbols.",
    },
  ],
  "/sign-pdf": [
    { type: "h2", text: "Three ways to create your signature" },
    {
      type: "list",
      items: [
        "Draw it with your mouse, trackpad or finger on a phone.",
        "Type your name and pick a handwriting-style font.",
        "Upload a photo of your signature on paper. For the cleanest result, first run the photo through Signature Resize to remove the background.",
      ],
    },
    { type: "h2", text: "Placing it correctly" },
    {
      type: "p",
      text: "Tap where the signature should go, then drag the corner to make it the right size for the line. Zoom in on a phone for precise placement. If a document needs signing on several pages, such as every page of a rental agreement, create the signature once and tap each page. Use the Date and Text tools to add the date, your name or your place next to the signature.",
    },
    { type: "h2", text: "Electronic signature or digital signature?" },
    {
      type: "p",
      text: "This tool adds an image of your signature, an electronic signature, which is accepted for many everyday documents such as offer letters, consent forms, internal approvals and declarations. Some documents legally require a certified digital signature, for example a Digital Signature Certificate (DSC) in India for certain government and company filings. If you are unsure, check with whoever will receive the document.",
    },
    {
      type: "tip",
      text: "Sign with a dark pen on plain white paper and photograph it in daylight. A clean, high-contrast signature looks far more natural on a document than a faint or shadowed one.",
    },
    { type: "h2", text: "Your signature stays with you" },
    {
      type: "p",
      text: "The PDF and your signature are processed in your browser and never uploaded, so there is no copy of your signature on anyone's server.",
    },
  ],
  "/fill-pdf-form": [
    { type: "h2", text: "Fillable and non-fillable PDFs" },
    {
      type: "p",
      text: "A fillable PDF has form fields built in by whoever made it: text boxes, tick boxes, drop-down lists and option buttons. Banks, colleges, insurers and government offices often publish forms like this. Fill PDF Form finds those fields, highlights them on the page and lets you type straight into them. If your PDF has no fields, the tool says so and you can use Edit PDF instead to type anywhere on the page.",
    },
    { type: "h2", text: "Locking your answers" },
    {
      type: "p",
      text: "Tick Lock the answers before downloading to turn the filled fields into normal page text. Nobody can change the answers afterwards, and the form looks the same in every PDF reader, including ones that display fields oddly. It is a good choice before submitting or emailing a form. Leave it unticked if you want to edit the answers again later.",
    },
    { type: "h2", text: "Tips" },
    {
      type: "list",
      items: [
        "PDF form fields use a standard font that supports English letters, numbers and common symbols. Write Rs. instead of the rupee sign; the tool warns you before saving if something can't be shown.",
        "Need to sign the form too? Download it, then add your signature with Sign PDF.",
        "Dates are usually expected in the format printed on the form, often DD/MM/YYYY in India.",
        "Check every page before downloading: some forms continue fields onto a second page.",
      ],
    },
    { type: "h2", text: "Private" },
    {
      type: "p",
      text: "Forms often ask for your address, phone number, PAN or bank details. Everything you type stays in your browser, and the filled PDF is created on your device.",
    },
  ],
  "/pdf-to-image": [
    { type: "h2", text: "Why turn a PDF into images" },
    {
      type: "p",
      text: "Some upload forms accept only JPG or PNG, messaging apps show images more conveniently than PDFs, and slides or posters are easier to share as pictures. PDF to Image renders each page you choose into an image file, either one image per page or all of them together in a ZIP.",
    },
    { type: "h2", text: "JPG or PNG, and which resolution" },
    {
      type: "list",
      items: [
        "JPG: small files, ideal for pages with photos and for upload forms with size limits.",
        "PNG: perfectly sharp text and lines, ideal for documents, diagrams and screenshots, but larger files.",
        "72 DPI: viewing on screen and quick sharing.",
        "150 DPI: the best all-round choice for forms and messages.",
        "300 DPI: printing, or when small text must stay readable after zooming.",
      ],
    },
    {
      type: "tip",
      text: "If a form needs an image under a size limit such as 200 KB, convert at 150 DPI as JPG, then use Compress Image with Target size to fine-tune it.",
    },
    { type: "h2", text: "Choosing pages" },
    {
      type: "p",
      text: "Click pages to select or deselect them, or type a range like 1-3, 5. Up to 100 pages can be converted at a time; for longer documents, convert in batches. Password-protected PDFs need to be unlocked first with Unlock PDF. Everything is rendered on your device, so the document is never uploaded.",
    },
  ],
  "/organize-pdf": [
    { type: "h2", text: "Rearrange a PDF visually" },
    {
      type: "p",
      text: "Organize PDF shows every page as a thumbnail so you can see exactly what you're changing. Drag pages into a new order, remove pages you don't need and turn sideways scans the right way up, then save it all as a new file. It is the quickest fix for scanned documents that came out in the wrong order, reports with a blank page in the middle, or a merged file that needs tidying.",
    },
    { type: "h2", text: "Nothing is lost in quality" },
    {
      type: "p",
      text: "Pages are copied exactly as they are. Text stays selectable, images are not recompressed and the file looks identical apart from the changes you made. Removed pages stay visible and greyed out until you save, so a page deleted by mistake can be brought back with one tap, or you can press Reset to start again.",
    },
    { type: "h2", text: "Common tasks" },
    {
      type: "list",
      items: [
        "Scanned the back of each sheet before the front? Drag the pages into order, or use the arrows under each thumbnail on a phone.",
        "Remove the blank pages a duplex scanner adds.",
        "Move an annexure or certificate to the end of an application.",
        "Combine several files with Merge PDF first, then arrange all their pages here.",
        "Only need a few pages as a separate file? Split PDF's Extract pages mode is faster.",
      ],
    },
    {
      type: "tip",
      text: "Dragging works best with a mouse. On a phone, use the left and right arrows under each page for precise moves.",
    },
    {
      type: "p",
      text: "Everything happens in your browser, so the document never leaves your device.",
    },
  ],
  "/split-pdf": [
    { type: "h2", text: "Three ways to split" },
    {
      type: "list",
      items: [
        "Extract pages: pick the pages you need, such as 1, 4 and 7-9, and get them as one new PDF. Ideal when a form asks for just your mark sheet from a longer file.",
        "Split by ranges: type ranges like 1-3, 4-8, 9-12 and get one PDF for each range, for example to separate chapters or individual invoices.",
        "Every N pages: cut a document into equal parts, such as one PDF per page or one per two-page form.",
      ],
    },
    { type: "h2", text: "Why split a PDF" },
    {
      type: "p",
      text: "Upload portals often limit file size or ask for each document separately. Splitting lets you send only what is needed instead of a large combined scan, and smaller files are easier to email. It is also useful for sharing one section of a report without sending the whole thing, or for separating a batch scan of many receipts into individual files.",
    },
    { type: "h2", text: "Quality and limits" },
    {
      type: "p",
      text: "Pages are copied exactly, with text still selectable and images untouched. PDFs up to 100 MB work, with up to 300 new files per split; previews show the first 60 pages. When several files are created you can download each one or all of them together as a ZIP.",
    },
    {
      type: "tip",
      text: "Type ranges with commas between them and a dash inside each range: 1-3, 5, 8-10. Check the preview list before splitting to confirm the files you'll get.",
    },
    {
      type: "p",
      text: "Splitting runs on your own device. Your document is never uploaded.",
    },
  ],
  "/rotate-pdf": [
    { type: "h2", text: "Fix sideways and upside-down pages" },
    {
      type: "p",
      text: "Scanners and phone cameras often save pages sideways or upside down, especially landscape tables and certificates. Rotate PDF lets you turn single pages or the whole document and save the change permanently, so the file opens the right way up for everyone, on any device and in any PDF reader.",
    },
    { type: "h2", text: "How rotation works" },
    {
      type: "p",
      text: "A PDF page has an orientation setting that tells readers how to display it. Rotate PDF changes that setting in steps of 90 degrees. The text, images and fonts are untouched, nothing is recompressed, and selectable text stays selectable. That is why rotation is instant and lossless, even for large documents.",
    },
    { type: "h2", text: "Rotate or resize?" },
    {
      type: "list",
      items: [
        "The page content is sideways: rotate it here.",
        "The page reads correctly but is wide, and you need it on an upright A4 page: use Resize PDF with A4 and Portrait instead.",
        "Only some pages are wrong: rotate each one with the arrows under it.",
        "Every page is wrong: use All left or All right.",
      ],
    },
    {
      type: "tip",
      text: "To turn a page upside down (180°), tap it twice, then save.",
    },
    {
      type: "p",
      text: "Password-protected PDFs must be unlocked first with Unlock PDF. Rotation happens in your browser and the document never leaves your device.",
    },
  ],
  "/crop-pdf": [
    { type: "h2", text: "Trim margins or cut to an area" },
    {
      type: "p",
      text: "Crop PDF changes the visible area of pages. Use Fit to content to remove wide white margins automatically, which makes documents easier to read on a phone, or drag a box to keep just one part of a page, such as a single receipt from a scanned sheet or a chart from a report.",
    },
    { type: "h2", text: "Hidden, not deleted" },
    {
      type: "p",
      text: "Cropping works by setting each page's visible box. Every PDF reader shows only the cropped area, but the content outside it is still inside the file, which is why cropping is lossless and why it doesn't usually make the file smaller. Never rely on cropping to remove private details: anyone with a PDF editor can reveal them. Use Redact PDF for that.",
    },
    { type: "h2", text: "Pages to crop" },
    {
      type: "list",
      items: [
        "All pages: the same box is applied to every page, ideal for scanned books or slides with the same layout.",
        "This page: crop only the page you're viewing.",
        "Choose pages: type pages such as 1-3, 5 to crop just those.",
      ],
    },
    {
      type: "tip",
      text: "Want a smaller file after cropping? Run the cropped PDF through Compress PDF. Want a page cut to a standard size like A4? Use Resize PDF instead.",
    },
    {
      type: "p",
      text: "Cropping runs on your device; the document is never uploaded.",
    },
  ],
  "/resize-pdf": [
    { type: "h2", text: "Change the paper size of a PDF" },
    {
      type: "p",
      text: "Resize PDF changes the page size of a document to A4, Letter, A3, A5, Legal or a custom size. It is useful when a portal insists on A4, when a US Letter document needs printing in India, or when a scan came out in an odd size. Each page's content is scaled to fit the new size, centred, and never stretched out of shape.",
    },
    { type: "h2", text: "What happens to the content" },
    {
      type: "p",
      text: "Pages are scaled as vector content rather than turned into images, so text stays sharp and selectable. If the new page shape differs from the old one, white space is added at the sides or the top and bottom. Portrait pages stay portrait and landscape pages stay landscape unless you choose an orientation, and you can add a margin if the printer cuts off edges.",
    },
    { type: "h2", text: "Which size?" },
    {
      type: "list",
      items: [
        "A4 (210 × 297 mm): the standard in India and most of the world, and what most portals and printers expect.",
        "Letter (8.5 × 11 in): the standard in the US and Canada.",
        "A3: posters, drawings and large tables.",
        "Custom: when a form specifies exact dimensions.",
      ],
    },
    {
      type: "tip",
      text: "Clickable links, comments and form fields aren't carried over to the resized pages. Fill and sign forms first, then resize if you need to.",
    },
    {
      type: "p",
      text: "Resizing happens in your browser; the PDF never leaves your device.",
    },
  ],
  "/watermark-pdf": [
    { type: "h2", text: "Why add a watermark" },
    {
      type: "p",
      text: "A watermark marks a document's status or limits how it can be reused. DRAFT tells readers a document isn't final, CONFIDENTIAL reminds them it shouldn't be forwarded, and a line like \"Copy for passport application only\" across an ID proof makes it much harder for anyone to misuse the copy for something else. That last use is one of the most practical: many people watermark copies of their Aadhaar or PAN before sharing them.",
    },
    { type: "h2", text: "Choosing the style" },
    {
      type: "list",
      items: [
        "Centre: one large stamp across each page. Clear and tidy.",
        "Tiled: the text repeats across the whole page, which makes it much harder to crop or edit out.",
        "Diagonal or horizontal: diagonal is the classic look and crosses more of the content.",
        "Opacity: the default of 25% keeps the content readable. Go higher for a stronger mark.",
        "Pages: watermark all pages or only the ones you choose.",
      ],
    },
    {
      type: "tip",
      text: "For an ID copy, write the purpose and date, for example \"For SBI KYC only – 27/12/2026\", and choose Tiled so the text runs across the number and photo.",
    },
    { type: "h2", text: "Good to know" },
    {
      type: "p",
      text: "The watermark is drawn into the pages, so it can't simply be switched off later; keep your original file. It stays upright and centred even on rotated pages. The text currently supports English letters, numbers and common symbols. Everything is done in your browser, so the document is never uploaded.",
    },
  ],
  "/add-page-numbers": [
    { type: "h2", text: "Number pages the way reports require" },
    {
      type: "p",
      text: "Project reports, theses, assignments, tenders and legal documents usually need page numbers, often with the cover page left unnumbered. When a document has been merged from several files, or you only have the PDF, you can't go back to Word to add them. Add Page Numbers puts numbers straight onto the PDF pages in the position and style you choose.",
    },
    { type: "h2", text: "Options" },
    {
      type: "list",
      items: [
        "Position: any corner, or the centre of the top or bottom edge. Bottom centre is the most common for reports.",
        "Style: 1, Page 1, 1 / 10 or Page 1 of 10.",
        "Size: small, medium or large; numbers scale with the page, so they look right on A3 too.",
        "Pages: number all pages, skip the cover page, or choose a range such as 3-40.",
        "First number: start from any number, for example 25 when this file continues a longer document.",
      ],
    },
    { type: "h2", text: "Common setups" },
    {
      type: "p",
      text: "Cover unnumbered and content starting at 1: choose Skip first page. Cover counted but not printed, so page 2 shows 2: Skip first page with First number set to 2. Cover, certificate and index unnumbered: Choose pages from the first chapter page to the end. The line under the options confirms which number the first and last pages will show before you save.",
    },
    {
      type: "tip",
      text: "Numbers are placed as you see the page, so they appear upright in the chosen corner on landscape and rotated pages as well.",
    },
    {
      type: "p",
      text: "The numbers are added in your browser and become part of the pages. Keep your original file if you might need an un-numbered copy.",
    },
  ],
  "/extract-images": [
    { type: "h2", text: "Get every picture out of a PDF" },
    {
      type: "p",
      text: "Extract Images finds the photos, logos, diagrams and scanned pictures embedded in a PDF and saves each one as its own file, at the size it is stored in the document. That is much better than taking screenshots, which lose quality and take a long time when there are many pictures. Download images one by one, or all of them together as a ZIP.",
    },
    { type: "h2", text: "PNG or JPG" },
    {
      type: "list",
      items: [
        "PNG keeps the image exactly, including transparent backgrounds, which matters for logos and icons.",
        "JPG makes much smaller files and suits photos, but has no transparency (transparent areas become white).",
      ],
    },
    { type: "h2", text: "What counts as an image" },
    {
      type: "p",
      text: "Only pictures embedded in the PDF are extracted. Text, tables and charts drawn with lines and shapes aren't pictures, so they aren't included. To save a whole page as a picture, including its text, use PDF to Image instead. A scanned PDF usually contains one large image per page, so extracting from it gives you each scanned page as a picture.",
    },
    {
      type: "tip",
      text: "A logo printed on every page is the same image, so it's listed once. Tiny images such as bullets and icons under 40 pixels are skipped by default; choose Include tiny images if you need them.",
    },
    {
      type: "p",
      text: "Only reuse images you have the right to use. Extraction happens in your browser, and the PDF never leaves your device.",
    },
  ],
  "/protect-pdf": [
    { type: "h2", text: "When to password-protect a PDF" },
    {
      type: "p",
      text: "Email is not a private channel: messages are forwarded, stored on servers and opened on shared computers. Adding a password to a PDF before sending a salary slip, bank statement, ID copy, medical report or contract means only someone who knows the password can open it. Send the password separately, for example by SMS or a phone call, never in the same email.",
    },
    { type: "h2", text: "How strong is it?" },
    {
      type: "p",
      text: "Protect PDF encrypts the file with AES-256, the strongest standard PDF encryption, supported by Adobe Acrobat, browsers and phone PDF apps. Without the password the content can't be read. The real weak point is the password itself, so use at least 8–10 characters mixing words and numbers, and avoid obvious choices like your name or date of birth.",
    },
    { type: "h2", text: "Optional restrictions" },
    {
      type: "list",
      items: [
        "Block printing: most readers won't print the document.",
        "Block copying: text can't be selected and copied.",
        "Block editing: changes are refused by most PDF editors.",
      ],
    },
    {
      type: "p",
      text: "These restrictions are respected by mainstream apps but some tools ignore them, so rely on the open password for real protection.",
    },
    {
      type: "tip",
      text: "There is no way to recover a forgotten password: we never see or store it. Keep the original file or write the password down somewhere safe.",
    },
    {
      type: "p",
      text: "Encryption happens in your browser; neither the file nor the password is sent anywhere.",
    },
  ],
  "/unlock-pdf": [
    { type: "h2", text: "Stop typing the same password" },
    {
      type: "p",
      text: "Banks, credit card companies, mutual funds and UIDAI send PDFs that ask for a password every time you open them. That is sensible for email, but tiresome when you need to upload the file to a portal that rejects protected PDFs, merge it with other documents, or print it. Unlock PDF removes a password you know, so the copy opens directly from then on.",
    },
    { type: "h2", text: "Finding the password" },
    {
      type: "list",
      items: [
        "Bank statements: the rule is usually given in the email the statement came with, often a mix of your name, date of birth or customer ID.",
        "e-Aadhaar: the first 4 letters of your name in capitals followed by your year of birth.",
        "Credit card and insurance documents: check the email or the sender's website.",
      ],
    },
    { type: "h2", text: "Restrictions without a password" },
    {
      type: "p",
      text: "Some PDFs open freely but block printing, copying or editing. Drop such a file in and those restrictions are removed without needing any password. The content itself is untouched: text, images and layout stay exactly the same.",
    },
    {
      type: "tip",
      text: "This is not a password cracker. If a PDF asks for a password to open and you don't know it, you need to get it from whoever sent the file. Only unlock documents you own or are allowed to use.",
    },
    {
      type: "p",
      text: "The file and password are processed only in your browser.",
    },
  ],
  "/repair-pdf": [
    { type: "h2", text: "Why PDFs get damaged" },
    {
      type: "p",
      text: "Most damaged PDFs have perfectly good pages with a broken internal index. That happens when a download is interrupted, an email attachment is cut off, a file is saved by a buggy app, or a USB drive is removed too early. Apps and upload forms then report the file as damaged or refuse it, even though the content is still there.",
    },
    { type: "h2", text: "How the repair works" },
    {
      type: "list",
      items: [
        "First the file's structure is rebuilt, keeping text, images and fonts as they were.",
        "If the file was cut off, every page that is still complete is recovered into a new PDF.",
        "As a last resort, pages that can still be displayed are rebuilt as images, so you at least get readable pages.",
      ],
    },
    {
      type: "p",
      text: "The result screen tells you which method worked and how many pages were recovered. Open the repaired copy and check it before deleting the original.",
    },
    { type: "h2", text: "When repair can't help" },
    {
      type: "p",
      text: "If most of a file is missing, for example a download that stopped at 10%, there is nothing left to recover; download it again from the original source if you can. If an upload form still rejects the repaired file, it may have a different rule such as a size limit or no passwords: try Compress PDF or Unlock PDF.",
    },
    {
      type: "tip",
      text: "A repaired copy also helps with fussy upload portals that reject PDFs saved by unusual apps.",
    },
    {
      type: "p",
      text: "Repair happens in your browser; the file never leaves your device.",
    },
  ],
  "/redact-pdf": [
    { type: "h2", text: "Real redaction, not just a black box" },
    {
      type: "p",
      text: "Drawing a black rectangle in most PDF editors only covers text visually; the words are still in the file and can be copied, searched or revealed by moving the box. Redact PDF removes the content. Every page with a box is redrawn as an image with the black boxes burned in, so the text and pictures underneath are no longer in the new file.",
    },
    { type: "h2", text: "What people redact" },
    {
      type: "list",
      items: [
        "The first 8 digits of an Aadhaar number, leaving the last 4 visible, as many offices accept.",
        "Account numbers and balances on a bank statement shared as address proof.",
        "Salary figures on an offer letter shared with a landlord.",
        "Phone numbers, addresses and signatures in documents posted online.",
      ],
    },
    { type: "h2", text: "What changes in the file" },
    {
      type: "p",
      text: "Pages without boxes are kept exactly as they are, with selectable text. Pages with boxes become images, so their text can no longer be selected or searched. The rest of each redacted page stays readable. Always open the new PDF and check every page before sharing it.",
    },
    {
      type: "tip",
      text: "White-out in Edit PDF and cropping only hide content. For anything private, use Redact PDF.",
    },
    {
      type: "p",
      text: "Redaction runs in your browser, so the sensitive details you are removing are never uploaded anywhere.",
    },
  ],
  "/ocr-pdf": [
    { type: "h2", text: "Make scans searchable" },
    {
      type: "p",
      text: "A scanned PDF is a set of pictures of pages, so you can't search it, select text or copy a paragraph. OCR (optical character recognition) reads the words in each picture and adds an invisible text layer exactly over them. The pages look the same as before, but now Ctrl+F finds words, you can select and copy text, and screen readers can read the document aloud.",
    },
    { type: "h2", text: "Languages" },
    {
      type: "p",
      text: "OCR PDF reads English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali and Gujarati. Choose up to three at once for documents that mix languages, such as an English form with Hindi names. The language data is downloaded once, the first time you use a language, and then the recognition itself runs on your device.",
    },
    { type: "h2", text: "Getting accurate results" },
    {
      type: "list",
      items: [
        "Scan or photograph pages flat, straight and in good light.",
        "Use Scan to PDF to straighten and clean phone photos before running OCR.",
        "Clear printed text is read very accurately; handwriting and faint photocopies produce more mistakes.",
        "Check names, numbers and dates, because a misread digit can matter.",
      ],
    },
    {
      type: "tip",
      text: "Only need the text, not a searchable PDF? PDF to Text shows the recognised text so you can copy it or save it as a .txt file.",
    },
    {
      type: "p",
      text: "The pages themselves aren't changed or recompressed; the file only grows a little because of the added text layer.",
    },
  ],
  "/grayscale-pdf": [
    { type: "h2", text: "When black and white is better" },
    {
      type: "p",
      text: "Some offices and portals ask for black-and-white documents, colour printing costs several times more than black, and faded or yellowed scans are often easier to read once the colour is removed. Grayscale PDF converts every page to shades of grey, or to crisp black text on white with High contrast.",
    },
    { type: "h2", text: "Grayscale or High contrast?" },
    {
      type: "list",
      items: [
        "Grayscale keeps every shade, so photos, charts and stamps look natural in grey.",
        "High contrast turns the paper white and the text dark. It is excellent for faded, yellowed or shadowed scans, but photos lose detail.",
        "High quality keeps more detail for printing; Standard gives smaller files.",
      ],
    },
    { type: "h2", text: "What happens to the text" },
    {
      type: "p",
      text: "Each page is redrawn as a grey image, so text can no longer be selected or searched. If you need the text later, run the converted file through OCR PDF. Scanned and photo-heavy PDFs usually get smaller after conversion, while short typed documents can get slightly larger because their text becomes an image.",
    },
    {
      type: "tip",
      text: "Printing a colour document on a black-and-white printer? Converting first gives you a preview of exactly how it will look, so pale colours that would disappear can be spotted beforehand.",
    },
    {
      type: "p",
      text: "Conversion happens in your browser; the PDF never leaves your device.",
    },
  ],
  "/pdf-to-text": [
    { type: "h2", text: "Copy text out of any PDF" },
    {
      type: "p",
      text: "PDF to Text pulls all the readable text out of a PDF and shows it page by page, ready to copy or save as a .txt file. It is handy for quoting from a report, reusing the text of a notice, pasting statement details into a spreadsheet, or feeding a document into another app.",
    },
    { type: "h2", text: "Scanned PDFs" },
    {
      type: "p",
      text: "If the PDF is a scan, its pages are pictures and there is no text to pull out. The tool detects this and offers OCR, which reads the words from the page images on your device, in English or one of eight Indian languages. Check names and numbers in OCR text carefully.",
    },
    { type: "h2", text: "What to expect" },
    {
      type: "list",
      items: [
        "Lines and paragraphs are kept; fonts, colours and images are not.",
        "Tables and two-column layouts may come out in a different reading order.",
        "Choose pages such as 1-3, 5 to get only part of a document, and turn page numbers on or off.",
        "Password-protected PDFs work if you type the password; it's used only in your browser.",
      ],
    },
    {
      type: "tip",
      text: "Need headings, lists and tables kept? Use PDF to Word for an editable document, or PDF to Markdown for notes and AI tools. Need a statement's transactions in columns? Use Bank Statement PDF to Excel.",
    },
    {
      type: "p",
      text: "The text is read on your device, so statements and personal documents are never uploaded.",
    },
  ],
  "/pdf-to-markdown": [
    { type: "h2", text: "What Markdown is good for" },
    {
      type: "p",
      text: "Markdown is plain text with simple marks for structure: # for headings, - for bullet points, ** for bold and | for tables. It opens in any text editor and renders nicely in GitHub, Notion, Obsidian, documentation sites and AI chat tools. Converting a PDF to Markdown gives you its content in a light, editable form that keeps the structure, which is ideal for notes, documentation and pasting into ChatGPT or Claude.",
    },
    { type: "h2", text: "What the converter keeps" },
    {
      type: "list",
      items: [
        "Headings at three levels, based on text size and boldness.",
        "Bold and italic text.",
        "Bullet and numbered lists, including nested sub-points.",
        "Tables, including cells that wrap over two lines.",
        "Web and email links.",
        "Reading order on two-column pages and pages with a sidebar.",
      ],
    },
    {
      type: "p",
      text: "Repeated headers, footers and page numbers are removed by default, so they don't interrupt the text. Turn on page breaks if you want a separator between pages.",
    },
    {
      type: "tip",
      text: "Preparing a document for an AI assistant? Markdown keeps headings and tables, so the assistant understands the structure better than with plain copied text, and uses fewer words than the full PDF.",
    },
    {
      type: "p",
      text: "Scanned PDFs can be read with the built-in OCR, giving plain paragraphs. Conversion runs in your browser, and the preview never runs anything from inside the PDF.",
    },
  ],
  "/summarize-pdf": [
    { type: "h2", text: "Get the gist of a long document" },
    {
      type: "p",
      text: "Circulars, research papers, policy documents and long reports take time to read. AI Summarizer gives you the key points or a short summary in seconds, so you can decide whether the full document needs your attention and find the parts that matter.",
    },
    { type: "h2", text: "On-device first" },
    {
      type: "p",
      text: "Recent versions of Chrome and Edge on capable computers include built-in AI. When it's available, the summary is made on your own device and nothing leaves it. If your browser can't summarise, for example on most phones, you can choose to use the optional cloud AI instead; only then is the document's text, never the file itself, sent to be summarised, and it is not stored.",
    },
    { type: "h2", text: "Using summaries well" },
    {
      type: "list",
      items: [
        "Key points suit reports and notices; Short summary suits articles and papers.",
        "AI can miss details or get things wrong, so always check important facts, figures and dates in the original.",
        "Very long documents are summarised from their first part; on-device mode reads much more text than cloud mode.",
        "Scanned PDFs contain pictures of text, so run them through OCR PDF first.",
      ],
    },
    {
      type: "tip",
      text: "For a document you'll discuss with an AI chat assistant, convert it with PDF to Markdown first: the assistant then sees the headings and tables as well as the text.",
    },
  ],
  "/image-to-pdf": [
    { type: "h2", text: "Turn photos into one tidy PDF" },
    {
      type: "p",
      text: "Image to PDF combines JPG, PNG and WebP images into a single PDF, one image per page, in the order you choose. It is the quickest way to send several photos of documents as one file, submit receipts for reimbursement, turn screenshots into a shareable document, or upload certificates to a portal that accepts only PDF.",
    },
    { type: "h2", text: "Page size and layout" },
    {
      type: "list",
      items: [
        "A4 or Letter: best if the PDF will be printed or the portal expects standard pages. Each image is fitted onto the page without stretching.",
        "Fit to image: each page is exactly the size of its image, with no extra white space.",
        "Orientation Auto: wide images get landscape pages and tall images get portrait pages, so every image appears as large as possible.",
        "Margin: add a small border if a printer cuts off the edges.",
      ],
    },
    { type: "h2", text: "Quality" },
    {
      type: "p",
      text: "JPG and PNG images are placed into the PDF unchanged, so there is no quality loss. WebP images and rotated phone photos are converted to high-quality JPG first, because PDF doesn't support WebP and phone rotation is stored separately from the picture. Up to 50 images of up to 25 MB each fit in one PDF.",
    },
    {
      type: "tip",
      text: "Photographed paper documents? Scan to PDF straightens the pages, removes shadows and makes the paper white, giving a far cleaner result than raw photos. If the PDF is too large for an upload form, run it through Compress PDF.",
    },
    {
      type: "p",
      text: "The PDF is built in your browser, so your photos are never uploaded.",
    },
  ],
  "/scan-to-pdf": [
    { type: "h2", text: "A scanner in your browser" },
    {
      type: "p",
      text: "Scan to PDF turns phone photos of paper documents into clean pages that look like they came out of a scanner. It finds the edges of the page, straightens a tilted or angled photo into a flat rectangle, evens out shadows and uneven light, and turns slightly yellow paper white. No app to install and no account: it works in your phone's browser, and on a phone the Take a photo button opens the camera directly.",
    },
    { type: "h2", text: "Choosing a look" },
    {
      type: "list",
      items: [
        "Auto colour: white paper with colours kept, ideal for certificates, stamps, signatures and ID cards.",
        "Grey: shades of grey, a good middle ground for mixed documents.",
        "Black & white: crisp black text on white, like a photocopy, with the smallest files. Best for typed and handwritten text.",
        "Original: no clean-up, just straightened.",
      ],
    },
    { type: "h2", text: "Tips for a perfect scan" },
    {
      type: "list",
      items: [
        "Place the page on a darker surface, such as a table or a book cover, so its edges stand out and are found automatically.",
        "Use even daylight and avoid casting your own shadow over the page.",
        "Fit the whole page in the photo; a small tilt is fine.",
        "If the corners are off, drag them to the corners of the page, or use the arrow keys on a computer.",
      ],
    },
    {
      type: "tip",
      text: "Need the scanned text to be searchable or copyable? Open the finished PDF in OCR PDF. Need it under a size limit? Choose Black & white or use Compress PDF.",
    },
    {
      type: "p",
      text: "Up to 30 pages per PDF, in A4 or Letter size. Everything happens on your device, so ID cards, mark sheets and personal papers are never uploaded.",
    },
  ],
  "/id-card-print": [
    { type: "h2", text: "Both sides on one page, at real size" },
    {
      type: "p",
      text: "Offices, banks, landlords and SIM card shops often ask for a photocopy of both sides of your Aadhaar, PAN, voter ID or driving licence. ID Card Print places the front and back side by side or one above the other on a single A4 page at the standard card size of 85.6 × 54 mm, ready to print or share as a PDF or JPG.",
    },
    { type: "h2", text: "From a photo or from e-Aadhaar" },
    {
      type: "p",
      text: "Add photos of the front and back of the card, or open your e-Aadhaar PDF directly; its password is the first 4 letters of your name in capitals followed by your year of birth, and it is used only in your browser. Drag the box over each side, then rotate or straighten it if the photo was taken at an angle.",
    },
    { type: "h2", text: "Safer copies" },
    {
      type: "list",
      items: [
        "Cover part of the card hides the first 8 digits of your Aadhaar number, leaving the last 4 visible, which many places accept.",
        "Make several copies on one sheet if you need extras.",
        "Choose the vertical layout for cards printed upright, such as some college IDs.",
      ],
    },
    {
      type: "tip",
      text: "When printing, choose 100% or Actual size in the print dialog, not Fit to page, so the card prints at its real size.",
    },
    {
      type: "p",
      text: "Identity documents are exactly the kind of file you shouldn't upload to unknown websites. Here the photos and PDF are processed on your device and never leave it.",
    },
  ],
  "/passport-photo": [
    { type: "h2", text: "Passport, visa and form photos" },
    {
      type: "p",
      text: "Passport Photo Maker crops a photo to the size an application needs and gives you either a single photo for online forms or a print sheet with several copies. Choose Passport size (3.5 × 4.5 cm), US visa, Stamp size, or Online form to set exact pixel dimensions and a maximum file size in KB, as exam, job and university portals require.",
    },
    { type: "h2", text: "Taking a good photo" },
    {
      type: "list",
      items: [
        "Stand facing the camera in front of a plain white or light-coloured wall.",
        "Use daylight from a window in front of you, not behind you, to avoid shadows.",
        "Keep a neutral expression, eyes open and looking at the camera; remove sunglasses.",
        "Ask someone else to take the photo from about 1–1.5 metres away, at eye level.",
      ],
    },
    { type: "h2", text: "Online forms with size limits" },
    {
      type: "p",
      text: "Many forms state rules like \"200 × 230 pixels, maximum 50 KB\". Choose Online form, type the width and height, enter the KB limit, position your face in the oval and download. The photo keeps the exact pixel size and the quality is adjusted to stay under the limit.",
    },
    {
      type: "tip",
      text: "Always check the form's own instructions: sizes, background colour and face size vary between passports, visas and exams. The background is not removed automatically, so a plain wall matters.",
    },
    {
      type: "p",
      text: "For prints, download the sheet and print at 100% or Actual size, or take the 4 × 6 in JPG to any photo studio. Your photo is processed on your device and never uploaded.",
    },
  ],
  "/signature-resize": [
    { type: "h2", text: "A clean signature for forms and documents" },
    {
      type: "p",
      text: "Exam and job portals usually ask for a scanned signature with exact dimensions and a small file size, such as 140 × 60 pixels under 20 KB. A phone photo of a signature has grey paper, shadows and uneven light. Signature Resize keeps only the ink, removes the background and shadows, and saves the signature at the size and KB limit you need.",
    },
    { type: "h2", text: "How the clean-up works" },
    {
      type: "p",
      text: "Each part of the signature is compared with the paper around it, so shadows and uneven lighting are ignored and only the ink strokes are kept. Adjust Ink detection until the strokes look clean, neither broken nor blotchy, and choose black or blue ink colour.",
    },
    { type: "h2", text: "Which file to download" },
    {
      type: "list",
      items: [
        "JPG with size limit: for application forms that state pixel dimensions and a maximum KB.",
        "Transparent PNG: to place on documents without a white box around it, for example with Sign PDF or in Word.",
      ],
    },
    {
      type: "tip",
      text: "Sign on plain white paper with a dark pen, slightly larger than usual, and photograph it straight on in daylight. A clear original gives a far crisper result than shrinking a faint signature.",
    },
    {
      type: "p",
      text: "Your signature is processed in your browser and never uploaded, which matters for something as personal as a signature.",
    },
  ],
  "/crop-image": [
    { type: "h2", text: "Crop to the shape you need" },
    {
      type: "p",
      text: "Crop Image trims photos to a free shape or a fixed ratio: Square for profile pictures, 16:9 for videos and presentations, Story for Instagram and WhatsApp status, or a custom ratio. You can rotate or straighten the image as you crop, which is handy for documents photographed at a slight angle.",
    },
    { type: "h2", text: "Quality" },
    {
      type: "p",
      text: "The cropped area keeps the original pixels, so there is no loss of sharpness. Only very large images, over about 11 megapixels, are reduced slightly so that phones can handle them. Save as JPG for photos, or PNG or WebP to keep transparent areas.",
    },
    { type: "h2", text: "Common uses" },
    {
      type: "list",
      items: [
        "Cut a single document out of a photo with a busy background.",
        "Make a square profile photo for LinkedIn, WhatsApp or a college portal.",
        "Trim screenshots before sharing them.",
        "Prepare an image at the exact ratio a website asks for.",
      ],
    },
    {
      type: "tip",
      text: "Need an exact pixel size such as 600 × 600? Crop to the right shape first (1:1), then use Resize Image to set the pixels. For passport photos, Passport Photo Maker does both in one step.",
    },
    {
      type: "p",
      text: "Images are cropped in your browser and never uploaded.",
    },
  ],
  "/image-to-text": [
    { type: "h2", text: "Copy text from photos and screenshots" },
    {
      type: "p",
      text: "Image to Text uses OCR (optical character recognition) to read the words in photos, screenshots and scans, so you can copy them instead of retyping. Use it for a notice photographed on a noticeboard, text in a screenshot, a page of a book, a visiting card or an old printed document.",
    },
    { type: "h2", text: "Languages" },
    {
      type: "p",
      text: "It reads English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali and Gujarati, and you can choose up to three languages at once for mixed text. The OCR engine runs on your device; only its language data is downloaded once, the first time you use a language.",
    },
    { type: "h2", text: "Accuracy tips" },
    {
      type: "list",
      items: [
        "Photograph text straight on, in good light, and close enough to fill the frame.",
        "Crop away everything except the text first with Crop Image.",
        "Printed text is read very accurately; handwriting, stylised fonts and blurry photos produce more mistakes.",
        "Always check names, numbers and dates in the result.",
      ],
    },
    {
      type: "tip",
      text: "Text inside a scanned PDF? PDF to Text offers OCR for every page, and OCR PDF makes the PDF itself searchable.",
    },
    {
      type: "p",
      text: "Your images are processed on your device and never uploaded.",
    },
  ],
  "/convert-image": [
    { type: "h2", text: "JPG, PNG and WebP explained" },
    {
      type: "list",
      items: [
        "JPG: the universal photo format. Small files and accepted everywhere, but no transparency, and it loses a little detail each time it is saved.",
        "PNG: lossless, perfect for screenshots, logos and images with text or transparent backgrounds. Files are larger.",
        "WebP: a modern format used by many websites. Smaller than JPG at similar quality and supports transparency, but some apps and older portals don't accept it.",
      ],
    },
    { type: "h2", text: "Common conversions" },
    {
      type: "p",
      text: "WebP to JPG is the most frequent: images saved from websites are often WebP, and many application forms, editors and phones refuse them. PNG to JPG makes large screenshots much smaller for sharing. JPG to PNG is useful before editing a picture several times, so quality isn't lost at each save. You can convert many images at once and download them all as a ZIP.",
    },
    { type: "h2", text: "Transparency and quality" },
    {
      type: "p",
      text: "PNG and WebP keep transparent areas. JPG can't, so transparent parts are filled with a background colour you choose, white by default. Converting to PNG is lossless; JPG and WebP use compression at a default quality of 90, where the difference is very hard to see.",
    },
    {
      type: "tip",
      text: "Need the converted image under a size limit for a form? Use Compress Image afterwards with Target size.",
    },
    {
      type: "p",
      text: "Conversion happens in your browser; your images are never uploaded.",
    },
  ],
  "/compress-image": [
    { type: "h2", text: "Hit exact KB limits for forms" },
    {
      type: "p",
      text: "Government, exam and job portals often ask for photos and documents under strict limits like 20 KB, 50 KB or 100 KB. Phone photos are usually 2–5 MB. Compress Image shrinks images to the limit you set while keeping them as clear as possible.",
    },
    { type: "h2", text: "How Target size works" },
    {
      type: "p",
      text: "Choose Target size and enter the limit. The tool searches for the highest quality that fits under it. If lowering quality alone isn't enough, it also reduces the pixel dimensions a little, keeping the shape of the image. For very small limits with large, detailed photos, it gives you the smallest version that is still recognisable and suggests trying a slightly bigger limit.",
    },
    { type: "h2", text: "JPG or WebP" },
    {
      type: "list",
      items: [
        "JPG is accepted by every website and is the safe choice for application forms.",
        "WebP makes smaller files and keeps transparent backgrounds, but some older portals reject it.",
        "Quality mode lets you set the quality yourself when there is no fixed limit, for example to shrink photos before emailing them.",
      ],
    },
    {
      type: "tip",
      text: "If a form also gives pixel dimensions, such as 200 × 230 for a photo, use Passport Photo Maker or Resize Image to set the size first, then compress. Signatures? Signature Resize sets pixels and KB together.",
    },
    {
      type: "p",
      text: "You can compress many images at once and download them as a ZIP. Compression runs in your browser, so your photos never leave your device.",
    },
  ],
  "/resize-image": [
    { type: "h2", text: "Change pixel dimensions" },
    {
      type: "p",
      text: "Resize Image changes the width and height of JPG, PNG and WebP images, either in pixels or as a percentage. Use it to meet a form's dimension rules, make photos smaller before sharing, prepare images for a website, or create thumbnails. Several images can be resized at once.",
    },
    { type: "h2", text: "Keeping the shape" },
    {
      type: "p",
      text: "With Keep aspect ratio on, each image is scaled to fit inside the width and height you enter, so it never looks stretched or squashed. To get an exact shape such as a square from a rectangular photo, crop it first with Crop Image, then resize.",
    },
    { type: "h2", text: "Pixels, KB and quality" },
    {
      type: "list",
      items: [
        "Smaller dimensions usually mean a smaller file, but saving as PNG or at very high quality can still produce large files.",
        "For photos, JPG or WebP at quality 75–85 gives a good balance of size and clarity.",
        "Enlarging an image makes it bigger but not sharper; start from the largest original you have.",
        "Need a maximum KB as well? Use Compress Image afterwards with Target size.",
      ],
    },
    {
      type: "tip",
      text: "Each image can be up to 30 MB, and you can resize up to 30 images at once. The before and after preview helps you check the result before downloading.",
    },
    {
      type: "p",
      text: "Resizing uses your device's processor in the browser; images are never uploaded.",
    },
  ],
  "/join-images": [
    { type: "h2", text: "Several photos, one image" },
    {
      type: "p",
      text: "Many forms have one upload box for a document that has two sides, such as the front and back of an Aadhaar card, a two-page certificate or a marksheet with a back page. Join Images combines 2 to 10 photos into a single picture: side by side, one below another, or in a grid, with optional spacing between them.",
    },
    { type: "h2", text: "Layouts" },
    {
      type: "list",
      items: [
        "One below another: best for the front and back of a card or two pages, and for tall phone screenshots.",
        "Side by side: best for wide cards or before-and-after comparisons.",
        "Grid of 2: for 3 to 10 photos, such as several receipts on one image.",
      ],
    },
    { type: "h2", text: "Sharp and within limits" },
    {
      type: "p",
      text: "Photos side by side are scaled to the same height and photos stacked vertically to the same width. They are only made smaller, never enlarged, so they stay sharp. If the form has a size limit, choose JPG and set Keep file size under, for example 100 KB; the tool lowers the quality, and only if needed the size, until the image fits.",
    },
    {
      type: "tip",
      text: "If the form accepts PDF, Image to PDF puts each photo on its own page instead, which is often clearer for multi-page documents.",
    },
    {
      type: "p",
      text: "Images are joined in your browser and never uploaded.",
    },
  ],
};
