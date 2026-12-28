// Guide articles. Each guide is plain data rendered by app/guides/[slug]/page.tsx.
// To add a guide: copy one object below, change the text, and it appears on
// /guides, in the sitemap, and on the matching tool page automatically.

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "steps"; items: string[] } // numbered list
  | { type: "list"; items: string[] } // bullet list
  | { type: "tip"; text: string }; // highlighted box

export type Guide = {
  slug: string; // URL: /guides/<slug>
  title: string;
  description: string; // for Google and the guide list
  tool: string; // href of the tool this guide is about
  toolName: string;
  published: string; // e.g. "2026-11-15"
  readMinutes: number;
  body: Block[];
};

export const GUIDES: Guide[] = [
  {
    slug: "convert-bank-statement-pdf-to-excel",
    title: "How to Convert a Bank Statement PDF to Excel (Free, No Upload)",
    description:
      "Turn your bank statement PDF into an Excel or CSV file for ITR, loan applications or budgeting, with a balance check on every row. Works for SBI, HDFC, ICICI and more.",
    tool: "/pdf-to-excel",
    toolName: "Bank Statement PDF to Excel",
    published: "2026-12-13",
    readMinutes: 7,
    body: [
      {
        type: "p",
        text: "Filing your income tax return, applying for a loan or tracking where your money goes is much easier with your transactions in a spreadsheet. Banks send statements as PDFs, and copying hundreds of rows by hand takes hours and invites mistakes. You can convert the PDF to Excel in under a minute instead.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Download your statement as a PDF from net banking or from the bank's email.",
          "Open Bank Statement PDF to Excel and add the PDF.",
          "If the statement has a password, type it in. It's usually explained in the email the statement came with.",
          "Check the summary: the number of transactions, the date range, total debits and credits, and the balance check.",
          "Download the Excel (.xlsx) file, or CSV if you want to import it into another app.",
        ],
      },
      { type: "h2", text: "What is the balance check?" },
      {
        type: "p",
        text: "For every transaction, the tool checks that the balance equals the previous balance minus the debit plus the credit. If every row passes, no transaction was missed or misread. If a row doesn't add up, it's highlighted so you can compare it with the PDF before you rely on the numbers.",
      },
      { type: "h2", text: "What you get in Excel" },
      {
        type: "list",
        items: [
          "One row per transaction with Date, Description (narration), Reference or cheque number, Debit, Credit and Balance.",
          "Dates and amounts are real Excel dates and numbers, so you can sort, filter and use SUM straight away.",
          "Narrations that wrap over two or three lines in the PDF are joined into one cell.",
        ],
      },
      {
        type: "tip",
        text: "To total your spending by category, add a column next to Description, type a category for each row (Food, Rent, EMI…) and use a PivotTable in Excel or Google Sheets.",
      },
      { type: "h2", text: "Is it safe for bank statements?" },
      {
        type: "p",
        text: "Yes. The statement is read inside your browser, so your transactions, account number and password are never uploaded. Many other converters send your statement to their servers. Scanned or photographed statements need OCR PDF first, and the result should be checked carefully.",
      },
      { type: "h2", text: "Which statements work best" },
      {
        type: "p",
        text: "Statements downloaded from net banking or attached to your bank's monthly email contain real text, and these convert most reliably. Scanned or photographed statements don't contain text, only pictures of it; run them through OCR PDF first and check the balance check carefully, because OCR can misread a 3 as an 8. Statements from credit cards, wallets and brokerages also work when they have a table with dates and amounts.",
      },
      { type: "h2", text: "Using the result for your ITR or a loan" },
      { type: "list", items: [
        "Total interest earned: filter the Description column for words like INT or Interest, then SUM the Credit column. Savings interest is reported under Income from Other Sources.",
        "Find large deposits a loan officer or tax notice might ask about: sort the Credit column from largest to smallest.",
        "Monthly spending: add a Month column with the formula =TEXT(A2,\"mmm yyyy\") and build a PivotTable that sums Debit by month.",
        "Rent and EMI checks: filter Description for the landlord's name or the lender, to show regular payments at a glance.",
      ] },
      { type: "h2", text: "If the balance check flags a row" },
      {
        type: "p",
        text: "A flagged row means its balance doesn't follow from the previous one. Common causes are a narration that spilled into an amount column, a page break in the middle of a transaction, or a scanned statement where OCR misread a digit. Find the highlighted row in the preview, compare it with the PDF, and correct the cell in Excel. If many rows are flagged on a statement that has real text, the layout may be unusual; the CSV is still useful, but check it carefully before relying on totals.",
      },
      {
        type: "tip",
        text: "Combine a full financial year: convert each monthly statement, then paste the rows into one sheet in date order. Because dates are real Excel dates, sorting by the Date column keeps everything in order.",
      },
    ],
  },
  {
    slug: "scan-documents-with-phone-without-app",
    title: "How to Scan Documents with Your Phone Without Installing an App",
    description:
      "Turn phone photos of certificates, forms or notes into a clean, straight PDF that looks scanned, right in your browser. No app, no sign-up, nothing uploaded.",
    tool: "/scan-to-pdf",
    toolName: "Scan to PDF",
    published: "2026-12-13",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Colleges, offices and online forms often ask for a scanned copy of a document, and not everyone has a scanner. A plain photo looks tilted, shadowy and unprofessional. Scan to PDF turns your photos into pages that look like they came out of a scanner, without installing anything.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open Scan to PDF on your phone and tap Take a photo, or add photos you already have.",
          "The edges of the page are found automatically. If they're off, drag the four corners to the corners of the page.",
          "Pick a look: Auto colour for certificates with stamps and signatures, Black & white for text documents.",
          "Add more pages if you need to, rotate or reorder them, then tap Create PDF and download.",
        ],
      },
      { type: "h2", text: "Tips for a good scan" },
      {
        type: "list",
        items: [
          "Put the page on a darker surface, like a table or a book cover, so its edges stand out.",
          "Use even light: daylight near a window works well. Avoid your own shadow over the page.",
          "Fit the whole page in the photo. A slight tilt is fine; it's straightened automatically.",
          "Hold the phone steady and wait for it to focus before taking the photo.",
        ],
      },
      {
        type: "tip",
        text: "If a form asks for a file under a size limit, choose Black & white, which makes the smallest files, or run the PDF through Compress PDF afterwards.",
      },
      { type: "h2", text: "Is it private?" },
      {
        type: "p",
        text: "Yes. Finding the page, straightening and cleaning up all happen on your phone, so ID cards, mark sheets and other personal documents are never uploaded. To make the text searchable, open the finished PDF in OCR PDF.",
      },
    ],
  },
  {
    slug: "edit-pdf-resume-in-word",
    title: "How to Edit a PDF Resume in Word (Free Converter)",
    description:
      "Only have your resume as a PDF? Convert it to an editable Word document with headings, bullet points and tables kept, update it, and save it as PDF again.",
    tool: "/pdf-to-word",
    toolName: "PDF to Word",
    published: "2026-12-13",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "It happens often: you need to update your resume for a new job or placement drive, but the only copy you have is a PDF. Retyping it from scratch takes time. Converting it to Word gives you the text back, with headings, bullet points and tables, ready to edit.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open PDF to Word and add your resume PDF.",
          "Check the preview: section titles like Education and Skills should show as headings, and project points as bullet lists.",
          "Download the Word (.docx) file and open it in Microsoft Word, Google Docs or WPS Office.",
          "Make your changes, adjust fonts or spacing if needed, and save it as PDF again from Word.",
        ],
      },
      { type: "h2", text: "What carries over" },
      {
        type: "list",
        items: [
          "Headings become real Word headings, so the navigation pane works.",
          "Bullet points and sub-points become Word lists you can keep adding to.",
          "Tables, such as an education table, become Word tables.",
          "Bold and italic text, and web links like your LinkedIn profile.",
        ],
      },
      {
        type: "tip",
        text: "You get clean, editable text rather than an exact copy of the design: photos, colours and side columns may need a little tidying. For a quick fix of just a word or a date, Edit PDF may be faster.",
      },
      { type: "h2", text: "Is my resume uploaded?" },
      {
        type: "p",
        text: "No. The conversion happens in your browser, so your phone number, email and address stay on your device.",
      },
    ],
  },
  {
    slug: "add-page-numbers-to-project-report",
    title: "How to Add Page Numbers to a Project Report PDF (Skip the Cover Page)",
    description:
      "Number the pages of your project report, thesis or assignment PDF: choose the position and style, leave the cover page without a number, or start from any number.",
    tool: "/add-page-numbers",
    toolName: "Add Page Numbers",
    published: "2026-12-13",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Project reports, theses and assignments usually need page numbers, often with the cover page left unnumbered. If your report was merged from several files, or you only have the PDF, adding numbers in Word is no longer an option. You can add them to the PDF directly.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open Add Page Numbers and add your report PDF.",
          "Pick the position. Bottom centre is the most common for reports.",
          "Pick a style: 1, Page 1, 1 / 10 or Page 1 of 10.",
          "Choose Skip first page to leave the cover without a number, or Choose pages for a range such as 3-40.",
          "Check the preview and the line that says which number the first and last pages will show, then download.",
        ],
      },
      { type: "h2", text: "Common setups" },
      {
        type: "list",
        items: [
          "Cover unnumbered, content starting at 1: choose Skip first page and keep First number at 1.",
          "Cover counted but not printed (page 2 shows 2): choose Skip first page and set First number to 2.",
          "Cover, certificate and index unnumbered: choose Choose pages, enter the page where chapter 1 starts up to the last page, and keep First number at 1.",
        ],
      },
      {
        type: "tip",
        text: "Combining several files into one report? Merge them first with Merge PDF, then add page numbers to the merged file so the numbering runs straight through.",
      },
      { type: "h2", text: "Is it private?" },
      {
        type: "p",
        text: "Yes. The numbers are added inside your browser, so your report never leaves your device.",
      },
    ],
  },
  {
    slug: "save-images-from-pdf",
    title: "How to Save Images from a PDF (All Pictures at Once)",
    description:
      "Get the photos, logos and diagrams out of a PDF as separate PNG or JPG files, in full quality, one by one or all at once as a ZIP. Free and private.",
    tool: "/extract-images",
    toolName: "Extract Images",
    published: "2026-12-13",
    readMinutes: 2,
    body: [
      {
        type: "p",
        text: "Need a photo from a brochure, a logo from a letterhead or a diagram from study notes? Taking screenshots loses quality and takes a while when there are many pictures. Extract Images saves every picture inside the PDF at the size it was stored.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open Extract Images and add the PDF.",
          "The pictures are found and shown with their page number and size.",
          "Download a single image with its download button, or download them all as a ZIP.",
          "Choose PNG for exact quality (and transparent backgrounds), or JPG for smaller files.",
        ],
      },
      { type: "h2", text: "Good to know" },
      {
        type: "list",
        items: [
          "A picture repeated on many pages, like a logo, is listed only once.",
          "Tiny images such as icons and bullet points are skipped unless you choose to include them.",
          "Text, tables and charts drawn with lines aren't pictures, so they aren't extracted. To save a whole page as an image, use PDF to Image.",
        ],
      },
      {
        type: "tip",
        text: "Only use images you have the right to use. Photos and logos in other people's documents may be protected by copyright.",
      },
    ],
  },
  {
    slug: "remove-password-from-bank-statement-pdf",
    title: "How to Remove the Password from a Bank Statement PDF (Free)",
    description:
      "Tired of typing the password every time you open a bank statement, e-Aadhaar or payslip? Remove it once and save an unlocked copy. Free and private.",
    tool: "/unlock-pdf",
    toolName: "Unlock PDF",
    published: "2026-12-10",
    readMinutes: 5,
    body: [
      {
        type: "p",
        text: "Banks, employers and UIDAI send statements, payslips and e-Aadhaar as password-protected PDFs. That keeps them safe in your inbox, but it's annoying when you open them often, and some upload forms and apps can't read protected PDFs at all. If you know the password, you can save a copy that opens without it.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Unlock PDF tool and add the protected PDF.",
          "If it asks for a password, type the one you use to open the file and tap Unlock PDF.",
          "If the password is wrong you'll see “That password didn't work”. Check capital letters and try again.",
          "Download the unlocked copy. It opens without a password from now on.",
        ],
      },
      { type: "h2", text: "Where do I find the password?" },
      {
        type: "list",
        items: [
          "Bank statements: each bank sets its own rule, usually explained in the email that came with the statement. It's often a mix of your name, date of birth, customer ID or part of your account number.",
          "e-Aadhaar: the first 4 letters of your name in capital letters followed by your year of birth, for example SUNI1990.",
          "Payslips and Form 16: ask your HR team or check the email the file came with.",
        ],
      },
      {
        type: "tip",
        text: "Some PDFs open without a password but won't let you print or copy text. Drop them into Unlock PDF and those limits are removed without any password.",
      },
      { type: "h2", text: "Is it safe?" },
      {
        type: "p",
        text: "The PDF is unlocked inside your browser, and the password is used only there. Neither is uploaded. Keep the unlocked copy somewhere private, because anyone who gets it can now open it. Only unlock files that are yours or that you have permission to use. The tool can't remove a password you don't know.",
      },
      { type: "h2", text: "Why remove the password at all" },
      {
        type: "p",
        text: "A password-protected statement is fine to read, but it causes trouble the moment you need to do something else with it. Many loan, visa and tax portals reject protected PDFs, Merge PDF and most editors can't open them, and some printers won't print them. An unlocked copy saves you from typing the password each time and works everywhere.",
      },
      { type: "h2", text: "Typical password formats" },
      {
        type: "p",
        text: "Each bank and service sets its own rule, and rules change, so always check the email that came with the document. The rules usually combine a few personal details, such as part of your name, your date of birth in a set format, the last digits of your account or card number, or your customer ID. If the email doesn't say, look for a statement password page on your bank's website, or call customer care. Avoid trying random guesses repeatedly, which can be slow and frustrating; the rule is almost always written down somewhere.",
      },
      { type: "h2", text: "After unlocking" },
      { type: "list", items: [
        "Need the transactions in a spreadsheet? Open the unlocked file in Bank Statement PDF to Excel. It can also open the protected file directly if you type the password.",
        "Sharing the statement as address proof? Use Redact PDF to black out balances and account numbers the other side doesn't need.",
        "Emailing it on? Add a new password with Protect PDF, so it isn't sitting unprotected in someone else's inbox.",
      ] },
      {
        type: "tip",
        text: "Store unlocked statements in a private folder, not on a shared computer or a public cloud link. The password was protecting your financial details; once it's removed, the file itself needs to be kept safe.",
      },
    ],
  },
  {
    slug: "mask-aadhaar-number-in-pdf",
    title: "How to Mask Your Aadhaar Number in a PDF (Hide the First 8 Digits)",
    description:
      "Share an Aadhaar or other ID copy without exposing the full number: black out the first 8 digits so they are really removed, not just covered. Free and private.",
    tool: "/redact-pdf",
    toolName: "Redact PDF",
    published: "2026-12-10",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Hotels, offices and online forms often ask for an Aadhaar copy, but many only need to confirm who you are. A masked copy shows only the last 4 digits of the number, so it is much harder to misuse. Many places accept it; check with the one you're sending it to.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "If your e-Aadhaar is password-protected, open it in Unlock PDF first and continue with the unlocked copy.",
          "Open Redact PDF and add the PDF.",
          "Drag a box over the first 8 digits of the Aadhaar number, leaving the last 4 visible. Do this wherever the number appears, including the back side if it's on another page.",
          "Tap Redact, then open the new PDF and check every page before you share it.",
        ],
      },
      { type: "h2", text: "Why not just draw a black box in any app?" },
      {
        type: "p",
        text: "Many apps only place a shape on top. The number is still inside the file and can be copied, searched or revealed by moving the shape. Redact PDF redraws the page with the box burned in, so the hidden digits are really gone from the file.",
      },
      {
        type: "tip",
        text: "The QR code on an e-Aadhaar can contain your details, such as your name, date of birth and address. If you don't want to share those, box over the QR code as well.",
      },
      { type: "h2", text: "Good to know" },
      {
        type: "list",
        items: [
          "Pages with a box become images, so their text can no longer be selected. Other pages stay exactly as they were.",
          "The same tool works for bank account numbers, PAN, addresses, signatures and phone numbers.",
          "UIDAI also offers a masked e-Aadhaar when you download it from its website, if you'd rather start from that.",
        ],
      },
    ],
  },
  {
    slug: "password-protect-pdf-before-email",
    title: "How to Password-Protect a PDF Before Emailing It",
    description:
      "Add a password to a payslip, ID copy or bank statement so only the person you send it to can open it. AES-256, free, and the file is protected on your device.",
    tool: "/protect-pdf",
    toolName: "Protect PDF",
    published: "2026-12-10",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Emails get forwarded, attachments sit in inboxes for years, and phones get lost. A password on documents like salary slips, ID copies, statements or medical reports means only someone who knows it can open the file.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Protect PDF tool and add your PDF.",
          "Type a password of at least 6 characters, then type it again to confirm.",
          "Optionally tick Block printing, Block copying or Block editing.",
          "Tap Protect PDF and download the protected copy. Attach that copy to your email.",
        ],
      },
      { type: "h2", text: "Choosing and sharing the password" },
      {
        type: "list",
        items: [
          "Use something the other person can't guess but you can tell them easily, such as two unrelated words and a number.",
          "Share the password another way: a phone call, SMS or chat. Don't put it in the same email as the file.",
          "Keep your original file. If the password is forgotten, the protected copy can't be opened by anyone, including us.",
        ],
      },
      {
        type: "tip",
        text: "The printing, copying and editing limits are respected by most PDF readers, but some apps ignore them. The password is the real protection.",
      },
      {
        type: "p",
        text: "The PDF is encrypted with AES-256 inside your browser, and neither the file nor the password is uploaded. To remove the password later, use Unlock PDF.",
      },
    ],
  },
  {
    slug: "make-scanned-pdf-searchable",
    title: "How to Make a Scanned PDF Searchable (Hindi, Telugu, English and More)",
    description:
      "Turn a scanned PDF into one you can search with Ctrl+F and copy text from. Works with English and 8 Indian languages, free, and the PDF never leaves your device.",
    tool: "/ocr-pdf",
    toolName: "OCR PDF",
    published: "2026-12-10",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "A scanned PDF is a set of pictures of pages. You can read it, but you can't search it, select words or copy a paragraph. OCR (optical character recognition) reads the words in the pictures and adds an invisible text layer, so the PDF looks exactly the same but works like a normal document.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the OCR PDF tool and add the scanned PDF.",
          "Choose the language of the text. If the document mixes languages, for example Hindi and English, choose both (up to 3).",
          "Leave “Skip pages that already have text” ticked; it's faster and avoids repeated text.",
          "Tap Make PDF searchable and wait while each page is read. It takes a few seconds per page, longer on phones.",
          "Open the new PDF and press Ctrl+F (or Find on a phone) to search it, then download it.",
        ],
      },
      { type: "h2", text: "Supported languages" },
      {
        type: "p",
        text: "English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali and Gujarati. The first time you use a language, its data (a few MB) is downloaded once and then kept by your browser.",
      },
      { type: "h2", text: "For the best results" },
      {
        type: "list",
        items: [
          "Scan in good light, flat and straight. Shadows, blur and tilted pages cause most mistakes.",
          "If a page is sideways, fix it with Rotate PDF first.",
          "Check important numbers, names and dates against the scan: OCR can misread a few characters.",
          "Only need the text itself? Use PDF to Text instead; it shows the text so you can copy or save it.",
        ],
      },
    ],
  },
  {
    slug: "combine-front-back-into-one-image",
    title: "How to Combine Front and Back of a Document into One Image",
    description:
      "Put the front and back of an Aadhaar, certificate or marksheet into a single JPG, as many online forms require. Keep it under 100 or 200 KB. Free and private.",
    tool: "/join-images",
    toolName: "Join Images",
    published: "2026-12-10",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Many application forms have one upload box per document but need both sides of it, such as the front and back of an ID card or a two-page marksheet. The answer is to join the photos into one image, often under a size limit like 100 KB.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Take a clear photo of each side, or crop your existing photos with Crop Image.",
          "Open Join Images and add both photos, the front first.",
          "Choose One below another for tall documents, or Side by side for wide cards.",
          "Choose JPG, and set “Keep file size under” to the form's limit, for example 100 KB.",
          "Tap Join and download the image, then upload it to the form.",
        ],
      },
      { type: "h2", text: "Tips" },
      {
        type: "list",
        items: [
          "Photos are matched in size automatically and never enlarged, so they stay sharp.",
          "Wrong order? Drag the photos, or use the arrows, before joining.",
          "For more than two pages, use Grid of 2 to keep the image compact.",
          "If the form accepts PDF, Image to PDF puts each photo on its own page instead.",
        ],
      },
      {
        type: "tip",
        text: "If the joined image can't get under the limit while staying readable, join the photos One below another, use fewer of them, or crop away the background first.",
      },
      {
        type: "p",
        text: "Your photos are joined inside your browser and never uploaded.",
      },
    ],
  },
  {
    slug: "fill-pdf-form-online",
    title: "How to Fill a PDF Form Online and Save It (Free)",
    description:
      "Type into a fillable PDF form, tick boxes and pick options, then save the completed form. Works on phone or computer, free, and your details are never uploaded.",
    tool: "/fill-pdf-form",
    toolName: "Fill PDF Form",
    published: "2026-11-30",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Banks, colleges, offices and government departments often send forms as PDFs. Many of them are fillable: they have boxes you can type into. You don't need to print the form, fill it by hand and scan it again. You can fill it in your browser and download a finished copy.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Fill PDF Form tool and add your PDF form.",
          "The form's fields are highlighted on the page. Tap a box and type your answer.",
          "Tick checkboxes and choose options from lists or round buttons where the form has them.",
          "Optionally tick “Lock the answers” so nobody can change them later.",
          "Tap Download filled PDF and check the saved file before you send it.",
        ],
      },
      { type: "h2", text: "Is my PDF fillable?" },
      {
        type: "p",
        text: "If the tool says “No fillable fields found”, the PDF is a flat document: the boxes are only printed lines. You can still fill it: open it in Edit PDF and add text anywhere on the page, then add the date or your signature if needed.",
      },
      { type: "h2", text: "Should I lock the answers?" },
      {
        type: "list",
        items: [
          "Lock the answers when you are sending the final form. The fields become normal text, so they look the same in every PDF reader and can't be changed by mistake.",
          "Leave them unlocked if you, or someone else, still needs to correct an answer later.",
        ],
      },
      {
        type: "tip",
        text: "Form fields use a standard PDF font that supports English letters, numbers and common symbols. Type “Rs.” instead of ₹. The tool warns you before saving if a character can't be used.",
      },
      { type: "h2", text: "Does it work on a phone?" },
      {
        type: "p",
        text: "Yes. Open the tool in your phone's browser, tap a field to type, and download the completed PDF. No app or account is needed.",
      },
      {
        type: "p",
        text: "Forms often contain personal details such as your address, phone number or ID numbers. The form is filled inside your browser and never uploaded, so those details stay on your device.",
      },
    ],
  },
  {
    slug: "pdf-landscape-to-portrait",
    title: "How to Change a PDF from Landscape to Portrait (and Back)",
    description:
      "Turn sideways or upside-down PDF pages the right way up, or fit wide pages onto portrait A4. Free, works on phone or computer, and the PDF is never uploaded.",
    tool: "/rotate-pdf",
    toolName: "Rotate PDF",
    published: "2026-11-30",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "“Landscape to portrait” can mean two different things. Pick the one that matches your PDF.",
      },
      {
        type: "list",
        items: [
          "The page is sideways or upside down, so you have to tilt your head to read it. This is common with scans and phone photos. Rotate the page.",
          "The page reads correctly but is wide, like a spreadsheet, and you need it on a normal upright A4 page. Resize the page to portrait instead.",
        ],
      },
      { type: "h2", text: "1. Rotate sideways or upside-down pages" },
      {
        type: "steps",
        items: [
          "Open the Rotate PDF tool and drop in your PDF.",
          "Tap a page to turn it 90° to the right. Tap twice to fix an upside-down page.",
          "Use the arrows under a page to turn it left or right, or All left / All right to turn every page at once.",
          "Click Save PDF. The new orientation is permanent and opens the same way in every PDF reader.",
        ],
      },
      { type: "h2", text: "2. Put wide pages on portrait A4" },
      {
        type: "steps",
        items: [
          "Open the Resize PDF tool and drop in your PDF.",
          "Choose A4 as the page size and Portrait as the orientation.",
          "Check the preview: the content is scaled down to fit the upright page, with white space above and below.",
          "Save and download the resized PDF.",
        ],
      },
      {
        type: "tip",
        text: "To go the other way, from portrait to landscape, use the same tools: rotate a page 90° in Rotate PDF, or choose Landscape in Resize PDF.",
      },
      { type: "h2", text: "Only some pages are wrong?" },
      {
        type: "p",
        text: "Rotate PDF lets you turn single pages, so a document with one sideways page can be fixed without touching the rest. To also reorder or remove pages at the same time, use Organize PDF.",
      },
      {
        type: "p",
        text: "Rotating is lossless: text, images and fonts stay exactly the same and text remains selectable. Your PDF is processed on your device and never uploaded.",
      },
    ],
  },
  {
    slug: "rearrange-pdf-pages",
    title: "How to Rearrange Pages in a PDF: Reorder, Delete or Rotate",
    description:
      "Change the order of PDF pages, remove pages you don't need and fix sideways ones in one step. Free, on phone or computer, and never uploaded.",
    tool: "/organize-pdf",
    toolName: "Organize PDF",
    published: "2026-11-30",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Scanned pages in the wrong order, a blank page in the middle, or one page upside down: all of these can be fixed in one go. Organize PDF shows every page as a thumbnail so you can arrange them the way you want and save a new file.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Organize PDF tool and drop in your PDF.",
          "Drag pages into the order you want. On a phone, use the left and right arrows under each page.",
          "Tap the bin icon to remove a page, and the rotate icon to turn it.",
          "Click Save PDF, then open the new file to check it and download it.",
        ],
      },
      { type: "h2", text: "Made a mistake?" },
      {
        type: "list",
        items: [
          "Removed pages stay visible and greyed out until you save. Tap the undo icon to bring one back.",
          "Use Reset to go back to the original order and start again.",
          "Your original PDF is never changed. Saving always creates a new file.",
        ],
      },
      { type: "h2", text: "Which tool should I use?" },
      {
        type: "list",
        items: [
          "Organize PDF: reorder, delete and rotate pages within one PDF.",
          "Merge PDF: combine several PDFs into one. Merge first, then open the result in Organize PDF to arrange the pages.",
          "Split PDF: save some pages as a separate PDF, or cut a long document into parts.",
          "Rotate PDF: only turn pages, without changing their order.",
        ],
      },
      {
        type: "tip",
        text: "Dragging works best with a mouse. On a phone, the arrows under each page are quicker and more precise.",
      },
      {
        type: "p",
        text: "Pages are copied exactly as they are, so text stays sharp and selectable. Everything happens in your browser, and the PDF never leaves your device.",
      },
    ],
  },
  {
    slug: "summarize-pdf-with-ai",
    title: "How to Summarize a PDF with AI for Free",
    description:
      "Get the key points or a short summary of a long PDF in seconds. Free, no sign-up, and private: made on your device when your browser supports it.",
    tool: "/summarize-pdf",
    toolName: "AI PDF Summarizer",
    published: "2026-11-30",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Long reports, circulars, research papers and policy documents take time to read. An AI summary gives you the main points first, so you can decide what to read in full.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the AI PDF Summarizer and drop in your PDF.",
          "Choose Key points (a short bullet list) or Short summary (a few sentences), and a length.",
          "Click Summarise on this device.",
          "If your browser can't summarise on your device, you can tick the box to use cloud AI instead.",
          "Copy the summary or download it as a text file.",
        ],
      },
      { type: "h2", text: "On your device or in the cloud?" },
      {
        type: "list",
        items: [
          "On your device: recent Chrome or Edge on a capable computer has AI built in. The summary is made on your computer and nothing is sent anywhere. The first time, the browser downloads its AI model once.",
          "Cloud AI: works on phones and older computers. Only if you tick the box, the document's text (not the file itself) is sent to Cloudflare Workers AI to make the summary. It isn't stored. Don't use cloud mode for confidential documents.",
        ],
      },
      {
        type: "tip",
        text: "Not sure why your computer can't summarise on the device? See our guide on checking on-device AI support. It usually comes down to memory, storage or the browser version.",
      },
      { type: "h2", text: "Good to know" },
      {
        type: "list",
        items: [
          "Scanned PDFs contain pictures of text, not real text, so they can't be summarised directly. Use PDF to Text with OCR to read the text first.",
          "Very long documents are summarised from their first part. On-device mode reads much more text than cloud mode.",
          "AI can miss details or make mistakes. Check important facts, numbers and dates in the original document.",
        ],
      },
      {
        type: "p",
        text: "The summarizer is free and needs no sign-up. By default your PDF never leaves your device.",
      },
    ],
  },
  {
    slug: "signature-for-online-forms",
    title: "How to Scan and Resize Your Signature for Online Forms (10–20 KB)",
    description:
      "Make a clean signature image at the exact pixel size and KB limit exam and job forms ask for, using just your phone camera. Free, and never uploaded.",
    tool: "/signature-resize",
    toolName: "Signature Resize",
    published: "2026-11-21",
    readMinutes: 5,
    body: [
      {
        type: "p",
        text: "Most online applications ask for a scanned signature, often within a size like 10–20 KB and sometimes at exact pixels such as 140 × 60. You don't need a scanner: a phone photo, cleaned up, works well.",
      },
      { type: "h2", text: "1. Sign and take the photo" },
      {
        type: "list",
        items: [
          "Sign on plain white paper with a black or dark blue pen. Gel and ball pens work better than pencil.",
          "Sign a little larger than usual, so it stays clear after resizing.",
          "Take the photo from directly above in good light. A little shadow is fine, the tool removes it.",
        ],
      },
      { type: "h2", text: "2. Clean and resize it" },
      {
        type: "steps",
        items: [
          "Open the Signature Resize tool and add the photo.",
          "Drag the box around your signature, leaving out paper edges and other writing.",
          "Check the preview. Raise Ink detection if thin strokes are missing, or lower it if dots appear.",
          "Under For online forms, enter the width and height from your form's instructions (or leave them empty) and the maximum KB, for example 20.",
          "Tap Download JPG. The message shows the final size in pixels and KB.",
        ],
      },
      {
        type: "tip",
        text: "If the form gives a minimum size too (for example 10–20 KB) and your file is smaller, enter a larger width and height within the allowed range.",
      },
      { type: "h2", text: "Signing PDFs" },
      {
        type: "p",
        text: "Download the Transparent PNG as well. It has no white box around it, so it looks natural when you add it to a document with Sign PDF. Your signature is processed on your device and never uploaded.",
      },
      { type: "h2", text: "Common mistakes" },
      { type: "list", items: [
        "Signing on lined or coloured paper: the lines and tint get picked up as ink. Use plain white paper.",
        "Taking the photo at an angle: the signature looks slanted. Hold the phone directly above the paper, or straighten it in the tool.",
        "A faint pen or pencil: thin strokes break up when the image is shrunk. Use a dark gel or ball pen.",
        "Including your name or the date: forms want only the signature. Drag the box tightly around it.",
        "A signature that doesn't match your records: sign the way you sign on official documents, such as your bank or ID, because some forms are compared against them.",
      ] },
      { type: "h2", text: "Pixels, KB and DPI in plain words" },
      {
        type: "p",
        text: "Pixels are the dots that make up the image: 140 × 60 means 140 dots wide and 60 dots high. KB is the file size. DPI (dots per inch) only matters when an image is printed; online forms that mention DPI usually just want enough detail for the signature to look clear. If a form gives both pixels and KB, set both in the tool and the file will match exactly.",
      },
      { type: "h2", text: "Signature on white or transparent?" },
      {
        type: "p",
        text: "Forms nearly always want a JPG with a white background. A transparent PNG is for placing your signature on documents yourself, such as signing a PDF with Sign PDF or adding it to a Word letter, where a white box around it would look wrong. Download both and keep them somewhere private.",
      },
      {
        type: "tip",
        text: "Keep the original photo of your signature. Different forms ask for different sizes, and creating each version from the original keeps it sharp.",
      },
    ],
  },
  {
    slug: "passport-size-photo-for-exam-forms",
    title: "How to Make a Passport Size Photo for Online Forms (Exact Pixels and KB)",
    description:
      "Make a passport size photo at the exact pixel size and KB limit exam and job forms ask for, or print 8 copies on 4×6 paper. Free, on your phone.",
    tool: "/passport-photo",
    toolName: "Passport Photo Maker",
    published: "2026-11-21",
    readMinutes: 7,
    body: [
      {
        type: "p",
        text: "Exam, job and scholarship forms are strict about photos: an exact size such as 200 × 230 pixels, a file size such as 20–50 KB, and a clear face on a light background. You can make a photo that meets all three on your phone in a few minutes.",
      },
      { type: "h2", text: "1. Take a good photo" },
      {
        type: "list",
        items: [
          "Stand in front of a plain white or light-coloured wall, in daylight or a well-lit room.",
          "Face the camera directly, with a neutral expression and both ears visible if the form asks for it.",
          "Hold the phone at eye level, about an arm's length away, or ask someone to take it.",
          "Avoid caps and dark glasses, and keep shadows off your face and the wall behind you.",
        ],
      },
      { type: "h2", text: "2. Crop it to the exact size" },
      {
        type: "steps",
        items: [
          "Open the Passport Photo Maker and add your photo.",
          "Choose Online form, then type the width and height in pixels from your notification (for example 200 and 230).",
          "Type the maximum file size in Max size (KB), for example 50.",
          "Move and resize the box so your head fills the dotted oval, with your shoulders at the bottom.",
          "Use Brightness if the photo looks dark, then tap Download photo. The message shows the final pixel size and KB.",
        ],
      },
      {
        type: "tip",
        text: "Some forms also give a minimum size, such as 20–50 KB. If your photo comes out below the minimum, choose a larger pixel size within the allowed range, or leave Max size empty.",
      },
      { type: "h2", text: "Printed passport size photos" },
      {
        type: "p",
        text: "For a printed photo, choose Passport size (3.5 × 4.5 cm), US visa (2 × 2 in) or Stamp size (2 × 2.5 cm). Under Print sheet, pick 4 × 6 in paper for 8 passport photos, or A4 for more. Download the Sheet JPG to print at any photo studio, or the Sheet PDF to print at home at 100% size.",
      },
      { type: "h2", text: "Signature too?" },
      {
        type: "p",
        text: "Most forms also ask for a scanned signature with its own size limit. See our guide on reducing photo and signature size for online forms. Your photo is processed on your device and never uploaded.",
      },
      { type: "h2", text: "Common reasons photos are rejected" },
      { type: "list", items: [
        "Wrong pixel size: the form says 200 × 230 and the photo is 600 × 800. Use Online form and type the exact numbers.",
        "File too large or too small: set the KB limit in the tool. If there is a minimum, such as 20 KB, and your file is smaller, increase the pixel size within the allowed range.",
        "Face too small or cut off: your head should fill most of the oval, with a little space above the hair.",
        "Dark or shadowed face: take the photo facing a window, not with the window behind you, and use Brightness if needed.",
        "Background not plain: a patterned curtain or a cupboard behind you can lead to rejection. Use a plain white or light wall.",
        "Old photo: many exams want a recent photo, often taken within the last few months. Check the notification.",
      ] },
      { type: "h2", text: "Same photo, several forms" },
      {
        type: "p",
        text: "Different exams and portals ask for different sizes. Keep one good original photo, taken at full phone quality, and create each version from it, rather than resizing an already-small photo again and again, which makes it blurry. Name each file with the exam and size, for example photo-ssc-200x230.jpg, so you upload the right one.",
      },
      { type: "h2", text: "Photo on the admit card or ID" },
      {
        type: "p",
        text: "The photo you upload is usually printed on your admit card, and you may need to carry matching printed copies to the exam centre. Print them from the same original using the Passport size print sheet, so the face on the paper photo matches the one on your admit card.",
      },
      {
        type: "tip",
        text: "Before submitting, open the cropped photo on your phone at full size. If you can't clearly see your eyes and face outline, the reviewer can't either.",
      },
    ],
  },
  {
    slug: "print-aadhaar-front-back-one-page",
    title: "How to Print Aadhaar Card Front and Back on One Page (A4)",
    description:
      "Print both sides of your Aadhaar card on a single A4 sheet at real size, from phone photos or the e-Aadhaar PDF. Free, and your Aadhaar is never uploaded.",
    tool: "/id-card-print",
    toolName: "ID Card Print",
    published: "2026-11-17",
    readMinutes: 6,
    body: [
      {
        type: "p",
        text: "Banks, SIM card shops, offices and colleges often ask for an Aadhaar photocopy with the front and back on one page. You can make that copy yourself in two minutes, from photos of the card or from the e-Aadhaar PDF, and print it or send it on WhatsApp.",
      },
      { type: "h2", text: "From photos of your card" },
      {
        type: "steps",
        items: [
          "Place the card on a dark, plain surface and take a photo of each side from directly above, in good light and without flash glare.",
          "Open the ID Card Print tool and add both photos.",
          "On Front side, drag the box over the card and pull a corner to fit it to the card's edges. Use Straighten if the photo is slightly tilted.",
          "Switch to Back side and do the same.",
          "Choose the layout and number of copies, then tap Download PDF.",
        ],
      },
      { type: "h2", text: "From the e-Aadhaar PDF" },
      {
        type: "steps",
        items: [
          "Download your e-Aadhaar from the official UIDAI website or app.",
          "Add the PDF to the ID Card Print tool. When asked for the password, type the first 4 letters of your name in capitals and your year of birth, for example SUNI1990.",
          "The tool places a box over each side of the card at the bottom of the page. Adjust each box so it matches the card's edges exactly.",
          "Download the PDF and print it.",
        ],
      },
      {
        type: "tip",
        text: "When printing, choose 100% or Actual size in the print settings, not Fit to page. Then the card prints at its real size of 85.6 × 54 mm, like a true photocopy.",
      },
      { type: "h2", text: "Hide your Aadhaar number for safer copies" },
      {
        type: "p",
        text: "Many places don't need your full 12-digit Aadhaar number. A copy that shows only the last 4 digits is safer to hand over. Tap Cover part of the card and drag across the first 8 digits on the preview to black them out, on both sides if the number appears twice.",
      },
      { type: "h2", text: "Other options" },
      {
        type: "list",
        items: [
          "Side by side or one below the other: choose how the front and back are arranged.",
          "Copies: put 2 or 4 sets on one page when you need several photocopies.",
          "Black & white: saves ink and matches a normal photocopy.",
          "Vertical cards: choose Vertical for IDs printed upright, such as many college and office ID cards.",
          "It also works for PAN, voter ID, driving licence and other card-sized IDs.",
        ],
      },
      {
        type: "p",
        text: "Your card photos and PDF are processed entirely on your device. Nothing is uploaded, so your identity document stays with you.",
      },
      { type: "h2", text: "Which copy should you give?" },
      {
        type: "p",
        text: "UIDAI's masked Aadhaar shows only the last 4 digits of your number, and many organisations accept a masked copy. Where the full number isn't required, giving a masked copy reduces the risk of misuse. Covering the first 8 digits with this tool gives you the same kind of copy from your own card. Banks and some government services may still need the full number for verification, so ask if you're unsure.",
      },
      { type: "h2", text: "Write the purpose on the copy" },
      {
        type: "p",
        text: "A common safety habit in India is to write the purpose and date across a photocopy, for example \"For SIM card – Airtel – 27/12/2026\", and sign over it. That makes it hard to reuse the copy for something else. After downloading the PDF, you can add this text with Add Watermark (choose Tiled so it runs across the card) or type it with Edit PDF.",
      },
      { type: "h2", text: "Troubleshooting" },
      { type: "list", items: [
        "The card prints too big or too small: in the print dialog choose 100% or Actual size, not Fit to page or Scale to fit.",
        "The e-Aadhaar password doesn't work: it's the first 4 letters of your name exactly as on the card, in capital letters, followed by your year of birth. If your name has fewer than 4 letters, check UIDAI's instructions for your case.",
        "The photo of the card is blurry: take it from directly above in daylight, without flash, and keep the card flat.",
        "The QR code is unreadable on the copy: print at 100% and avoid heavy compression, since the QR code needs fine detail.",
      ] },
      {
        type: "tip",
        text: "The same tool works for PAN, voter ID, driving licence, college ID and debit cards: any card of standard size.",
      },
    ],
  },
  {
    slug: "compress-pdf-to-100kb-200kb",
    title: "How to Compress a PDF to 100 KB, 200 KB or 500 KB (Free)",
    description:
      "Online forms often reject PDFs over 100, 200 or 500 KB. Here's how to get your PDF under the limit on your phone or computer, without uploading it.",
    tool: "/compress-pdf",
    toolName: "Compress PDF",
    published: "2026-11-17",
    readMinutes: 7,
    body: [
      {
        type: "p",
        text: "Exam, job, scholarship and government portals often accept documents only below a size such as 100 KB, 200 KB or 500 KB. Certificates and mark sheets scanned with a phone are usually 1–5 MB, so they get rejected. Most can be brought under the limit in a minute or two.",
      },
      { type: "h2", text: "Method 1: Compress PDF (try this first)" },
      {
        type: "steps",
        items: [
          "Open the Compress PDF tool and add your PDF.",
          "Under Compress by, choose Target size.",
          "Tap the form's limit (100 KB, 200 KB, 500 KB or 1 MB) or type your own, then tap Compress.",
          "The tool tries stronger settings one by one and keeps the best-quality version that fits under the limit.",
          "Tap Open to make sure the text is still readable, then Download and upload it to the form.",
        ],
      },
      {
        type: "tip",
        text: "For strict limits the tool may turn pages into images, like a scan. That's fine for certificates and ID proofs, but you can no longer select the text. Untick the option if you need selectable text.",
      },
      { type: "h2", text: "Method 2: for very strict limits (1–2 page documents)" },
      {
        type: "p",
        text: "If the limit is tiny, for example 100 KB for a two-page scan, control the size of each page directly:",
      },
      {
        type: "steps",
        items: [
          "Use PDF to Image with JPG and 150 DPI to turn each page into a picture.",
          "Open Compress Image, choose Target size and set it to the form's limit divided by the number of pages (for example 45 KB each for a 2-page, 100 KB limit).",
          "Use Image to PDF to put the compressed pages back into one PDF, in the right order.",
        ],
      },
      { type: "h2", text: "Tips for a smaller, clearer result" },
      {
        type: "list",
        items: [
          "Scan in good light on a plain background. Shadows and grey paper add size.",
          "Upload only the pages the form needs. Use Split PDF to remove extra pages first.",
          "Black-and-white documents compress far better than colour photos of them.",
          "If the text becomes hard to read, the limit is too small for that many pages. Check whether the portal allows separate uploads.",
        ],
      },
      {
        type: "p",
        text: "Everything happens in your browser. Your certificates and ID documents are never uploaded to our servers.",
      },
      { type: "h2", text: "Why scanned certificates are so large" },
      {
        type: "p",
        text: "A phone scan or office scanner usually saves each page as a high-resolution colour picture, often 300 dots per inch or more. One A4 page at that resolution can be 1–3 MB, so a two-page mark sheet easily reaches 5 MB, while the portal allows 200 KB. Most of that size is detail nobody needs to read the document: paper texture, colour noise and very fine resolution. Compression removes exactly that.",
      },
      { type: "h2", text: "A worked example" },
      {
        type: "p",
        text: "Say a scholarship portal wants your income certificate as a PDF under 200 KB, and your scan is a single page of 2.4 MB. Open Compress PDF, choose Target size and tap 200 KB. The tool first tries to shrink only the images; if that isn't enough, it redraws the page as an image at lower resolution until it fits, and keeps the clearest version under the limit. A one-page certificate usually ends up around 120–190 KB and stays easy to read. Open the result and zoom in on the certificate number and seal before uploading.",
      },
      { type: "h2", text: "Common problems and fixes" },
      { type: "list", items: [
        "The result is under the limit but blurry: the limit is very small for the number of pages. Remove pages the form doesn't need with Split PDF, or use Method 2 so each page gets its fair share of the size.",
        "The portal says the file is invalid after compressing: some portals reject PDFs with unusual structures. Run the compressed file through Repair PDF, which rebuilds it in a standard way, and try again.",
        "The portal wants exactly 100 KB minimum and maximum, such as 50–100 KB: if your file comes out below the minimum, compress to a higher target, such as 95 KB.",
        "The PDF has a password: portals usually refuse protected PDFs. Remove the password with Unlock PDF first, then compress.",
        "The file is a photo, not a PDF: if the form accepts JPG, use Compress Image instead; if it needs a PDF, create one with Image to PDF or Scan to PDF, then compress.",
      ] },
      {
        type: "tip",
        text: "Keep your original, uncompressed scan. Once a file is compressed, the lost detail can't be brought back, and you may need a higher-quality copy for another application later.",
      },
    ],
  },
  {
    slug: "pdf-to-jpg",
    title: "How to Convert a PDF to JPG on Phone or Computer (Free)",
    description:
      "Turn PDF pages into JPG or PNG images in high quality, one page or all pages at once. Works on Android, iPhone and computers with no app or upload.",
    tool: "/pdf-to-image",
    toolName: "PDF to Image",
    published: "2026-11-17",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Sometimes a form, WhatsApp chat or website accepts only images, but you have a PDF. You can turn each page into a JPG in a few seconds, right in your browser.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the PDF to Image tool and add your PDF.",
          "Choose JPG for smaller files, or PNG for the sharpest text.",
          "Choose the resolution: 150 DPI suits most uses; 300 DPI for printing or very small text; 72 DPI for the smallest files.",
          "Convert, then download a single page or all pages together as a ZIP file.",
        ],
      },
      { type: "h2", text: "JPG or PNG?" },
      {
        type: "list",
        items: [
          "JPG: much smaller files. Best for photos, scans and uploading to forms.",
          "PNG: larger files but crisp edges. Best for documents with fine text, tables or diagrams.",
        ],
      },
      {
        type: "tip",
        text: "Need the image under a size limit like 50 KB? Convert to JPG first, then use Compress Image with Target size.",
      },
      { type: "h2", text: "Opening the ZIP on a phone" },
      {
        type: "p",
        text: "On Android, open the Files app, tap the ZIP and choose Extract. On iPhone, tap the ZIP in the Files app and it unpacks into a folder automatically. Your PDF is converted on your own device and never uploaded.",
      },
    ],
  },
  {
    slug: "edit-pdf-free",
    title: "How to Edit a PDF for Free (Fix a Typo, Add Text or a Date)",
    description:
      "Correct a mistake, fill in a blank, add a date or highlight text in any PDF, without Adobe Acrobat. Works in your browser on phone or computer.",
    tool: "/edit-pdf",
    toolName: "Edit PDF",
    published: "2026-11-17",
    readMinutes: 4,
    body: [
      {
        type: "p",
        text: "You notice a wrong date or a spelling mistake in a PDF just before you need to send it, and you don't have the original Word file. You can fix it in a couple of minutes with Edit PDF.",
      },
      { type: "h2", text: "Fix a mistake (cover and retype)" },
      {
        type: "steps",
        items: [
          "Open the Edit PDF tool and add your PDF.",
          "Choose White-out and drag a box over the wrong word or number to cover it.",
          "Choose Text, tap on the white box and type the correct text. Adjust the size so it matches the surrounding text.",
          "Drag to fine-tune the position. Use Undo if something goes wrong.",
          "Tap Save PDF and download the corrected file.",
        ],
      },
      { type: "h2", text: "Other things you can do" },
      {
        type: "list",
        items: [
          "Date: add today's date with one tap.",
          "Highlight: mark important lines for a reviewer.",
          "Draw: tick boxes, circle items or add a quick note.",
          "Image: place a logo, stamp or photo on the page.",
          "Sign: add your signature (see our guide on signing a PDF on your phone).",
        ],
      },
      {
        type: "tip",
        text: "On white paper, white-out is invisible. On coloured or scanned backgrounds the white box may show slightly. Keep it as small as possible.",
      },
      { type: "h2", text: "What this tool can't do" },
      {
        type: "p",
        text: "It doesn't change the existing text inside the PDF directly, the way Word does. It adds new text and shapes on top. For small corrections and filling in forms the result looks the same; for rewriting whole paragraphs, edit the original document instead. Your PDF stays on your device the whole time.",
      },
    ],
  },
  {
    slug: "webp-to-jpg",
    title: "How to Convert WebP to JPG (or PNG) for Free",
    description:
      "Downloaded an image that saved as .webp and won't upload or open? Convert WebP to JPG or PNG in seconds, in bulk, without uploading your images.",
    tool: "/convert-image",
    toolName: "Convert Image",
    published: "2026-11-17",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Many websites now serve images in WebP format. When you save one, you get a .webp file that some apps, older software and online forms refuse to accept. Converting it to JPG or PNG fixes that.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Convert Image tool and add one or more WebP images.",
          "Choose JPG (works everywhere) or PNG (keeps transparent backgrounds).",
          "If you chose JPG and the image has a transparent background, pick White or Black for those areas.",
          "Convert and download the images.",
        ],
      },
      { type: "h2", text: "Which format should I pick?" },
      {
        type: "list",
        items: [
          "JPG: best for photos and for forms that say “JPG/JPEG only”.",
          "PNG: best for logos, screenshots and images with transparent backgrounds.",
          "WebP: the smallest files, good for your own website.",
        ],
      },
      {
        type: "tip",
        text: "The same tool also converts PNG to JPG and JPG to PNG. If the result must be under a size limit, run it through Compress Image afterwards.",
      },
      {
        type: "p",
        text: "Your images are converted inside your browser and never uploaded.",
      },
    ],
  },
  {
    slug: "rotate-pdf-permanently",
    title: "How to Rotate a PDF and Save It Permanently",
    description:
      "Scanned pages sideways or upside down? Rotate one page or all pages of a PDF and save the fix permanently, so it opens the right way everywhere.",
    tool: "/rotate-pdf",
    toolName: "Rotate PDF",
    published: "2026-11-17",
    readMinutes: 2,
    body: [
      {
        type: "p",
        text: "Rotating a PDF in a viewer only changes how you see it on your screen. When you send the file, it still opens sideways for everyone else. To fix it for good, the rotation has to be saved into the PDF.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Rotate PDF tool and add your PDF.",
          "Tap a page to turn it right, or use the arrows under it to turn it left or right.",
          "To fix every page at once, use All left or All right.",
          "Tap Save PDF, then download. The pages now open the right way in every app.",
        ],
      },
      {
        type: "tip",
        text: "Need to rotate some pages and also delete or reorder others? Use Organize PDF to do all of it in one go.",
      },
      {
        type: "p",
        text: "Rotation is lossless: pages keep their original quality and text stays selectable. Your file never leaves your device.",
      },
    ],
  },
  {
    slug: "resize-pdf-to-a4",
    title: "How to Resize a PDF to A4 Size",
    description:
      "Portal asking for an A4 PDF, or pages printing cut off? Change a PDF's page size to A4 (or Letter, A3, A5, Legal) without distorting the content.",
    tool: "/resize-pdf",
    toolName: "Resize PDF",
    published: "2026-11-17",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "PDFs made from phone photos or from US software often have odd page sizes. Some portals insist on A4, and printers may cut off the edges. Resize PDF puts every page onto a standard page size and scales the content to fit.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Resize PDF tool and add your PDF.",
          "Choose A4 (the standard in India and most countries). Letter, A3, A5, Legal and Custom are also available.",
          "Leave orientation on Auto so each page keeps its portrait or landscape direction, or force Portrait or Landscape.",
          "Pick a margin: None, Small or Large. Small is a good choice for printing.",
          "Check the preview of page 1, then save and download.",
        ],
      },
      {
        type: "tip",
        text: "Resizing changes the page size, not the file size in KB. To make the file smaller, use Compress PDF afterwards.",
      },
      {
        type: "p",
        text: "Content is scaled evenly, so nothing gets stretched. Your PDF is processed on your device and never uploaded.",
      },
    ],
  },
  {
    slug: "ai-summarizer-on-device",
    title: "Why Can't My Computer Summarise PDFs On-Device? (How to Check)",
    description:
      "The AI Summarizer works on your device only in Chrome on capable computers. See the requirements, check yours in one minute, and learn when to use cloud mode.",
    tool: "/summarize-pdf",
    toolName: "AI Summarizer",
    published: "2026-11-17",
    readMinutes: 4,
    body: [
      {
        type: "p",
        text: "Our AI Summarizer first tries to use the AI model built into your browser, so your document never leaves your computer. That model is large, so Chrome only offers it on computers powerful enough to run it. If yours doesn't qualify, even a one-page PDF can't be summarised on-device. The size of the document makes no difference.",
      },
      { type: "h2", text: "What on-device summaries need" },
      {
        type: "list",
        items: [
          "Browser: Google Chrome 138 or newer. Microsoft Edge's built-in AI is still in preview, so stable Edge usually won't work.",
          "System: Windows 10 or 11, macOS 13 or newer, Linux, or a Chromebook Plus. Phones and tablets (Android and iPhone) are not supported.",
          "Memory: 16 GB RAM with at least 4 CPU cores, or a graphics card with more than 4 GB of video memory. Most 8 GB laptops don't qualify.",
          "Storage: at least 22 GB free on the drive where Chrome is installed (usually C: on Windows).",
          "Network: an unlimited connection such as home Wi-Fi for the one-time model download. A mobile hotspot may be treated as metered and block it.",
          "Work and college laptops: an administrator policy can switch the feature off.",
        ],
      },
      { type: "h2", text: "Check your computer in one minute" },
      {
        type: "steps",
        items: [
          "Check your RAM: on Windows, press Ctrl + Shift + Esc, open the Performance tab and select Memory. On a Mac, open Apple menu → About This Mac.",
          "Update Chrome: open chrome://settings/help in the address bar. Chrome updates itself; click Relaunch if asked.",
          "Open the AI Summarizer page in Chrome, press F12 (or Ctrl + Shift + J) and click the Console tab.",
          "Type await Summarizer.availability() and press Enter.",
          "Match the result with the list below.",
        ],
      },
      { type: "h2", text: "What the result means" },
      {
        type: "list",
        items: [
          "\"available\": the model is ready. Click Summarise on this device.",
          "\"downloadable\" or \"downloading\": your computer qualifies. Click Summarise on this device once while on Wi-Fi and wait for the one-time download to finish.",
          "\"unavailable\": your computer doesn't meet the requirements (usually RAM). Use cloud mode instead.",
          "An error saying Summarizer is not defined: your browser is too old, isn't Chrome, or the feature is blocked by a policy.",
        ],
      },
      {
        type: "tip",
        text: "For more detail, open chrome://on-device-internals in Chrome. It shows whether the AI model is installed and, if not, why (for example, that the device isn't capable).",
      },
      { type: "h2", text: "If your computer doesn't qualify: cloud mode" },
      {
        type: "p",
        text: "Tick the consent box and choose Summarise with cloud AI. Only the extracted text of that one document is sent to Cloudflare Workers AI to create the summary. The PDF file itself is not uploaded, and nothing is stored. Because the text does leave your device, don't use cloud mode for confidential documents such as medical, financial or legal papers.",
      },
      {
        type: "p",
        text: "All our other tools, such as merge, compress, split, edit and sign, work fully on your device on any computer or phone.",
      },
    ],
  },
  {
    slug: "sign-pdf-on-phone",
    title: "How to Sign a PDF on Your Phone (No App Needed)",
    description:
      "Sign a PDF on Android or iPhone in under a minute: draw, type or upload your signature, place it, add the date and download. No app and no upload.",
    tool: "/sign-pdf",
    toolName: "Sign PDF",
    published: "2026-11-17",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Someone emails you a form or agreement and asks you to sign and send it back today. You don't need a printer, a scanner or an app: your phone's browser can do the whole thing.",
      },
      { type: "h2", text: "Steps (Android and iPhone)" },
      {
        type: "steps",
        items: [
          "Save the PDF from the email to your phone (Downloads on Android, the Files app on iPhone).",
          "Open the Sign PDF tool in Chrome or Safari and choose the file.",
          "Create your signature: Draw it with your finger, Type your name in a handwriting style, or Upload a photo of your signature.",
          "Tap the page where the signature should go. Drag it to adjust, and pull the blue corner to resize.",
          "Need the date? Choose Date and tap next to the signature. Use Text for your name or other details.",
          "Tap Save PDF, then Download, and attach the signed file to your reply.",
        ],
      },
      {
        type: "tip",
        text: "Drawing with a finger is easier if you turn your phone sideways: the signature pad gets wider.",
      },
      { type: "h2", text: "Which signature option should I use?" },
      {
        type: "list",
        items: [
          "Draw: looks most like your real signature. Best for most documents.",
          "Type: quick and neat, good for informal forms.",
          "Upload: sign on white paper with a dark pen, photograph it in good light, and crop it closely. Gives the most natural result.",
        ],
      },
      { type: "h2", text: "Is it legally valid?" },
      {
        type: "p",
        text: "This places an image of your signature on the document, which is accepted for many everyday purposes such as rental forms, consent letters and internal approvals. Some documents legally require a certified digital signature (in India, for example, a DSC for certain government and tax filings). If you're unsure, ask the person or organisation requesting it.",
      },
      {
        type: "p",
        text: "Your PDF and your signature stay on your phone the whole time. Nothing is uploaded.",
      },
    ],
  },
  {
    slug: "reduce-photo-size-for-online-forms",
    title: "How to Reduce Photo Size to Under 50 KB or 100 KB for Online Forms",
    description:
      "Application forms often reject photos over 50 or 100 KB. Here's how to shrink a photo to the exact limit on your phone or computer, without losing clarity.",
    tool: "/compress-image",
    toolName: "Compress Image",
    published: "2026-11-16",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Exam, job and government application forms often accept photos and signature scans only below a size limit such as 20 KB, 50 KB or 100 KB. A normal phone photo is 2–5 MB, which is 20 to 100 times too big. Here's how to bring it down quickly while keeping it clear.",
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Compress Image tool.",
          "Add your photo (JPG, PNG or WebP). You can add several at once.",
          "Keep Target size selected and tap the limit your form asks for, for example 100 KB. For other limits, type the number in Custom size.",
          "Keep Save as: JPG, which every form accepts.",
          "Tap Compress. Each image shows its new size with a ✓ when it's under the limit.",
          "Download the image and upload it to the form.",
        ],
      },
      {
        type: "tip",
        text: "Crop first, compress second. If the form wants a passport-style photo, crop away the background with your phone's photo editor before compressing. Less area means more detail fits into the same size.",
      },
      { type: "h2", text: "Common questions" },
      {
        type: "list",
        items: [
          "The form also asks for specific dimensions (e.g. 200 × 230 px): use Resize Image first to set the exact pixels, then Compress Image to meet the KB limit.",
          "The photo looks blurry after compressing: the limit is very small for that photo. Crop tighter, or check whether the form allows a slightly larger size.",
          "The form says “JPG/JPEG only”: JPG and JPEG are the same format, so the downloaded .jpg file is fine.",
          "Signature scans: photograph the signature on plain white paper in good light, crop closely, then compress. Signatures usually fit easily under 20 KB.",
        ],
      },
      {
        type: "p",
        text: "Your photos are processed on your own device and never uploaded, which matters for ID photos and signatures.",
      },
    ],
  },
  {
    slug: "compress-pdf-for-email",
    title: "How to Compress a PDF for Email",
    description:
      "PDF too big to attach? Learn why PDFs get large and how to shrink them for email and online forms, without uploading your file anywhere.",
    tool: "/compress-pdf",
    toolName: "Compress PDF",
    published: "2026-11-15",
    readMinutes: 4,
    body: [
      {
        type: "p",
        text: "You try to attach a PDF and your email app refuses: the file is too large. Most email services limit attachments to roughly 20–25 MB (Gmail's limit is 25 MB), and many online application forms are much stricter, often accepting only 1–2 MB. The good news is that most large PDFs can be made several times smaller in under a minute.",
      },
      { type: "h2", text: "Why some PDFs are so large" },
      {
        type: "p",
        text: "Text takes up very little space. A 50-page report made in Word is often under 1 MB. What makes PDFs heavy is images: scanned pages, photos taken with a phone, and high-resolution pictures. A single phone photo can be 3–5 MB, so a document of ten photographed pages easily reaches 30 MB or more.",
      },
      {
        type: "p",
        text: "Compressing a PDF therefore mostly means shrinking the images inside it, using fewer pixels and slightly stronger JPEG compression, while keeping the text untouched.",
      },
      { type: "h2", text: "How to compress a PDF, step by step" },
      {
        type: "steps",
        items: [
          "Open the Compress PDF tool.",
          "Drop your PDF into the upload box, or tap Choose file.",
          "Choose Balanced. It suits almost every document.",
          "Tap Compress PDF. You will see the new size and how much smaller it is.",
          "Tap Open to check the pages still look good, then Download.",
        ],
      },
      { type: "h2", text: "Which compression level should you choose?" },
      {
        type: "list",
        items: [
          "Balanced: noticeably smaller with good quality. Text stays sharp and selectable. Start here.",
          "Strong: smaller still; photos look a little softer. Useful when you need to get under a strict limit.",
          "Maximum: turns every page into an image, like a scan. Gives the smallest files for scanned documents, but you can no longer select or search the text.",
        ],
      },
      {
        type: "tip",
        text: "If the tool says your PDF is “already well optimised”, it probably contains mostly text. Such files are small already. If it is a scanned document, try Maximum.",
      },
      { type: "h2", text: "Still too big?" },
      {
        type: "list",
        items: [
          "Try the next level up (Balanced → Strong → Maximum).",
          "Split the PDF into two or three parts with Split PDF and send them in separate emails.",
          "If you are combining several files, merge them first and compress the merged file once, rather than compressing each file separately.",
        ],
      },
      { type: "h2", text: "Is it safe for private documents?" },
      {
        type: "p",
        text: "Yes. Our tools run inside your web browser, so your PDF is compressed on your own phone or computer and never uploaded to a server. That makes it suitable for bank statements, ID documents and contracts.",
      },
    ],
  },
  {
    slug: "merge-pdf-on-phone",
    title: "How to Merge PDF Files on Your Phone (Android and iPhone)",
    description:
      "Combine several PDFs into one on Android or iPhone, with no app to install. Step-by-step instructions, plus where to find the merged file.",
    tool: "/merge-pdf",
    toolName: "Merge PDF",
    published: "2026-11-15",
    readMinutes: 5,
    body: [
      {
        type: "p",
        text: "Many forms ask for “one PDF”, but your documents are often spread over several files: an ID card, a certificate and a payslip, for example. You don't need to install an app to combine them. Your phone's browser can do it.",
      },
      { type: "h2", text: "Steps (works on Android and iPhone)" },
      {
        type: "steps",
        items: [
          "Open the Merge PDF tool in Chrome, Safari or any modern browser.",
          "Tap Choose files and pick your PDFs. On Android they are usually in Downloads; on iPhone, look in the Files app.",
          "Put the files in the right order with the ↑ and ↓ arrows. The first file becomes the first pages.",
          "Change the file name if you like, then tap Merge PDFs.",
          "Tap Open to check the result, then Download PDF.",
        ],
      },
      { type: "h2", text: "Where does the merged file go?" },
      {
        type: "list",
        items: [
          "Android: usually the Downloads folder. Open the Files app (or “My Files”) and look in Downloads.",
          "iPhone: Safari saves downloads to the Files app, in the Downloads folder (under On My iPhone or iCloud Drive, depending on your settings).",
        ],
      },
      {
        type: "tip",
        text: "Need to add a photo of a document? Turn it into a PDF first with Image to PDF, then use “Continue with this file → Merge PDF” to add the rest. You don't have to download anything in between.",
      },
      { type: "h2", text: "Good to know" },
      {
        type: "list",
        items: [
          "Merging doesn't reduce quality: pages are copied exactly as they are.",
          "If the merged file is too big to upload, run it through Compress PDF afterwards.",
          "Password-protected PDFs need to be unlocked first in your PDF reader.",
          "Your files stay on your phone. Nothing is uploaded.",
        ],
      },
      { type: "h2", text: "Getting files from WhatsApp and email" },
      {
        type: "p",
        text: "Documents often arrive in WhatsApp or as email attachments. On Android, open the document in WhatsApp, tap the menu and choose Save or Download, or find it in the WhatsApp Documents folder in the Files app. On iPhone, open the attachment, tap Share and choose Save to Files. Once the files are saved, pick them in Merge PDF with Choose files.",
      },
      { type: "h2", text: "Putting documents in the right order" },
      {
        type: "p",
        text: "Reviewers expect a logical order, usually the application form first, then identity proof, address proof, certificates from highest to lowest, and receipts last. Use the arrows next to each file to move it up or down before merging. If one file contains pages in the wrong order, merge first and then rearrange individual pages with Organize PDF.",
      },
      { type: "h2", text: "If something goes wrong" },
      { type: "list", items: [
        "A file won't add: it may be password-protected. Remove the password with Unlock PDF first.",
        "The phone becomes slow: very large scans take more memory. Merge in two steps, or compress the biggest files first.",
        "The merged file is too large for the portal: run it through Compress PDF and choose Target size with the portal's limit.",
        "You can't find the downloaded file: look in Downloads in the Files app, or check your browser's Downloads list.",
      ] },
      {
        type: "tip",
        text: "Rename the merged file to something clear, like Ravi-Kumar-application.pdf, before downloading. Reviewers deal with hundreds of files called document.pdf.",
      },
    ],
  },
  {
    slug: "photos-to-pdf",
    title: "How to Turn Photos of Documents into a PDF",
    description:
      "Photographed a document with your phone? Learn how to take clear photos and combine them into one neat PDF, ready to email or upload.",
    tool: "/image-to-pdf",
    toolName: "Image to PDF",
    published: "2026-11-15",
    readMinutes: 6,
    body: [
      {
        type: "p",
        text: "When there's no scanner around, your phone camera works perfectly well. A few simple habits make the difference between a blurry, tilted result and a PDF that looks properly scanned.",
      },
      { type: "h2", text: "1. Take good photos" },
      {
        type: "list",
        items: [
          "Use daylight or a bright room, and avoid the flash, which causes glare on glossy paper.",
          "Place the page on a dark, flat surface so its edges stand out.",
          "Hold the phone directly above the page, parallel to it, so the text isn't slanted.",
          "Fill the screen with the page, but keep all four corners visible.",
          "Tap the screen on the text to focus before taking the photo.",
        ],
      },
      { type: "h2", text: "2. Combine the photos into a PDF" },
      {
        type: "steps",
        items: [
          "Open the Image to PDF tool.",
          "Add all your photos. JPG, PNG and WebP are supported.",
          "Put them in page order with the arrows (or drag them on a computer).",
          "Choose A4 (or Letter in the US), orientation Auto, and a Small margin.",
          "Check the live preview, then tap Create PDF and download it.",
        ],
      },
      {
        type: "tip",
        text: "Photos taken in portrait sometimes appear sideways in other converters. Our tool reads the phone's rotation information, so pages come out upright.",
      },
      { type: "h2", text: "3. Make the file smaller (if needed)" },
      {
        type: "p",
        text: "Phone photos are large, so a PDF of several photographed pages can be 10–30 MB. If a website or email won't accept it, use “Continue with this file → Compress PDF” right after creating it. Balanced usually makes it several times smaller while staying easy to read.",
      },
      { type: "h2", text: "Which page size should I choose?" },
      {
        type: "list",
        items: [
          "A4: the standard in India, Europe and most of the world. Best if the PDF may be printed.",
          "Letter: the standard in the US and Canada.",
          "Fit to image: each page is exactly the size of its photo. Fine for viewing on screen, but pages may have different sizes.",
        ],
      },
      { type: "h2", text: "Even better: straighten and clean the photos" },
      {
        type: "p",
        text: "Image to PDF places your photos into the PDF exactly as they are, which is perfect for photos and screenshots. For photos of paper documents, Scan to PDF goes a step further: it finds the edges of each page, straightens tilted or angled shots into a flat rectangle, removes shadows and makes the paper white. The result looks like it came from a real scanner and is usually much smaller. Use it for certificates, forms, notes and receipts.",
      },
      { type: "h2", text: "Black & white or colour?" },
      {
        type: "p",
        text: "For text documents such as notes, letters and printed forms, Black & white in Scan to PDF gives crisp, easy-to-read pages and the smallest files, which helps with upload limits. Keep colour for documents where colour matters: certificates with seals, signed documents with blue ink, ID cards and photos.",
      },
      { type: "h2", text: "Common problems" },
      { type: "list", items: [
        "Pages come out sideways: our tools read the phone's rotation information, but if a page is still wrong, fix it with Rotate PDF afterwards.",
        "Pages are in the wrong order: rearrange them before creating the PDF, or afterwards with Organize PDF.",
        "Text is hard to read: retake the photo closer and in better light. Software can't recover detail the camera didn't capture.",
        "The PDF is too large: choose Black & white in Scan to PDF, or use Compress PDF with Target size.",
      ] },
      {
        type: "tip",
        text: "Need the text in your photographed pages to be searchable or copyable? Run the finished PDF through OCR PDF.",
      },
    ],
  },
  {
    slug: "extract-pages-from-pdf",
    title: "How to Extract Pages from a PDF (or Split It into Parts)",
    description:
      "Save just the pages you need, split a long PDF into sections, or turn every page into its own file. Free, quick, and without uploading the document.",
    tool: "/split-pdf",
    toolName: "Split PDF",
    published: "2026-11-15",
    readMinutes: 3,
    body: [
      {
        type: "p",
        text: "Sometimes you only need to send one page of a long document, such as a single certificate from a combined file or one chapter of a report. Splitting creates new PDFs from just the pages you choose, while the original stays unchanged.",
      },
      { type: "h2", text: "Three ways to split" },
      {
        type: "list",
        items: [
          "Extract pages: pick pages (for example 2 and 5) and get one new PDF with only those pages.",
          "Split by ranges: type ranges such as 1-3, 4-8, 9 and get one PDF per range. Here that means three files.",
          "Every N pages: cut the document into equal parts. Choose 1 to save every page as a separate PDF.",
        ],
      },
      { type: "h2", text: "Steps" },
      {
        type: "steps",
        items: [
          "Open the Split PDF tool and drop in your PDF.",
          "Choose a mode: Extract pages, Split by ranges or Every N pages.",
          "Tap pages to select them, or type a range.",
          "Check the preview. It lists exactly which files will be created.",
          "Tap the button, then download each file or all of them as a ZIP.",
        ],
      },
      { type: "h2", text: "How to write page ranges" },
      {
        type: "list",
        items: [
          "Use a dash for a range: 3-7 means pages 3, 4, 5, 6 and 7.",
          "Use commas to separate: 1, 4, 9-10.",
          "In “Split by ranges”, each comma-separated part becomes its own file.",
        ],
      },
      { type: "h2", text: "Save just one page from a PDF" },
      {
        type: "steps",
        items: [
          "Open Split PDF and choose Extract pages.",
          "Tap the one page you need, or type its number, for example 4.",
          "Tap the button and download the new one-page PDF.",
        ],
      },
      {
        type: "p",
        text: "Need that page as a picture instead, for example to upload it as a JPG? Use PDF to Image and choose just that page.",
      },
      {
        type: "tip",
        text: "Want to reorder pages or delete some instead? Use Organize PDF: drag pages into a new order, remove the ones you don't need, and save.",
      },
      {
        type: "p",
        text: "Splitting is lossless: pages are copied exactly, so text stays sharp and selectable. And as with all our tools, your file is processed on your device and never uploaded.",
      },
    ],
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
export const guidesForTool = (href: string) => GUIDES.filter((g) => g.tool === href);

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
