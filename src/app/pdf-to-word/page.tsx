import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import PdfToWordTool from "@/components/tools/PdfToWordTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "PDF to Word Converter – Free, Editable .docx, No Upload",
  description:
    "Convert PDF to an editable Word document (.docx) with headings, bold text, lists, tables and links. Password-protected and scanned PDFs work too. Free and private: your PDF never leaves your device.",
  path: "/pdf-to-word",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "If the PDF has a password, type it in. For a scanned PDF, choose Read with OCR.",
  "Check the preview of headings, lists and tables.",
  "Click Download Word (.docx) and open it in Word, Google Docs or LibreOffice.",
];

const faqs = [
  {
    q: "Is my PDF uploaded to a server?",
    a: "No. The PDF is converted inside your browser, so your document never leaves your device.",
  },
  {
    q: "Will the Word file look exactly like the PDF?",
    a: "Not exactly. You get clean, editable text: headings become Word headings, lists become real lists and tables become Word tables, so it is easy to edit. Exact positions, fonts and pictures are not copied.",
  },
  {
    q: "Can I edit a resume or form I only have as a PDF?",
    a: "Yes. Convert it to Word, edit the text, then save it as PDF again from Word or with Image to PDF and Merge PDF.",
  },
  {
    q: "Does it work with scanned PDFs?",
    a: "Yes. Scanned pages are pictures, so choose Read with OCR to recognise the text first. The result is plain paragraphs, without headings or bold text.",
  },
  {
    q: "Does it open in Google Docs?",
    a: "Yes. The .docx file opens in Microsoft Word, Google Docs, LibreOffice and WPS Office.",
  },
];

export default function PdfToWordPage() {
  return (
    <ToolPage
      path="/pdf-to-word"
      title="PDF to Word"
      intro="Turn a PDF into an editable Word document with headings, lists and tables. Free, private and no sign-up."
      steps={steps}
      faqs={faqs}
    >
      <PdfToWordTool />
    </ToolPage>
  );
}
