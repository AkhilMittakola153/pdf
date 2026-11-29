import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SITE } from "@/lib/site";

// Google AdSense publisher ID (also in public/ads.txt)
const ADSENSE_CLIENT = "ca-pub-3235769856383010";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url), // turns relative links like "/og-image.png" into full URLs
  title: {
    default: `${SITE.name} – Free PDF & Image Tools, Private and No Uploads`,
    template: `%s | ${SITE.name}`,
  },
  description:
    "Free PDF and image tools: compress, merge, edit and sign PDFs, make passport photos and more. Files are processed in your browser and never uploaded.",
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: "en_US",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
  formatDetection: { telephone: false, email: false, address: false },
  other: { "google-adsense-account": ADSENSE_CLIENT }, // lets AdSense verify the site
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Plain <script> as Google recommends (next/script adds a data-nscript attribute AdSense warns about).
            async: downloads in the background and doesn't block the page. */}
        <script
          async
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:shadow"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
