// Footer: brand, privacy line and site links. Tools are on the homepage and in the header menu.
import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE } from "@/lib/site";

const LINKS = [
  { name: "All tools", href: "/#all-tools" },
  { name: "Guides", href: "/guides" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
  { name: "Privacy Policy", href: "/privacy-policy" },
  { name: "Terms", href: "/terms" },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="flex items-center gap-2 font-bold text-slate-900">
            <Logo className="h-7 w-7" />
            {SITE.name}
          </p>
          <p className="mt-2 max-w-sm text-sm text-slate-600">Free PDF and image tools. Your files never leave your device.</p>
        </div>
        <nav aria-label="Site">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-slate-600 hover:text-blue-700">
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {SITE.name}
      </p>
    </footer>
  );
}
