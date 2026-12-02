import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import RepairPdfTool from "@/components/tools/RepairPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Repair PDF Online – Fix Damaged or Corrupted PDFs",
  description:
    "Fix a PDF that won't open or that a website rejects as damaged. Rebuilds the file structure, or recovers the readable pages. Free, and your PDF never leaves your device.",
  path: "/repair-pdf",
});

const steps = [
  "Drop the damaged PDF into the upload box, or click Choose file.",
  "Repairing starts right away: the file is checked and rebuilt.",
  "Open the repaired PDF to check it, then download it.",
];

const faqs = [
  {
    q: "What kind of damage can it fix?",
    a: "Most often a broken internal index, which makes apps or upload forms say the file is damaged even though the pages are fine. These are rebuilt with text and images kept as they were. If a file is badly cut off, for example by an interrupted download, the pages that can still be read are recovered as images.",
  },
  {
    q: "Can every PDF be repaired?",
    a: "No. If most of the file is missing, there is nothing left to recover. Download it again from the original email or website if you can.",
  },
  {
    q: "It says no damage was found, but a form still rejects my PDF. Why?",
    a: "The form may have a different rule, such as a size limit or no password. Try Compress PDF for size, or Unlock PDF if it has a password. The rebuilt copy can also help with fussy upload forms.",
  },
  {
    q: "Is my PDF uploaded?",
    a: "No. The PDF is checked and repaired inside your browser and never leaves your device.",
  },
];

export default function RepairPdfPage() {
  return (
    <ToolPage
      path="/repair-pdf"
      title="Repair PDF"
      intro="Fix a PDF that won't open or that an app or upload form says is damaged. Everything happens in your browser."
      steps={steps}
      faqs={faqs}
    >
      <RepairPdfTool />
    </ToolPage>
  );
}
