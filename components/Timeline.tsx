import { timeline } from "@/lib/data";
import SectionTag from "./SectionTag";
import Reveal from "./Reveal";

export default function Timeline() {
  const lastDone = timeline.length - 2; // the final entry is still ahead
  return (
    <section
      id="timeline"
      aria-labelledby="timeline-heading"
      className="relative px-5 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28"
    >
      <div className="mx-auto max-w-4xl">
        <SectionTag index="04" stage="training_log" title="Timeline" id="timeline-heading" />

        <ol className="relative mt-12 border-l border-white/[0.09] pl-8 sm:pl-10">
          {timeline.map((entry, i) => (
            <li key={entry.id} className="relative pb-12 last:pb-0">
              <span
                className={
                  "absolute -left-[37px] top-1.5 h-2.5 w-2.5 rounded-full border sm:-left-[45px] " +
                  (i === lastDone
                    ? "border-cyan bg-cyan"
                    : i > lastDone
                      ? "border-white/30 bg-void"
                      : "border-white/40 bg-white/40")
                }
                aria-hidden
              />
              <Reveal>
                <p className="font-mono text-[13px] text-muted">{entry.period}</p>
                <h3 className="mt-1.5 font-display text-[20px] font-medium text-ink sm:text-[22px]">
                  {entry.title}
                </h3>
                <p className="mt-2 max-w-xl text-[15px] leading-6 text-muted">{entry.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
