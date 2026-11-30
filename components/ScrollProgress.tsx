"use client";

import { motion, useScroll, useSpring } from "framer-motion";

/** Reading progress as a painted stripe in the four hood colours. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  return (
    <motion.div
      className="fixed inset-x-0 top-0 z-[60] h-1.5 origin-left border-b-2 border-ink"
      style={{
        scaleX,
        background: "linear-gradient(90deg, #d7263d 0 25%, #12907e 25% 50%, #f4c430 50% 75%, #2a5bd7 75%)",
      }}
      aria-hidden="true"
    />
  );
}
