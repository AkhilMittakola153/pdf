import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import PdfToTextTool from "@/components/tools/PdfToTextTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "PDF to Text – Copy or Extract Text from PDF Free",
  description:
    "Extract all the text from a PDF in seconds: copy it or download a .txt file. Choose pages, open password-protected PDFs. Free, and the PDF never leaves your device.",
  path: "/pdf-to-text",
});

const steps = [
  "Add your PDF. If it has a password, type it to open the file.",
  "The text of every page appears in the box, with page numbers.",
  "Optionally choose pages, like 1-3, 5, or turn off page numbers.",
  "Tap Copy text, or Download .txt to save it.",
];

const faqs = [
  {
    q: "Why is no text found in my PDF?",
    a: "The PDF is probably scanned: each page is a picture, so there is no text layer. The tool then offers OCR (optical character recognition), which reads the text from the page images on your device.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. The text is read inside your browser and the file never leaves your device, so it's safe for statements and personal documents.",
  },
  {
    q: "Does it keep the formatting?",
    a: "It keeps lines and paragraphs, but not fonts, colours or images. Tables and two-column layouts may come out in a different order.",
  },
  {
    q: "Can it open password-protected PDFs?",
    a: "Yes, if you know the password. It's used only in your browser to open the file.",
  },
];

export default function PdfToTextPage() {
  return (
    <ToolPage
      path="/pdf-to-text"
      title="PDF to Text"
      intro="Pull all the text out of a PDF to copy, edit or save as a .txt file. Free, fast and private: your PDF never leaves your device."
      steps={steps}
      faqs={faqs}
    >
      <PdfToTextTool />
    </ToolPage>
  );
}
