"use client";

// Homepage: big search box first, then Popular tools and a slim "drop a file" strip,
// then the full tool grid. While searching, the results move straight under the box.
import { useState } from "react";
import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import HomeDropzone from "@/components/HomeDropzone";
import ToolBrowser from "@/components/ToolBrowser";

export default function HomeTools({ popular }: { popular: ReactNode }) {
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";

  return (
    <>
      <div className="mx-auto mt-8 max-w-2xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What do you want to do? e.g. compress, jpg, aadhaar"
            aria-label="Search tools"
            enterKeyHint="search"
            className="w-full rounded-2xl border border-slate-300 bg-white py-4 pl-12 pr-12 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15 sm:text-lg"
          />
          {searching && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {!searching && (
        <>
          {popular}
          <div className="mx-auto mt-5 max-w-2xl">
            <HomeDropzone />
          </div>
        </>
      )}

      <div className="text-left">
        <ToolBrowser query={query} />
      </div>
    </>
  );
}
