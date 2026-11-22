import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import ImageToTextTool from "@/components/tools/ImageToTextTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Image to Text (OCR) – Copy Text from Photos Free, Hindi & Telugu Too",
  description:
    "Copy text from photos, screenshots and scanned pages with OCR, in English, Hindi, Telugu, Tamil and more. Runs on your device, nothing is uploaded. Free.",
  path: "/image-to-text",
});

const steps = [
  "Add one or more photos, screenshots or scans that contain text.",
  "Pick the language of the text (up to 3).",
  "Tap Get text and wait a few seconds per image.",
  "Copy the text or download it as a .txt file.",
];

const faqs = [
  {
    q: "Which languages are supported?",
    a: "English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali and Gujarati. You can choose up to 3 at once for documents that mix languages.",
  },
  {
    q: "Is my image uploaded to a server?",
    a: "No. OCR runs in your browser on your own device. The only download is the language data for the OCR engine, the first time you use a language.",
  },
  {
    q: "How accurate is it?",
    a: "Clear, straight, well-lit printed text is read very accurately. Handwriting, blurry photos and unusual fonts produce more mistakes, so always check names, numbers and dates.",
  },
  {
    q: "Can I get text from a scanned PDF?",
    a: "Yes. Use PDF to Text: when it finds a scanned PDF, it offers OCR for the pages.",
  },
];

export default function ImageToTextPage() {
  return (
    <ToolPage
      path="/image-to-text"
      title="Image to Text (OCR)"
      intro="Copy the text from photos, screenshots and scans, in English and Indian languages. Private: OCR runs on your device and your images are never uploaded."
      steps={steps}
      faqs={faqs}
    >
      <ImageToTextTool />
    </ToolPage>
  );
}
