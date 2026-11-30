"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { projects } from "@/lib/data";
import ProjectCard from "./ProjectCard";
import { PAINTS, PaintHeading } from "./paint/Motifs";

const FILTERS = [
  { id: "all", label: "All", color: PAINTS.yellow },
  { id: "research", label: "ML and research", color: PAINTS.pink },
  { id: "fullstack", label: "Full-stack", color: PAINTS.sky },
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
  const numbered = projects.map((p, i) => ({ p, n: i + 1 }));
  const visible = numbered.filter(({ p }) => matchesFilter(p, filter));
  const counts = Object.fromEntries(
    FILTERS.map((f) => [f.id, projects.filter((p) => matchesFilter(p, f.id)).length])
  ) as Record<FilterId, number>;

  return (
    <section id="projects" aria-labelledby="projects-heading" className="relative px-5 py-24 sm:px-10 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-2 lg:flex-row lg:items-end">
          <PaintHeading bangla="আমার কাজ" kicker="03 · selected work" title="Projects" id="projects-heading" color={PAINTS.yellow} />
          <div className="mb-10 flex flex-wrap items-center gap-2.5" role="tablist" aria-label="Filter projects">
            {FILTERS.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(f.id)}
                  className="plate plate-press flex h-10 items-center gap-2 rounded-xl px-4 text-[14px] font-extrabold text-ink"
                  style={{ background: on ? f.color : "var(--color-panel)" }}
                >
                  {f.label}
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink bg-panel px-1 text-[11px]">
                    {counts[f.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <motion.div layout className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {visible.map(({ p, n }) => (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, scale: 0.9, rotate: n % 2 ? 2 : -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 160, damping: 18 }}
                className={p.featured ? "md:col-span-2" : undefined}
              >
                <ProjectCard project={p} number={n} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
