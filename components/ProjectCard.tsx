"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import clsx from "clsx";
import type { Project } from "@/lib/data";
import { ProjectMock } from "./ProjectMock";
import { Flower, PAINT_CYCLE, PAINTS } from "./paint/Motifs";

function ProjectLinks({ links }: { links: Project["links"] }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {links.map((link) => {
        const href = link.href.trim();
        if (!href || href === "#") {
          return (
            <span
              key={link.label}
              className="inline-flex h-9 items-center rounded-lg border-2 border-dashed border-ink/40 px-3 text-[13px] font-bold text-ink/50"
              title="Not public yet"
            >
              {link.label} · soon
            </span>
          );
        }
        const external = href.startsWith("http");
        return (
          <a
            key={link.label}
            href={href}
            target={external ? "_blank" : undefined}
            rel={external ? "noreferrer" : undefined}
            data-cursor-text="open"
            className="plate plate-press inline-flex h-9 items-center gap-1 rounded-lg bg-panel px-3 text-[13px] font-extrabold text-ink"
          >
            {link.label}
            <ArrowUpRight size={15} strokeWidth={2.5} />
          </a>
        );
      })}
    </div>
  );
}

/** Each project is a painted rickshaw panel; its preview plays on a little
 *  tin-framed "TV" screen, kept in the night palette. */
export default function ProjectCard({ project, number }: { project: Project; number: number }) {
  const featured = !!project.featured;
  const color = featured ? PAINTS.red : PAINT_CYCLE[(number + 1) % PAINT_CYCLE.length];

  return (
    <motion.article
      whileHover={{ y: -6, rotate: number % 2 ? 0.6 : -0.6 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className={clsx("plate group relative flex h-full flex-col rounded-2xl bg-panel", featured && "lg:grid lg:grid-cols-[1.25fr_1fr]")}
    >
      {featured && <Flower size={54} className="absolute -left-5 -top-6 z-10" petal={PAINTS.pink} />}

      <div
        className={clsx(
          "border-b-2 border-ink p-3",
          featured ? "rounded-t-[14px] lg:rounded-l-[14px] lg:rounded-tr-none lg:border-b-0 lg:border-r-2" : "rounded-t-[14px]"
        )}
        style={{ background: color }}
      >
        <div className="tin rounded-xl p-2">
          <div className={clsx("theme-night overflow-hidden rounded-lg border-2 border-ink", featured ? "" : "h-[168px]")}>
            <ProjectMock id={project.id} />
          </div>
        </div>
      </div>

      <div className={clsx("flex flex-1 flex-col gap-4 p-6", featured && "lg:p-8")}>
        <div className="flex items-center justify-between gap-3">
          <span
            className="sign sign-sm flex h-9 min-w-9 items-center justify-center rounded-lg border-2 border-ink px-1.5 text-[15px] text-panel"
            style={{ background: color }}
          >
            {String(number).padStart(2, "0")}
          </span>
          {featured ? (
            <span className="plate -rotate-2 rounded-md bg-yellow px-2.5 py-0.5 text-[12px] font-extrabold text-ink">
              thesis · in progress
            </span>
          ) : (
            <span className="font-mono text-[12px] text-muted">{project.year}</span>
          )}
        </div>

        <div>
          <h3 className={clsx("font-extrabold leading-tight tracking-tight text-ink", featured ? "text-[30px] sm:text-[36px]" : "text-[24px]")}>
            {project.title}
          </h3>
          <p className="mt-1.5 text-[15px] font-bold" style={{ color: featured ? PAINTS.red : PAINTS.teal }}>
            {project.tagline}
          </p>
        </div>

        <p className={clsx("text-[15px] leading-6 text-ink/75", !featured && "line-clamp-3")}>{project.description}</p>

        <div className="flex flex-wrap gap-2">
          {project.tags.map((t) => (
            <span key={t} className="rounded-full border-2 border-ink bg-panel-2 px-2.5 py-0.5 text-[12px] font-bold text-ink">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-auto border-t-2 border-dashed border-ink/25 pt-4">
          <ProjectLinks links={project.links} />
        </div>
      </div>
    </motion.article>
  );
}
