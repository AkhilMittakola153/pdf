import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import CropPdfTool from "@/components/tools/CropPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Crop PDF Online – Trim Margins and Cut PDF Pages",
  description:
    "Crop PDF pages to the area you need, trim white margins automatically, and crop all pages or just some. Free, lossless and private: your PDF never leaves your device.",
  path: "/crop-pdf",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Drag the box over the area you want to keep, or click Fit to content to trim the white margins.",
  "Choose whether to crop all pages, this page, or the pages you type.",
  "Click Crop, then open or download your cropped PDF.",
];

const faqs = [
  {
    q: "Is my PDF uploaded to a server?",
    a: "No. Cropping happens inside your browser, so your document never leaves your device.",
  },
  {
    q: "Does cropping reduce quality?",
    a: "No. Only the visible area of each page changes. Text, images and fonts stay exactly the same, and text remains selectable.",
  },
  {
    q: "Is the cropped part deleted?",
    a: "No, it is hidden. Every PDF reader shows only the cropped area, but the content outside it is still inside the file. To remove private information before sharing a document, use Redact PDF instead.",
  },
  {
    q: "Can I crop only some pages?",
    a: "Yes. Choose This page, or Choose pages and type page numbers such as 1-3, 5. The box is placed in the same position on each page you choose.",
  },
  {
    q: "Will the file size get smaller?",
    a: "Usually not, because the hidden content stays in the file. To make the PDF smaller, use Compress PDF after cropping.",
  },
];

export default function CropPdfPage() {
  return (
    <ToolPage
      path="/crop-pdf"
      title="Crop PDF"
      intro="Cut PDF pages down to the area you need or trim white margins. Crop every page or just some, with no quality loss."
      steps={steps}
      faqs={faqs}
    >
      <CropPdfTool />
    </ToolPage>
  );
}
