import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import GrayscalePdfTool from "@/components/tools/GrayscalePdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Convert PDF to Black and White (Grayscale) Free",
  description:
    "Turn a colour PDF into grayscale or high-contrast black and white to save ink and meet submission rules. Cleans up faded scans too. Free, and nothing is uploaded.",
  path: "/grayscale-pdf",
});

const steps = [
  "Add a colour PDF.",
  "Choose Grayscale to keep all shades, or High contrast for crisp black text on white paper.",
  "Pick Standard or High quality and tap Convert to grayscale.",
  "Download the black-and-white PDF.",
];

const faqs = [
  {
    q: "What's the difference between Grayscale and High contrast?",
    a: "Grayscale keeps every shade, so photos and charts look natural. High contrast turns the paper white and the text dark, which makes faded or yellowed scans much clearer, but photos lose detail.",
  },
  {
    q: "Can I still select the text afterwards?",
    a: "No. Each page is redrawn as a grey image. If you need the text later, use PDF to Text with OCR on the converted file.",
  },
  {
    q: "Will the file get smaller?",
    a: "Scanned and photo-heavy PDFs usually get smaller. Small PDFs that are mostly typed text can get larger, because the text becomes an image.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. The conversion happens in your browser and the file never leaves your device.",
  },
];

export default function GrayscalePdfPage() {
  return (
    <ToolPage
      path="/grayscale-pdf"
      title="Grayscale PDF"
      intro="Convert a colour PDF to black and white to save ink, meet submission rules or clean up faded scans. Free and private."
      steps={steps}
      faqs={faqs}
    >
      <GrayscalePdfTool />
    </ToolPage>
  );
}
