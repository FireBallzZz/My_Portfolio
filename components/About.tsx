"use client";

import { motion } from "framer-motion";
import { profile, stats, internships } from "@/lib/data";
import { Flower, LicencePlate, PAINTS, PaintHeading, Panel } from "./paint/Motifs";

const intern = internships[0];
const PLATE_COLORS = [PAINTS.yellow, PAINTS.sky, PAINTS.pink, PAINTS.green];

function Fact({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="font-mono text-[13px] text-muted">{k}</dt>
      <dd className="text-[15px] font-semibold text-ink">{children}</dd>
    </>
  );
}

export default function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className="relative px-5 py-24 sm:px-10 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <PaintHeading bangla="আমার কথা" kicker="01 · about me" title="About" id="about-heading" color={PAINTS.pink} />

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: 30, rotate: -1.5 }}
            whileInView={{ opacity: 1, y: 0, rotate: -0.6 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ type: "spring", stiffness: 90, damping: 16 }}
            className="relative"
          >
            <Flower size={64} className="absolute -left-6 -top-7 z-10" petal={PAINTS.red} />
            <Flower size={44} className="absolute -right-4 -top-5 z-10" petal={PAINTS.blue} delay={0.15} />
            <Panel band={PAINTS.pink} innerClassName="p-6 sm:p-8">
              <p className="text-[19px] font-medium leading-[32px] text-ink">{profile.bio.trim()}</p>
              <dl className="mt-7 grid grid-cols-[92px_1fr] gap-x-4 gap-y-2.5 border-t-2 border-dashed border-ink/25 pt-6">
                <Fact k="studying">B.Sc. CSE, {profile.university}</Fact>
                <Fact k="based in">{profile.location} · GMT+6</Fact>
                <Fact k="focus">Computer vision research, backend APIs, full-stack apps</Fact>
                <Fact k="open to">Research collaborations, backend and full-stack roles</Fact>
              </dl>
            </Panel>
          </motion.div>

          <div className="flex flex-col gap-10">
            <div className="grid grid-cols-2 gap-5">
              {stats.map((s, i) => (
                <LicencePlate key={s.label} index={i} value={`${s.value}${s.suffix}`} label={s.label} color={PLATE_COLORS[i % PLATE_COLORS.length]} />
              ))}
            </div>

            <motion.article
              initial={{ opacity: 0, y: 30, rotate: 1.5 }}
              whileInView={{ opacity: 1, y: 0, rotate: 0.6 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.1 }}
            >
              <Panel band={PAINTS.green}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="plate flex h-12 w-12 items-center justify-center rounded-xl bg-green" aria-hidden>
                      <span className="sign sign-sm text-[20px] leading-none text-yellow">E</span>
                    </span>
                    <div>
                      <h3 className="text-[17px] font-extrabold text-ink">{intern.role}</h3>
                      <p className="text-[14px] font-semibold text-muted">
                        {intern.company} · {intern.period}
                      </p>
                    </div>
                  </div>
                  <span className="plate rotate-3 rounded-md bg-yellow px-2 py-0.5 text-[12px] font-extrabold text-ink">done ✓</span>
                </div>
                <ul className="mt-5 flex flex-col gap-2.5">
                  {intern.bullets.slice(0, 3).map((b, i) => (
                    <li key={b} className="flex gap-3 text-[15px] leading-[23px] text-ink/85">
                      <span className="mt-[7px] h-2.5 w-2.5 shrink-0 rotate-45 border-2 border-ink" style={{ background: [PAINTS.red, PAINTS.teal, PAINTS.yellow][i] }} aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex flex-wrap gap-2 border-t-2 border-dashed border-ink/25 pt-4">
                  {intern.stack.map((t) => (
                    <span key={t} className="rounded-full border-2 border-ink bg-panel-2 px-3 py-0.5 text-[13px] font-bold text-ink">
                      {t}
                    </span>
                  ))}
                </div>
              </Panel>
            </motion.article>
          </div>
        </div>
      </div>
    </section>
  );
}
