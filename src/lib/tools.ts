// Single list of all tools. Header, homepage, footer, related tools and
// "next step" buttons all read from here.
import { Combine, FilePen, Frame, IdCard, User, PenLine, Crop, FileType, ScanText, ClipboardList, Contrast, FileImage, Images, LayoutGrid, Maximize2, Minimize2, PenTool, RefreshCw, Stamp, RotateCw, Scaling, Scissors, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ToolGroup = "pdf" | "image";

export type Tool = {
  name: string;
  href: string;
  description: string; // homepage card
  short: string; // menus and buttons
  icon: LucideIcon;
  group: ToolGroup; // colour and menu section
  accepts: ToolGroup; // which files the tool takes
  multiple: boolean; // takes several files?
  rank: number; // order within its group: 1 = most searched. Give new tools a rank instead of reordering the list.
  popular?: boolean; // shown in the quick row under the homepage drop zone
  isNew?: boolean; // "New" badge (remove after a month or two)
  exam?: boolean; // in the "Exam & ID forms" filter
  keywords?: string; // extra words for the tool search
};

export const TOOLS: Tool[] = [
  {
    name: "Image to PDF",
    href: "/image-to-pdf",
    description: "Turn JPG, PNG or WebP images into a single PDF.",
    short: "Turn JPG, PNG or WebP into a PDF",
    icon: FileImage,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 1,
    popular: true,
    keywords: "jpg png photo to pdf convert scan",
  },
  {
    name: "ID Card Print",
    href: "/id-card-print",
    description: "Aadhaar, PAN or any ID: front and back on one A4 page at real size.",
    short: "Both sides of an ID card on one A4 page",
    icon: IdCard,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 7,
    isNew: true,
    exam: true,
    keywords: "aadhaar pan voter licence print a4",
  },
  {
    name: "Passport Photo Maker",
    href: "/passport-photo",
    description: "Passport, visa and stamp size photos, or exact pixel and KB sizes for exam forms.",
    short: "Passport size and exam form photos",
    icon: User,
    group: "image",
    accepts: "image",
    multiple: false,
    rank: 4,
    popular: true,
    isNew: true,
    exam: true,
    keywords: "photo exam ssc upsc visa size",
  },
  {
    name: "Signature Resize",
    href: "/signature-resize",
    description: "Clean a signature photo: remove background and shadows, resize to the KB a form needs.",
    short: "Clean signature, any size and KB",
    icon: PenLine,
    group: "image",
    accepts: "image",
    multiple: false,
    rank: 6,
    isNew: true,
    exam: true,
    keywords: "sign kb background remove",
  },
  {
    name: "Crop Image",
    href: "/crop-image",
    description: "Crop JPG, PNG or WebP to free, square, 16:9, story or a custom ratio.",
    short: "Crop to any shape or ratio",
    icon: Crop,
    group: "image",
    accepts: "image",
    multiple: false,
    rank: 5,
    isNew: true,
    keywords: "cut trim square",
  },
  {
    name: "PDF to Text",
    href: "/pdf-to-text",
    description: "Extract the text from a PDF to copy or save as .txt, with OCR for scanned PDFs.",
    short: "Copy all text out of a PDF",
    icon: FileType,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 10,
    isNew: true,
    keywords: "copy extract text ocr txt",
  },
  {
    name: "Image to Text (OCR)",
    href: "/image-to-text",
    description: "Copy text from photos, screenshots and scans in English and Indian languages.",
    short: "Copy text from photos (OCR)",
    icon: ScanText,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 8,
    isNew: true,
    keywords: "ocr copy text photo screenshot",
  },
  {
    name: "Fill PDF Form",
    href: "/fill-pdf-form",
    description: "Type into fillable PDF forms, tick boxes, choose options and download.",
    short: "Fill in fillable PDF forms",
    icon: ClipboardList,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 7,
    isNew: true,
    keywords: "form fields application fillable",
  },
  {
    name: "Grayscale PDF",
    href: "/grayscale-pdf",
    description: "Convert a colour PDF to black and white, or clean up faded scans.",
    short: "Colour PDF to black and white",
    icon: Contrast,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 14,
    isNew: true,
    keywords: "black and white b&w grey gray print",
  },
  {
    name: "AI Summarizer",
    href: "/summarize-pdf",
    description: "Get the key points of a long PDF in seconds, on your device when possible.",
    short: "Key points of a PDF in seconds",
    icon: Sparkles,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 11,
    keywords: "ai summary summarise key points",
  },
  {
    name: "Edit PDF",
    href: "/edit-pdf",
    description: "Add text, white-out mistakes, highlight, draw and insert images.",
    short: "Add text, white-out, highlight, draw",
    icon: FilePen,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 3,
    keywords: "type text white-out correct change",
  },
  {
    name: "Sign PDF",
    href: "/sign-pdf",
    description: "Draw, type or upload your signature and place it on a PDF.",
    short: "Draw, type or upload a signature",
    icon: PenTool,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 4,
    popular: true,
    keywords: "signature e-sign",
  },
  {
    name: "Compress PDF",
    href: "/compress-pdf",
    description: "Make PDFs smaller for email and uploads by shrinking images.",
    short: "Reduce PDF file size",
    icon: Minimize2,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 1,
    popular: true,
    exam: true,
    keywords: "reduce size kb mb smaller shrink",
  },
  {
    name: "PDF to Image",
    href: "/pdf-to-image",
    description: "Export PDF pages as high-quality JPG or PNG images.",
    short: "Export pages as JPG or PNG",
    icon: Images,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 6,
    keywords: "jpg png convert pages pictures",
  },
  {
    name: "Merge PDF",
    href: "/merge-pdf",
    description: "Combine several PDFs into one, in the order you choose.",
    short: "Combine PDFs in any order",
    icon: Combine,
    group: "pdf",
    accepts: "pdf",
    multiple: true,
    rank: 2,
    popular: true,
    keywords: "combine join add pdfs together",
  },
  {
    name: "Add Watermark",
    href: "/watermark-pdf",
    description: "Stamp text like CONFIDENTIAL or DRAFT across your PDF pages.",
    short: "Stamp CONFIDENTIAL, DRAFT and more",
    icon: Stamp,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 12,
    keywords: "stamp confidential draft",
  },
  {
    name: "Organize PDF",
    href: "/organize-pdf",
    description: "Reorder, delete and rotate pages visually, then save.",
    short: "Reorder, delete and rotate pages",
    icon: LayoutGrid,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 8,
    keywords: "reorder delete arrange pages",
  },
  {
    name: "Split PDF",
    href: "/split-pdf",
    description: "Extract pages or split a PDF into several smaller files.",
    short: "Extract pages or split into parts",
    icon: Scissors,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 5,
    keywords: "extract pages separate cut",
  },
  {
    name: "Resize PDF",
    href: "/resize-pdf",
    description: "Change page size to A4, Letter, A3 and more.",
    short: "Change page size to A4, Letter…",
    icon: Scaling,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 13,
    keywords: "a4 letter page size",
  },
  {
    name: "Crop PDF",
    href: "/crop-pdf",
    description: "Trim margins or cut pages down to the area you need.",
    short: "Trim margins and crop pages",
    icon: Frame,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 15,
    isNew: true,
    keywords: "trim margin cut page area",
  },
  {
    name: "Rotate PDF",
    href: "/rotate-pdf",
    description: "Turn sideways or upside-down pages the right way up.",
    short: "Rotate all or single pages",
    icon: RotateCw,
    group: "pdf",
    accepts: "pdf",
    multiple: false,
    rank: 9,
    keywords: "turn sideways upside down",
  },
  {
    name: "Convert Image",
    href: "/convert-image",
    description: "Convert between JPG, PNG and WebP in bulk.",
    short: "JPG, PNG and WebP, any direction",
    icon: RefreshCw,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 9,
    keywords: "webp png jpg format",
  },
  {
    name: "Compress Image",
    href: "/compress-image",
    description: "Shrink photos to a target size like 100 KB for forms and uploads.",
    short: "Reduce image size, e.g. under 100 KB",
    icon: Minimize2,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 2,
    popular: true,
    exam: true,
    keywords: "reduce photo size kb shrink",
  },
  {
    name: "Resize Image",
    href: "/resize-image",
    description: "Change image dimensions, format and quality.",
    short: "Change pixels, format and quality",
    icon: Maximize2,
    group: "image",
    accepts: "image",
    multiple: true,
    rank: 3,
    exam: true,
    keywords: "pixels dimensions width height",
  },
];

export const GROUP_LABEL: Record<ToolGroup, string> = { pdf: "PDF tools", image: "Image tools" };

/** Tailwind colour classes per group: PDF = blue, Image = green */
export const GROUP_COLOR: Record<ToolGroup, { tile: string; tileHover: string }> = {
  pdf: { tile: "bg-blue-50 text-blue-600", tileHover: "group-hover:bg-blue-600 group-hover:text-white" },
  image: { tile: "bg-emerald-50 text-emerald-600", tileHover: "group-hover:bg-emerald-600 group-hover:text-white" },
};

export const toolsInGroup = (g: ToolGroup) => TOOLS.filter((t) => t.group === g).sort((a, b) => a.rank - b.rank);

/** Quick-access tools for the homepage, in a fixed order. */
const POPULAR_ORDER = ["/compress-pdf", "/merge-pdf", "/image-to-pdf", "/compress-image", "/passport-photo", "/sign-pdf"];
export const popularTools = () =>
  POPULAR_ORDER.map((h) => TOOLS.find((t) => t.href === h)).filter((t): t is Tool => !!t && !!t.popular);

/** Does a tool match the search text? Every word must appear in its name, descriptions or keywords. */
export function matchesSearch(t: Tool, query: string) {
  const hay = `${t.name} ${t.short} ${t.description} ${t.keywords ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
