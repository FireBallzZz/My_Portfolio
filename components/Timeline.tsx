"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { timeline } from "@/lib/data";
import { Flower, PAINT_CYCLE, PAINTS, PaintHeading } from "./paint/Motifs";

/** The timeline is a road: a painted lane line fills in as you scroll and
 *  each milestone is a hand-painted roadside signboard. */
export default function Timeline() {
  const roadRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: roadRef, offset: ["start 0.75", "end 0.6"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  return (
    <section id="timeline" aria-labelledby="timeline-heading" className="relative px-5 py-24 sm:px-10 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-4xl">
        <PaintHeading bangla="পথচলা" kicker="04 · the road so far" title="Timeline" id="timeline-heading" color={PAINTS.green} />

        <div ref={roadRef} className="relative mt-6 pl-14 sm:pl-20">
          {/* the road */}
          <div className="absolute bottom-0 left-3 top-0 w-8 rounded-full border-2 border-ink bg-[#3a3550] sm:left-5" aria-hidden>
            <div
              className="absolute inset-x-0 top-0 mx-auto h-full w-1"
              style={{ backgroundImage: "linear-gradient(to bottom, #fffaf0 0 14px, transparent 14px 28px)", backgroundSize: "4px 28px" }}
            />
            <motion.div
              className="absolute inset-x-0 top-0 mx-auto w-1.5 origin-top rounded-full bg-yellow"
              style={{ scaleY: fill, height: "100%" }}
            />
          </div>

          <ol className="flex flex-col gap-12">
            {timeline.map((entry, i) => {
              const color = PAINT_CYCLE[i % PAINT_CYCLE.length];
              return (
                <motion.li
                  key={entry.id}
                  initial={{ opacity: 0, x: 60, rotate: i % 2 ? 4 : -4 }}
                  whileInView={{ opacity: 1, x: 0, rotate: i % 2 ? 1 : -1 }}
                  whileHover={{ rotate: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ type: "spring", stiffness: 110, damping: 14 }}
                  className="relative"
                >
                  {/* milestone flower on the road */}
                  <span className="absolute -left-[60px] top-2 sm:-left-[76px]">
                    <Flower size={36} petal={color} delay={0.1} />
                  </span>
                  {/* signpost */}
                  <span className="absolute -left-4 top-6 h-1 w-4 bg-ink" aria-hidden />
                  <div className="plate rounded-2xl bg-panel">
                    <div className="flex items-center justify-between gap-3 rounded-t-[14px] border-b-2 border-ink px-5 py-2" style={{ background: color }}>
                      <span className="font-mono text-[13px] font-bold text-ink">{entry.period}</span>
                      <span className="sign sign-sm text-[13px] text-panel">km {String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="p-5">
                      <h3 className="text-[21px] font-extrabold leading-tight text-ink">{entry.title}</h3>
                      <p className="mt-2 text-[15px] leading-6 text-ink/75">{entry.description}</p>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
