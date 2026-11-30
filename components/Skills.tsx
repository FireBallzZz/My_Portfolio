import { skillGroups, projects, internships } from "@/lib/data";
import SectionTag from "./SectionTag";
import Reveal from "./Reveal";

// Skill names that appear under a different label in project tags.
const ALIASES: Record<string, string[]> = {
  "LLM Integration": ["LLM API"],
  "API Integration": ["API Integration"],
  "REST APIs": ["REST APIs"],
  "Schema Design": [],
};

/** Where a skill was actually used — derived from project tags and the
 *  internship stack, so it stays true as the data changes. */
function evidence(skill: string): string[] {
  const names = [skill, ...(ALIASES[skill] ?? [])].map((s) => s.toLowerCase());
  const used: string[] = [];
  for (const i of internships) {
    if (i.stack.some((t) => names.includes(t.toLowerCase()))) used.push(i.company);
  }
  for (const p of projects) {
    if (p.tags.some((t) => names.includes(t.toLowerCase()))) used.push(p.featured ? "Thesis" : p.title);
  }
  return used;
}

const EXPLORING = ["Transformers from scratch", "Three.js shaders", "Rustlings", "WebGPU"];

export default function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="relative px-5 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <SectionTag index="02" stage="features" title="Skills" id="skills-heading" />
        <p className="max-w-xl text-[16px] leading-[26px] text-muted">
          Each skill with the places I&rsquo;ve actually used it.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {skillGroups.map((g, gi) => (
            <Reveal key={g.label} delay={gi * 0.04}>
              <div className="h-full rounded-2xl border border-white/[0.08] bg-panel p-5 sm:p-6">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[16px] font-medium text-ink">{g.label}</h3>
                  <span className="font-mono text-[12px] tabular-nums text-muted">
                    {g.skills.length}
                  </span>
                </div>
                <ul className="mt-4 divide-y divide-white/[0.06]">
                  {g.skills.map((s) => {
                    const used = evidence(s);
                    return (
                      <li key={s} className="grid grid-cols-[minmax(0,140px)_1fr] items-baseline gap-4 py-2.5">
                        <span className="text-[14px] text-ink">{s}</span>
                        <span className="truncate text-[13px] text-muted" title={used.join(", ")}>
                          {used.length ? used.join(", ") : "coursework and side projects"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        <p className="mt-6 text-[14px] text-muted">
          <span className="text-ink">Currently exploring:</span> {EXPLORING.join(", ")}
        </p>
      </div>
    </section>
  );
}
