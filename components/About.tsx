import { profile, stats, internships } from "@/lib/data";
import SectionTag from "./SectionTag";
import Reveal from "./Reveal";

const intern = internships[0];

function Fact({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{k}</dt>
      <dd className="text-ink/85">{children}</dd>
    </>
  );
}

export default function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="relative px-5 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <SectionTag index="01" stage="embedding" title="About" id="about-heading" />

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <Reveal>
            <p className="max-w-2xl text-[18px] leading-[30px] text-ink/90">
              {profile.bio.trim()}
            </p>

            <dl className="mt-8 grid max-w-xl grid-cols-[88px_1fr] gap-x-4 gap-y-2 border-t border-white/[0.07] pt-6 font-mono text-[13px] leading-6">
              <Fact k="studying">B.Sc. CSE, {profile.university}</Fact>
              <Fact k="based in">{profile.location} · GMT+6</Fact>
              <Fact k="focus">Computer vision research, backend APIs, full-stack apps</Fact>
              <Fact k="open to">Research collaborations, backend and full-stack roles</Fact>
            </dl>
          </Reveal>

          <div className="flex flex-col gap-10">
            <Reveal delay={0.05}>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
                {stats.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse border-l border-white/[0.09] pl-4">
                    <dt className="mt-2 text-[13px] text-muted">{s.label}</dt>
                    <dd className="font-display text-[32px] font-medium leading-none tabular-nums text-ink">
                      {s.value}
                      {s.suffix}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <Reveal delay={0.1}>
              <article className="rounded-2xl border border-white/[0.08] bg-panel p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#4cc38a]/15 font-display text-[16px] font-medium text-[#4cc38a]"
                      aria-hidden
                    >
                      E
                    </span>
                    <div>
                      <h3 className="text-[15px] font-medium text-ink">{intern.role}</h3>
                      <p className="text-[13px] text-muted">
                        {intern.company} · {intern.period}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[12px] text-muted">completed</span>
                </div>
                <ul className="mt-5 flex flex-col gap-2">
                  {intern.bullets.slice(0, 3).map((b) => (
                    <li key={b} className="flex gap-3 text-[14px] leading-[22px] text-muted">
                      <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-white/30" aria-hidden />
                      {b}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 border-t border-white/[0.07] pt-4 font-mono text-[12px] text-ink/70">
                  {intern.stack.join(", ")}
                </p>
              </article>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
