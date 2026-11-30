import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import UnlockPdfTool from "@/components/tools/UnlockPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Unlock PDF Online – Remove PDF Password Free",
  description:
    "Remove the password from bank statements, e-Aadhaar, payslips and other PDFs you can open, and lift printing or copying limits. Free, and your PDF never leaves your device.",
  path: "/unlock-pdf",
});

const steps = [
  "Drop a password-protected PDF into the upload box, or click Choose file.",
  "If the PDF asks for a password when you open it, type that password.",
  "Click Unlock PDF.",
  "Download the unlocked PDF. It opens without a password from now on.",
];

const faqs = [
  {
    q: "Is my PDF or password uploaded?",
    a: "No. The PDF is unlocked inside your browser, and the password is used only there. Neither is sent to a server.",
  },
  {
    q: "Can it unlock a PDF if I don't know the password?",
    a: "No. If a PDF asks for a password when you open it, you need that password. The tool removes a password you already know, so you don't have to type it every time. Only unlock files you own or have permission to use.",
  },
  {
    q: "My PDF opens fine but I can't print or copy text. Can this help?",
    a: "Yes. Some PDFs open without a password but block printing, copying or editing. Drop the file in and these restrictions are removed without a password.",
  },
  {
    q: "What are common passwords for bank statements and e-Aadhaar?",
    a: "Each sender sets its own rule, usually explained in the email that came with the statement. Banks often use a mix of your name, date of birth or customer ID. For e-Aadhaar, it is the first 4 letters of your name in capitals followed by your year of birth, for example SUNI1990.",
  },
  {
    q: "Does unlocking change the content or quality?",
    a: "No. Only the protection is removed. Text, images and layout stay exactly the same.",
  },
];

export default function UnlockPdfPage() {
  return (
    <ToolPage
      path="/unlock-pdf"
      title="Unlock PDF"
      intro="Remove the password from a PDF you can open, such as a bank statement or e-Aadhaar, and lift printing and copying limits. All inside your browser."
      steps={steps}
      faqs={faqs}
    >
      <UnlockPdfTool />
    </ToolPage>
  );
}
