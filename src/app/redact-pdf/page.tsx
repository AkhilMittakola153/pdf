import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import RedactPdfTool from "@/components/tools/RedactPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Redact PDF Online – Permanently Black Out Text",
  description:
    "Black out Aadhaar numbers, account details, addresses or signatures in a PDF so they are really removed, not just covered. Free, and your PDF never leaves your device.",
  path: "/redact-pdf",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Drag a box over each detail you want to hide. Use the arrows to go to other pages.",
  "Tap × on a box to remove it, or Undo to remove the last one.",
  "Click Redact, then open the new PDF and check every page before sharing it.",
];

const faqs = [
  {
    q: "Is the hidden text really removed?",
    a: "Yes. Every page with a box is redrawn as an image with the black boxes burned in, so the text and pictures underneath are not in the new file. They can't be copied, searched or uncovered by moving the box.",
  },
  {
    q: "How is this different from white-out in Edit PDF or from Crop PDF?",
    a: "White-out and cropping only cover or hide content; it is still inside the file and can be recovered. Redact PDF removes it, so use it for anything private.",
  },
  {
    q: "Will the rest of my PDF change?",
    a: "Pages without boxes are kept exactly as they are, and their text stays selectable. Pages with boxes become images, so their text can no longer be selected or searched.",
  },
  {
    q: "How do I mask my Aadhaar number?",
    a: "Draw a box over the first 8 digits and leave the last 4 visible. Many offices accept this masked copy. Check whether the place you're sending it to does.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. Redaction happens inside your browser, so your document never leaves your device.",
  },
];

export default function RedactPdfPage() {
  return (
    <ToolPage
      path="/redact-pdf"
      title="Redact PDF"
      intro="Permanently black out private details such as ID numbers, bank details or addresses before you share a PDF. The hidden content is removed, not just covered."
      steps={steps}
      faqs={faqs}
    >
      <RedactPdfTool />
    </ToolPage>
  );
}
