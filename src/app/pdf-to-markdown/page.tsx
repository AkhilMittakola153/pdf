import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import PdfToMarkdownTool from "@/components/tools/PdfToMarkdownTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "PDF to Markdown Converter – Free, Online, Private",
  description:
    "Convert a PDF to Markdown with headings, bold and italic, lists, tables and links. Copy it or download a .md file. Free, and your PDF never leaves your device.",
  path: "/pdf-to-markdown",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Check the result in Preview, or switch to Markdown to see the source.",
  "Optionally keep page breaks or keep headers and footers.",
  "Click Copy Markdown, or Download .md to save it.",
];

const faqs = [
  {
    q: "What is converted?",
    a: "Headings (from larger or bold text), paragraphs, bold and italic words, bullet and numbered lists, simple tables and web links. Repeated headers, footers and page numbers are removed so they don't interrupt the text.",
  },
  {
    q: "What is Markdown used for?",
    a: "It's plain text with simple formatting marks. Notes apps such as Obsidian and Notion, GitHub, documentation sites and AI chat tools all read it, so it's an easy way to reuse a PDF's content.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. The PDF is read and converted inside your browser and never leaves your device.",
  },
  {
    q: "Does it work with scanned PDFs?",
    a: "Yes, with OCR: the words are read first, in English or 8 Indian languages. Because a scan has no font information, the result is plain paragraphs without headings or bold text.",
  },
  {
    q: "Why do some parts look different from the PDF?",
    a: "A PDF stores where each piece of text goes on the page, not what it means. Structure is worked out from sizes, fonts and positions, which works well for most documents. Complex layouts, tables and formulas may need a little tidying.",
  },
];

export default function PdfToMarkdownPage() {
  return (
    <ToolPage
      path="/pdf-to-markdown"
      title="PDF to Markdown"
      intro="Turn a PDF into clean Markdown with headings, lists, tables and links, ready for notes apps, GitHub or AI tools. Everything happens in your browser."
      steps={steps}
      faqs={faqs}
    >
      <PdfToMarkdownTool />
    </ToolPage>
  );
}
