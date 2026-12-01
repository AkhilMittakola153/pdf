import type { Metadata } from "next";
import ToolPage from "@/components/ToolPage";
import JoinImagesTool from "@/components/tools/JoinImagesTool";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Join Images Online – Combine Photos into One JPG",
  description:
    "Combine 2 to 10 photos into one image: side by side, one below another, or in a grid. Keep it under 50, 100 or 200 KB for forms. Free, and your photos never leave your device.",
  path: "/join-images",
});

const steps = [
  "Drop 2 to 10 images (JPG, PNG or WebP) into the upload box.",
  "Put them in order by dragging, or with the arrows next to each image.",
  "Choose Side by side, One below another or Grid of 2, and the space between them.",
  "Pick JPG or PNG, and a size limit if the form has one, then click Join.",
];

const faqs = [
  {
    q: "Are my photos uploaded?",
    a: "No. The images are joined inside your browser and never leave your device.",
  },
  {
    q: "How do I put the front and back of a document in one image?",
    a: "Add the front photo first and the back second, choose One below another (or Side by side for wide cards), then click Join.",
  },
  {
    q: "The form says the image must be under 100 KB. Can this help?",
    a: "Yes. Choose JPG and set Keep file size under to 100 KB. The tool lowers the quality, and only if needed the size, until the image fits.",
  },
  {
    q: "My photos are different sizes. Will they look uneven?",
    a: "No. Photos side by side are scaled to the same height, and photos one below another to the same width. They are only made smaller, never enlarged, so they stay sharp.",
  },
  {
    q: "Should I make a PDF instead?",
    a: "If the form accepts PDF, Image to PDF puts each photo on its own page. Use Join Images when the form wants a single picture.",
  },
];

export default function JoinImagesPage() {
  return (
    <ToolPage
      path="/join-images"
      title="Join Images"
      intro="Combine photos into one picture: side by side, one below another, or in a grid. Ideal when a form wants several documents as a single image."
      steps={steps}
      faqs={faqs}
    >
      <JoinImagesTool />
    </ToolPage>
  );
}
