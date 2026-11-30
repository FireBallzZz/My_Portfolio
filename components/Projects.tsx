"use client";

import { useState } from "react";
import clsx from "clsx";
import { projects } from "@/lib/data";
import SectionTag from "./SectionTag";
import ProjectCard from "./ProjectCard";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "research", label: "ML and research" },
  { id: "fullstack", label: "Full-stack" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

function isResearch(p: (typeof projects)[number]) {
  const c = p.category.toLowerCase();
  return c.includes("machine learning") || c.includes("research");
}

function matchesFilter(p: (typeof projects)[number], filter: FilterId) {
  if (filter === "research") return isResearch(p);
  if (filter === "fullstack") return !isResearch(p);
  return true;
}

export default function Projects() {
  const [filter, setFilter] = useState<FilterId>("all");
  // Numbering follows the list order so it never skips.
  const numbered = projects.map((p, i) => ({ p, n: i + 1 }));
  const visible = numbered.filter(({ p }) => matchesFilter(p, filter));
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.id, projects.filter((p) => matchesFilter(p, f.id)).length])
  ) as Record<FilterId, number>;

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="relative px-5 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <SectionTag index="03" stage="inference" title="Selected work" id="projects-heading" />
          <div
            className="mb-5 flex items-center gap-1 rounded-[10px] border border-white/[0.07] bg-panel p-1"
            role="tablist"
            aria-label="Filter projects"
          >
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={clsx(
                  "flex h-8 items-center gap-2 rounded-md px-3 text-[13px] transition-colors duration-150",
                  filter === f.id
                    ? "bg-panel-2 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-muted hover:text-ink"
                )}
              >
                {f.label}
                <span className="font-mono text-[11px] tabular-nums text-muted">{counts[f.id]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map(({ p, n }) => (
            <div key={p.id} className={p.featured ? "md:col-span-2" : undefined}>
              <ProjectCard project={p} number={n} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
