import { ArrowUpRight } from "lucide-react";
import clsx from "clsx";
import type { Project } from "@/lib/data";
import { ProjectMock } from "./ProjectMock";

function ProjectLinks({ links }: { links: Project["links"] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {links.map((link) => {
        const href = link.href.trim();
        if (!href || href === "#") {
          return (
            <span key={link.label} className="text-[13px] text-muted/70" title="Not public yet">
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
            className="group/link inline-flex items-center gap-1 text-[13px] text-ink transition-colors duration-150 hover:text-cyan"
          >
            {link.label}
            <ArrowUpRight
              size={14}
              strokeWidth={1.5}
              className="text-muted transition-[color,transform] duration-150 group-hover/link:-translate-y-px group-hover/link:translate-x-px group-hover/link:text-cyan"
            />
          </a>
        );
      })}
    </div>
  );
}

/** The signature: each project's facts as a mono "run config" line. */
function RunConfig({ project }: { project: Project }) {
  return (
    <dl className="grid grid-cols-[52px_1fr] gap-x-3 gap-y-1 font-mono text-[12px] leading-5">
      <dt className="text-muted">type</dt>
      <dd className="text-ink/80">{project.category.replace(/ · /g, ", ")}</dd>
      <dt className="text-muted">stack</dt>
      <dd className="text-ink/80">{project.tags.join(", ")}</dd>
      <dt className="text-muted">year</dt>
      <dd className="tabular-nums text-ink/80">{project.year}</dd>
    </dl>
  );
}

export default function ProjectCard({
  project,
  number,
}: {
  project: Project;
  number: number;
}) {
  const featured = !!project.featured;

  return (
    <article
      className={clsx(
        "group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-panel transition-colors duration-150 hover:border-white/[0.14]",
        featured && "lg:grid lg:grid-cols-[1.25fr_1fr]"
      )}
    >
      <div className={clsx("p-2", featured ? "lg:p-2" : "h-[176px]")}>
        <ProjectMock id={project.id} />
      </div>

      <div className={clsx("flex flex-1 flex-col gap-5 p-6", featured && "lg:p-8")}>
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-mono text-[12px] tabular-nums text-muted">
              {String(number).padStart(2, "0")}
            </span>
            {featured && (
              <span className="font-mono text-[12px] text-cyan">thesis · in progress</span>
            )}
          </div>
          <h3
            className={clsx(
              "mt-3 font-display font-medium tracking-tight text-ink",
              featured ? "text-[28px] leading-[1.15] sm:text-[32px]" : "text-[22px] leading-tight"
            )}
          >
            {project.title}
          </h3>
          <p className="mt-2 text-[15px] text-violet-soft/90">{project.tagline}</p>
        </div>

        <p
          className={clsx(
            "text-[14px] leading-[22px] text-muted",
            !featured && "line-clamp-3"
          )}
        >
          {project.description}
        </p>

        <RunConfig project={project} />

        <div className="mt-auto border-t border-white/[0.07] pt-4">
          <ProjectLinks links={project.links} />
        </div>
      </div>
    </article>
  );
}
