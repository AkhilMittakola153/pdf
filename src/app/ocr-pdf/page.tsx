import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import OcrPdfTool from "@/components/tools/OcrPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "OCR PDF Online – Make a Scanned PDF Searchable",
  description:
    "Turn a scanned PDF into a searchable PDF you can search, select and copy, in English, Hindi, Telugu, Tamil and more. Free, and your PDF never leaves your device.",
  path: "/ocr-pdf",
});

const steps = [
  "Drop a scanned PDF into the upload box, or click Choose file.",
  "Choose the language of the text (up to 3).",
  "Click Make PDF searchable and wait while each page is read.",
  "Open the new PDF and press Ctrl+F to search it, then download it.",
];

const faqs = [
  {
    q: "What does OCR PDF do?",
    a: "Scanned PDFs are pictures of pages, so you can't search or copy their text. OCR reads the words and adds an invisible text layer over each page. The PDF looks exactly the same, but now you can search, select and copy the text.",
  },
  {
    q: "Does it work with Indian languages?",
    a: "Yes: English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali and Gujarati. Choose up to 3 if the document mixes languages.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. OCR runs inside your browser and the PDF never leaves your device. Only the language data is downloaded, once, the first time you use a language.",
  },
  {
    q: "Will the quality or size of my PDF change?",
    a: "The pages are not changed or re-compressed. The file only grows a little because of the added text layer.",
  },
  {
    q: "Is the recognised text always correct?",
    a: "Usually close, but OCR can misread words in blurry, tilted or low-light scans. For the best result, scan in good light on a flat surface.",
  },
  {
    q: "I only want the text, not a PDF. What should I use?",
    a: "Use PDF to Text: it shows the recognised text so you can copy it or save it as a .txt file.",
  },
];

export default function OcrPdfPage() {
  return (
    <ToolPage
      path="/ocr-pdf"
      title="OCR PDF"
      intro="Make a scanned PDF searchable: find words with Ctrl+F, select and copy text. The pages look exactly the same, and everything stays on your device."
      steps={steps}
      faqs={faqs}
    >
      <OcrPdfTool />
    </ToolPage>
  );
}
