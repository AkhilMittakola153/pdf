import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import ProtectPdfTool from "@/components/tools/ProtectPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Protect PDF with Password Online – Free, AES-256",
  description:
    "Add a password to a PDF so only people you share it with can open it, and optionally block printing, copying or editing. Free, AES-256, and your PDF never leaves your device.",
  path: "/protect-pdf",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Type a password twice (at least 6 characters).",
  "Optionally tick Block printing, Block copying or Block editing.",
  "Click Protect PDF and download the protected file.",
];

const faqs = [
  {
    q: "How secure is the password protection?",
    a: "The PDF is encrypted with AES-256, the strongest standard PDF encryption. Without the password the content can't be read. Use a long password that is hard to guess.",
  },
  {
    q: "Is my PDF or password uploaded?",
    a: "No. The PDF is encrypted inside your browser, and the password never leaves your device.",
  },
  {
    q: "I forgot the password. Can you recover it?",
    a: "No. We never see or store your password, so it can't be recovered. Keep a copy of the original file, or write the password down somewhere safe.",
  },
  {
    q: "What do the printing, copying and editing limits do?",
    a: "People who open the PDF with the password can read it, but most PDF readers won't let them print, copy or edit it. Some apps ignore these limits, so rely on the password for real protection.",
  },
  {
    q: "How do I remove the password later?",
    a: "Use Unlock PDF and type the password once. You get a copy that opens without a password.",
  },
];

export default function ProtectPdfPage() {
  return (
    <ToolPage
      path="/protect-pdf"
      title="Protect PDF"
      intro="Add a password to your PDF so only people you share it with can open it, such as a payslip, ID copy or bank statement before emailing it."
      steps={steps}
      faqs={faqs}
    >
      <ProtectPdfTool />
    </ToolPage>
  );
}
