import type { Metadata } from "next";
import { ShieldCheck, Smartphone, Zap } from "lucide-react";
import Link from "next/link";
import HomeTools from "@/components/HomeTools";
import { jsonLd, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { GROUP_COLOR, popularTools } from "@/lib/tools";

const base = pageMeta({
  title: "Free PDF & Image Tools – Private, No Uploads",
  description:
    "Compress, merge, edit and sign PDFs, make passport photos and resize images for exam forms. Free tools that run in your browser, so your files are never uploaded.",
  path: "/",
});

// Home page uses the full title without the "| site name" suffix
export const metadata: Metadata = {
  ...base,
  title: { absolute: `${SITE.name} – Free PDF & Image Tools, Private and No Uploads` },
};

const websiteData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE.name,
  url: SITE.url,
};

const FEATURES = [
  { icon: ShieldCheck, title: "Private by design", text: "Files are processed on your device and never uploaded to a server." },
  { icon: Zap, title: "Fast and free", text: "No sign-up, no watermarks, no waiting in a queue." },
  { icon: Smartphone, title: "Works everywhere", text: "Use it on your phone, tablet or computer, in any modern browser." },
];

export default function HomePage() {
  const popular = (
    <nav aria-label="Popular tools" className="mx-auto mt-6 max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Popular</p>
      <ul className="mt-2 flex flex-wrap justify-center gap-2">
        {popularTools().map((t) => {
          const Icon = t.icon;
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3.5 text-sm font-medium text-slate-800 shadow-sm transition hover:border-blue-300 hover:shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span className={`flex h-7 w-7 items-center justify-center rounded-full ${GROUP_COLOR[t.group].tile}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {t.href === "/image-to-pdf" ? "JPG to PDF" : t.name.replace(" Maker", "")}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <div className="mx-auto max-w-6xl px-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(websiteData)} />

      <section className="pb-4 pt-10 text-center sm:pt-14">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Every PDF &amp; image tool you need
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
          Compress, merge, sign and convert in seconds. Free, no sign-up, and your files never leave your device.
        </p>
        <HomeTools popular={popular} />
      </section>

      <section className="mt-16 grid gap-6 sm:grid-cols-3" aria-label={`Why ${SITE.name}`}>
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="text-center">
            <Icon className="mx-auto h-8 w-8 text-blue-600" aria-hidden="true" />
            <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
