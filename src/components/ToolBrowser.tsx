"use client";

// Homepage tool list: filter chips and the tool grid. The search text comes from the hero search box.
// Without any search or filter it shows PDF tools and image tools, most searched first.
import { useState } from "react";
import ToolCard from "@/components/ToolCard";
import { GROUP_LABEL, matchesSearch, toolsInGroup, type Tool } from "@/lib/tools";

type Filter = "all" | "pdf" | "image" | "exam";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All tools" },
  { value: "pdf", label: "PDF" },
  { value: "image", label: "Image" },
  { value: "exam", label: "Exam & ID forms" },
];

const GRID = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";

function Grid({ tools }: { tools: Tool[] }) {
  return (
    <div className={GRID}>
      {tools.map((t) => (
        <ToolCard key={t.href} tool={t} />
      ))}
    </div>
  );
}

export default function ToolBrowser({ query }: { query: string }) {
  const [filter, setFilter] = useState<Filter>("all");

  const ordered = [...toolsInGroup("pdf"), ...toolsInGroup("image")];
  const inFilter = (t: Tool) => filter === "all" || (filter === "exam" ? !!t.exam : t.group === filter);
  const examOrder = [...toolsInGroup("image"), ...toolsInGroup("pdf")];
  const q = query.trim();
  const results = (filter === "exam" ? examOrder : ordered).filter((t) => inFilter(t) && (!q || matchesSearch(t, q)));
  const sections = !q && (filter === "all" || filter === "pdf" || filter === "image");

  return (
    <section id="all-tools" aria-label="All tools" className="mt-10 scroll-mt-20 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="radiogroup" aria-label="Show" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                filter === f.value ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {sections ? (
        (["pdf", "image"] as const)
          .filter((g) => filter === "all" || filter === g)
          .map((g) => (
            <div key={g} className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                {GROUP_LABEL[g]}
              </h2>
              <Grid tools={toolsInGroup(g)} />
            </div>
          ))
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500" aria-live="polite">
            {q ? `${results.length} ${results.length === 1 ? "tool" : "tools"} found` : "For exam, job and ID applications"}
          </h2>
          {results.length > 0 ? (
            <Grid tools={results} />
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
              No tool matches &quot;{q}&quot;. Try a simpler word like &quot;compress&quot;, &quot;jpg&quot; or &quot;sign&quot;.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
