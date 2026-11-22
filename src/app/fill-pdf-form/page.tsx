import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import FillPdfTool from "@/components/tools/FillPdfTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Fill PDF Form Online Free – Type into Fillable PDFs",
  description:
    "Fill in fillable PDF forms right on the page: text boxes, checkboxes, options and dropdowns. Lock the answers and download. Free, and your form never leaves your device.",
  path: "/fill-pdf-form",
});

const steps = [
  "Add a fillable PDF form.",
  "Tap each highlighted box on the page and type your answer, tick boxes or pick options.",
  "Optionally tick Lock the answers so nobody can change them.",
  "Tap Download filled PDF.",
];

const faqs = [
  {
    q: "What is a fillable PDF?",
    a: "A PDF with built-in form fields you can type into, often made by banks, colleges and offices. If a PDF has no fields, use Edit PDF to type anywhere on it instead.",
  },
  {
    q: "Can I type in Hindi, Telugu or other Indian languages?",
    a: "Not in form fields: PDF forms use a standard font that only supports English letters, numbers and common symbols. Write \"Rs.\" instead of ₹. The tool warns you before saving.",
  },
  {
    q: "What does Lock the answers do?",
    a: "It turns the filled fields into normal text on the page, so the answers can't be changed later. This is a good choice before submitting a form.",
  },
  {
    q: "Is my form uploaded?",
    a: "No. The PDF is filled inside your browser and never leaves your device, so personal details stay private.",
  },
];

export default function FillPdfFormPage() {
  return (
    <ToolPage
      path="/fill-pdf-form"
      title="Fill PDF Form"
      intro="Type into fillable PDF forms right on the page, tick boxes and choose options, then download the completed form. Free and private."
      steps={steps}
      faqs={faqs}
    >
      <FillPdfTool />
    </ToolPage>
  );
}
