"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/** A short boot loader. Plays once on first visit (or whenever localStorage
 *  has no portfolio entry yet) so the visitor sees the brand before the
 *  page reveals. Skipped for reduced-motion and for repeat visitors. */
export default function Loader() {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(true); // start as done to avoid hydration flash on repeat visits
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;

    try {
      if (window.localStorage.getItem("forhad-visited")) return;
    } catch {
      /* private mode — show loader */
    }
    queueMicrotask(() => setDone(false));

    document.body.style.overflow = "hidden";
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setDone(true);
          document.body.style.overflow = "";
          try {
            window.localStorage.setItem("forhad-visited", "1");
          } catch {
            /* ignore */
          }
        }, 250);
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = "";
    };
  }, [reduceMotion]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          className="page-texture fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-void"
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <div className="font-bangla text-[44px] leading-none text-teal">স্বাগতম</div>
          <div className="sign text-[28px] text-red">Painting the rickshaw</div>
          <div className="plate relative h-5 w-64 overflow-hidden rounded-full bg-panel sm:w-80">
            <div
              className="absolute inset-y-0 left-0 border-r-2 border-ink"
              style={{
                width: `${progress}%`,
                background: "linear-gradient(90deg, #d7263d 0 25%, #12907e 25% 50%, #f4c430 50% 75%, #2a5bd7 75%)",
                backgroundSize: "256px 100%",
              }}
            />
          </div>
          <div className="font-mono text-[14px] font-bold text-ink">
            {String(progress).padStart(3, "0")}%
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}