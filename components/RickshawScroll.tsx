"use client";

import { useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

/** A tiny hand-painted Dhaka rickshaw that rides a road along the bottom of
 *  the screen as you scroll: position = scroll progress, wheels and pedals
 *  turn with scroll distance, and it turns around when you scroll back up.
 *  Clicking it opens Rickshaw Run. */

// Rickshaw-hood bands, same palette as the game.
const BANDS = ["#d7263d", "#1b998b", "#f4d35e", "#2e86de"];

export const OPEN_GAME_EVENT = "open-rickshaw-run";

export default function RickshawScroll() {
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.6 });
  const left = useTransform(progress, (p) => `calc(${p} * (100vw - 88px) + 12px)`);
  const spin = useTransform(scrollY, (y) => y * 1.6);
  const legA = useTransform(scrollY, (y) => Math.sin(y / 18) * 28);
  const legB = useTransform(scrollY, (y) => -Math.sin(y / 18) * 28);
  const bob = useTransform(scrollY, (y) => Math.abs(Math.sin(y / 18)) * -0.8);
  const lane = useTransform(scrollY, (y) => `${-y * 0.6}px 0`);

  const velocity = useVelocity(scrollY);
  const [facingLeft, setFacingLeft] = useState(false);
  useMotionValueEvent(velocity, "change", (v) => {
    if (v < -40 && !facingLeft) setFacingLeft(true);
    else if (v > 40 && facingLeft) setFacingLeft(false);
  });

  if (reduce) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[55] h-12" aria-hidden="true">
      {/* road */}
      <motion.div
        className="absolute inset-x-0 bottom-[6px] h-px"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(233,234,242,0.22) 0 14px, transparent 14px 28px)",
          backgroundSize: "28px 1px",
          backgroundPosition: lane,
        }}
      />

      <motion.button
        type="button"
        tabIndex={-1}
        onClick={() => window.dispatchEvent(new Event(OPEN_GAME_EVENT))}
        data-cursor-text="ride"
        className="pointer-events-auto absolute bottom-[6px] h-10 w-16 cursor-pointer"
        style={{ left, y: bob }}
        whileHover={{ y: -3 }}
      >
        <svg
          viewBox="0 0 64 40"
          className="h-full w-full overflow-visible transition-transform duration-300"
          style={{ transform: facingLeft ? "scaleX(-1)" : undefined }}
        >
          <defs>
            <linearGradient id="hoodBands" x1="0" y1="0" x2="0" y2="1">
              {BANDS.flatMap((c, i) => [
                <stop key={`${c}a`} offset={i / BANDS.length} stopColor={c} />,
                <stop key={`${c}b`} offset={(i + 1) / BANDS.length} stopColor={c} />,
              ])}
            </linearGradient>
          </defs>

          {/* headlamp glow */}
          <ellipse cx="60" cy="34" rx="10" ry="2.5" fill="#fff1c9" opacity="0.18" />

          {/* frame */}
          <g stroke="#8a8fa3" strokeWidth="1.4" strokeLinecap="round" fill="none">
            <path d="M16 31 L40 27 L52 32" />
            <path d="M50 17 L52 32" />
            <path d="M46.5 17 L51.5 17" />
            <path d="M40 27 L39 20" />
          </g>

          {/* passenger seat + painted back panel */}
          <rect x="9" y="20.5" width="16" height="4" rx="1.2" fill="#b3202f" />
          <rect x="6.5" y="15" width="4" height="11" rx="1" fill="#ffd166" />
          <rect x="6.5" y="21" width="4" height="5" rx="0.6" fill="#1b998b" />

          {/* hood */}
          <path d="M6 22 Q5 5 25 6.5 L26.5 20 Z" fill="url(#hoodBands)" />
          <path d="M6 22 Q5 5 25 6.5" stroke="#f7f3e3" strokeWidth="0.8" fill="none" opacity="0.7" />

          {/* rider */}
          <g strokeLinecap="round">
            <motion.g style={{ rotate: legA, originX: 0.5, originY: 0 }}>
              <path d="M39 20 L40 27" stroke="#1f6f8b" strokeWidth="2.4" />
            </motion.g>
            <motion.g style={{ rotate: legB, originX: 0.5, originY: 0 }}>
              <path d="M39 20 L40 27" stroke="#17556b" strokeWidth="2.4" />
            </motion.g>
            <path d="M39 20 L44 11.5" stroke="#f2f2f2" strokeWidth="3" />
            <path d="M44 13 L48 17" stroke="#8d5a3b" strokeWidth="1.4" />
            <circle cx="45.2" cy="8.2" r="2.7" fill="#8d5a3b" />
            <path d="M42.6 7 L47.8 7" stroke="#d7263d" strokeWidth="1.6" />
          </g>

          {/* wheels */}
          {[
            { cx: 16, cy: 31, r: 7 },
            { cx: 52, cy: 32, r: 6 },
          ].map((w) => (
            <motion.g
              key={w.cx}
              style={{ rotate: spin, originX: 0.5, originY: 0.5 }}
            >
              <circle cx={w.cx} cy={w.cy} r={w.r} fill="none" stroke="#cfd3dc" strokeWidth="1.6" />
              <path
                d={`M${w.cx - w.r} ${w.cy} H${w.cx + w.r} M${w.cx} ${w.cy - w.r} V${w.cy + w.r}`}
                stroke="#cfd3dc"
                strokeWidth="0.6"
                opacity="0.7"
              />
              <circle cx={w.cx} cy={w.cy} r="1.2" fill="#d7263d" />
            </motion.g>
          ))}

          {/* headlamp */}
          <circle cx="53" cy="20" r="1.3" fill="#fff3c4" />
        </svg>
      </motion.button>
    </div>
  );
}
