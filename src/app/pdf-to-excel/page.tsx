import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import PdfToExcelTool from "@/components/tools/PdfToExcelTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Bank Statement PDF to Excel – Free Converter, No Upload",
  description:
    "Convert a bank statement PDF (SBI, HDFC, ICICI, Axis, Kotak and more) to Excel or CSV, with a balance check on every row. Tables from any PDF work too. Your statement never leaves your device.",
  path: "/pdf-to-excel",
});

const steps = [
  "Drop your bank statement PDF, or any PDF with a table, into the upload box.",
  "If the statement has a password, type it in. It's used only in your browser.",
  "Check the preview and the balance check, which confirms each row adds up.",
  "Download the Excel (.xlsx) or CSV file.",
];

const faqs = [
  {
    q: "Is my bank statement uploaded anywhere?",
    a: "No. The statement is read inside your browser, so your transactions, account number and password never leave your device. Most other converters upload your statement to their servers.",
  },
  {
    q: "Which banks does it work with?",
    a: "It reads the column headings (such as Date, Narration, Withdrawal, Deposit and Balance) rather than relying on one bank's layout, so it works with statements downloaded from net banking of most Indian banks, including SBI, HDFC, ICICI, Axis and Kotak.",
  },
  {
    q: "What is the balance check?",
    a: "For each transaction we check that the balance equals the previous balance minus the debit plus the credit. If every row passes, nothing was missed or misread. If a row doesn't, it is highlighted so you can compare it with the PDF.",
  },
  {
    q: "My statement PDF has a password. What is it?",
    a: "Banks usually send the password in the same email as the statement, often a mix of your name, date of birth or customer ID. Type it in when asked; it's only used to open the file in your browser.",
  },
  {
    q: "Can I convert a scanned statement?",
    a: "Scanned pages are pictures with no text. Run the file through OCR PDF first to make it searchable, then convert it here. Results from scans are less reliable, so check the balance check carefully.",
  },
  {
    q: "Does it work for PDFs that aren't bank statements?",
    a: "Yes. For other PDFs, tables with lined-up columns, such as price lists or mark sheets, are saved to Excel, one sheet per table.",
  },
];

export default function PdfToExcelPage() {
  return (
    <ToolPage
      path="/pdf-to-excel"
      title="Bank Statement PDF to Excel"
      intro="Turn bank statement transactions, or any PDF table, into an Excel or CSV file, with a balance check on every row. Free and private."
      steps={steps}
      faqs={faqs}
    >
      <PdfToExcelTool />
    </ToolPage>
  );
}
