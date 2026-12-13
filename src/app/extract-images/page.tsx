import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import ExtractImagesTool from "@/components/tools/ExtractImagesTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Extract Images from PDF – Save All Pictures Free",
  description:
    "Save every photo, logo and picture inside a PDF as separate PNG or JPG files, or download them all as a ZIP. Free and private: your PDF never leaves your device.",
  path: "/extract-images",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Wait a moment while the pictures inside the PDF are found.",
  "Download images one by one, or all at once as a ZIP (PNG or smaller JPG).",
];

const faqs = [
  {
    q: "Is my PDF uploaded?",
    a: "No. The images are taken out inside your browser, so your file never leaves your device.",
  },
  {
    q: "Are the images in their original quality?",
    a: "Yes. Each image is saved at the full size stored in the PDF. PNG keeps it exact, including transparency; JPG makes smaller files.",
  },
  {
    q: "Why are some things on the page not extracted?",
    a: "Only pictures embedded in the PDF are extracted. Text, tables and charts drawn with lines aren't images. To save a whole page as a picture, use PDF to Image.",
  },
  {
    q: "Why is a logo listed only once?",
    a: "A picture repeated on many pages, like a logo in the header, is the same image, so it's listed once instead of filling the list with copies.",
  },
];

export default function ExtractImagesPage() {
  return (
    <ToolPage
      path="/extract-images"
      title="Extract Images from PDF"
      intro="Save every picture inside a PDF as its own PNG or JPG file, or all at once as a ZIP. Free and private."
      steps={steps}
      faqs={faqs}
    >
      <ExtractImagesTool />
    </ToolPage>
  );
}
