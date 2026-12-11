import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import PageNumbersTool from "@/components/tools/PageNumbersTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Add Page Numbers to PDF Online – Free and Private",
  description:
    "Number the pages of a PDF in seconds. Choose the position, style (1, Page 1, Page 1 of 10), size and first number, or skip the cover page. Your PDF never leaves your device.",
  path: "/add-page-numbers",
});

const steps = [
  "Drop a PDF into the upload box, or click Choose file.",
  "Pick where the numbers go, such as bottom centre or top right, and the style.",
  "Number all pages, skip the cover page, or choose pages, and set the first number.",
  "Check the preview, click Add page numbers, then download.",
];

const faqs = [
  {
    q: "Is my PDF uploaded to a server?",
    a: "No. The numbers are added inside your browser, so your document never leaves your device.",
  },
  {
    q: "How do I leave the cover page without a number?",
    a: "Choose Skip first page. Page 2 then shows the first number. To keep real page numbers (page 2 shows 2), set First number to 2.",
  },
  {
    q: "Can I start from a number other than 1?",
    a: "Yes. Type any whole number in First number, for example 25 when this PDF continues a longer report.",
  },
  {
    q: "Will the numbers be in the right place on landscape or rotated pages?",
    a: "Yes. Numbers are placed as you see the page, so they appear upright in the chosen position on portrait, landscape and rotated pages alike.",
  },
  {
    q: "Can I remove the numbers later?",
    a: "The numbers are drawn into the pages, so they can't simply be switched off. Your original file is not changed, so keep it if you may need an un-numbered copy.",
  },
];

export default function AddPageNumbersPage() {
  return (
    <ToolPage
      path="/add-page-numbers"
      title="Add Page Numbers"
      intro="Number your PDF pages in any corner, skip the cover page, or start from any number. Fast, free and private."
      steps={steps}
      faqs={faqs}
    >
      <PageNumbersTool />
    </ToolPage>
  );
}
