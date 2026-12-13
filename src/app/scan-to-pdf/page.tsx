import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import ScanDocumentTool from "@/components/tools/ScanDocumentTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Scan to PDF Online – Free Document Scanner, No App",
  description:
    "Turn phone photos of documents into a clean PDF. Finds the page edges, straightens it, removes shadows and makes it look like a scan, in colour or black & white. No app, no upload: it all happens in your browser.",
  path: "/scan-to-pdf",
});

const steps = [
  "Take a photo of each page with your phone, or drop photos you already have.",
  "Check the corners on each page and drag them to the page edges if needed.",
  "Pick a look: Auto colour, Grey or Black & white, and rotate pages if needed.",
  "Click Create PDF and download your scanned document.",
];

const faqs = [
  {
    q: "Do I need to install an app?",
    a: "No. It works in your phone's or computer's browser. On a phone, Take a photo opens the camera directly.",
  },
  {
    q: "Are my photos uploaded?",
    a: "No. Finding the page, straightening and cleaning up all happen on your device, so documents like ID cards, certificates or bank papers stay private.",
  },
  {
    q: "How do I get the best scan?",
    a: "Put the page on a darker surface, in even light, and fit the whole page in the photo. A small tilt is fine: the page is straightened automatically.",
  },
  {
    q: "Which look should I choose?",
    a: "Auto colour makes the paper white and keeps stamps, signatures and colour. Black & white looks like a photocopy and gives the smallest file, good for text. Grey is in between.",
  },
  {
    q: "Can I make the scanned PDF searchable?",
    a: "Yes. After creating the PDF, open it in OCR PDF to add a text layer, so you can search and copy the text.",
  },
];

export default function ScanToPdfPage() {
  return (
    <ToolPage
      path="/scan-to-pdf"
      title="Scan to PDF"
      intro="Turn phone photos of documents into a clean, straight PDF that looks scanned. No app and no upload."
      steps={steps}
      faqs={faqs}
    >
      <ScanDocumentTool />
    </ToolPage>
  );
}
