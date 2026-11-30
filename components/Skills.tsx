"use client";

import { motion } from "framer-motion";
import { skillGroups, projects, internships } from "@/lib/data";
import { Flower, PAINTS, PaintHeading, Panel } from "./paint/Motifs";

const GROUP_COLORS = [PAINTS.sky, PAINTS.orange, PAINTS.pink, PAINTS.green];
const BANGLA: Record<string, string> = {
  Frontend: "ফ্রন্টএন্ড",
  Backend: "ব্যাকএন্ড",
  "Machine Learning": "মেশিন লার্নিং",
  Tooling: "টুলস",
};

const ALIASES: Record<string, string[]> = { "LLM Integration": ["LLM API"] };

/** Where each skill was actually used — derived from project tags and the
 *  internship stack, so it stays true as the data changes. */
function usedIn(skill: string): string[] {
  const names = [skill, ...(ALIASES[skill] ?? [])].map((s) => s.toLowerCase());
  const out: string[] = [];
  for (const i of internships) if (i.stack.some((t) => names.includes(t.toLowerCase()))) out.push(i.company);
  for (const p of projects) if (p.tags.some((t) => names.includes(t.toLowerCase()))) out.push(p.featured ? "Thesis" : p.title);
  return out;
}

const EXPLORING = ["Transformers from scratch", "Three.js shaders", "Rustlings", "WebGPU"];

export default function Skills() {
  return (
    <section id="skills" aria-labelledby="skills-heading" className="relative px-5 py-24 sm:px-10 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <PaintHeading bangla="দক্ষতা" kicker="02 · the toolbox" title="Skills" id="skills-heading" color={PAINTS.blue} />

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          {skillGroups.map((g, gi) => {
            const color = GROUP_COLORS[gi % GROUP_COLORS.length];
            return (
              <motion.div
                key={g.label}
                initial={{ opacity: 0, y: 40, rotate: gi % 2 ? 3 : -3 }}
                whileInView={{ opacity: 1, y: 0, rotate: gi % 2 ? 0.8 : -0.8 }}
                whileHover={{ rotate: 0, y: -4 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ type: "spring", stiffness: 110, damping: 15, delay: (gi % 2) * 0.08 }}
                className="relative"
              >
                <Flower size={40} className="absolute -right-3 -top-4 z-10" petal={color} delay={0.2} />
                <Panel band={color} className="h-full">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="sign sign-sm text-[22px] leading-none" style={{ color }}>
                      {g.label}
                    </h3>
                    <span className="font-bangla text-[20px] leading-none text-muted">{BANGLA[g.label]}</span>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2.5">
                    {g.skills.map((s, si) => {
                      const used = usedIn(s);
                      return (
                        <motion.li
                          key={s}
                          initial={{ scale: 0, rotate: -12 }}
                          whileInView={{ scale: 1, rotate: si % 2 ? 1.5 : -1.5 }}
                          whileHover={{ scale: 1.08, rotate: 0 }}
                          viewport={{ once: true }}
                          transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.15 + si * 0.05 }}
                          className="group relative"
                        >
                          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-panel px-3.5 py-1.5 text-[14px] font-bold text-ink shadow-[2px_2px_0_#1c1530]">
                            {s}
                            {used.length > 0 && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink px-1 text-[10px] font-extrabold" style={{ background: color }}>
                                {used.length}
                              </span>
                            )}
                          </span>
                          {used.length > 0 && (
                            <span className="plate pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-max max-w-[220px] -translate-x-1/2 scale-90 rounded-lg bg-yellow px-2.5 py-1.5 text-[12px] font-bold leading-snug text-ink opacity-0 transition-[opacity,transform] duration-150 group-hover:scale-100 group-hover:opacity-100">
                              Used in {used.join(", ")}
                            </span>
                          )}
                        </motion.li>
                      );
                    })}
                  </ul>
                </Panel>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0, x: -30, rotate: -3 }}
          whileInView={{ opacity: 1, x: 0, rotate: -1.5 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
          className="plate mt-10 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-teal px-5 py-3 text-panel"
        >
          <span className="sign sign-sm text-[15px] text-yellow">Now learning</span>
          <span className="text-[15px] font-bold">{EXPLORING.join(" · ")}</span>
        </motion.div>
      </div>
    </section>
  );
}
