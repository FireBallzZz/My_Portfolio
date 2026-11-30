"use client";

/** Rickshaw-art motif kit: everything on the page is built from these.
 *  Flowers bloom, tassels swing with scroll speed, headings paint in. */

import clsx from "clsx";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";

export const PAINTS = {
  red: "#d7263d",
  teal: "#12907e",
  yellow: "#f4c430",
  blue: "#2a5bd7",
  pink: "#ff4f9a",
  green: "#2f9e44",
  orange: "#ff7a1a",
  sky: "#5ec8f0",
  ink: "#1c1530",
  cream: "#fffaf0",
} as const;

export const PAINT_CYCLE = [
  PAINTS.red,
  PAINTS.teal,
  PAINTS.yellow,
  PAINTS.blue,
  PAINTS.pink,
  PAINTS.green,
];

const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* Flower — eight-petal rickshaw rose that blooms into view            */
/* ------------------------------------------------------------------ */

export function Flower({
  size = 40,
  petal = PAINTS.pink,
  core = PAINTS.yellow,
  className,
  delay = 0,
  spin = false,
}: {
  size?: number;
  petal?: string;
  core?: string;
  className?: string;
  delay?: number;
  spin?: boolean;
}) {
  return (
    <motion.svg
      viewBox="-20 -20 40 40"
      width={size}
      height={size}
      className={className}
      aria-hidden
      initial={{ scale: 0, rotate: -120, opacity: 0 }}
      whileInView={{ scale: 1, rotate: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ type: "spring", stiffness: 140, damping: 12, delay }}
    >
      <g className={spin ? "origin-center animate-[spin-slow_24s_linear_infinite]" : undefined}>
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-10"
            rx="5.2"
            ry="9"
            fill={petal}
            stroke={PAINTS.ink}
            strokeWidth="1.4"
            transform={`rotate(${i * 45})`}
          />
        ))}
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse
            key={`w${i}`}
            cx="0"
            cy="-10"
            rx="1.6"
            ry="4.5"
            fill="#fff"
            opacity="0.55"
            transform={`rotate(${i * 45 + 4})`}
          />
        ))}
      </g>
      <circle r="6" fill={core} stroke={PAINTS.ink} strokeWidth="1.4" />
      <circle r="2.2" fill={PAINTS.ink} />
    </motion.svg>
  );
}

/* ------------------------------------------------------------------ */
/* Leaf sprig — pairs with flowers in garlands                         */
/* ------------------------------------------------------------------ */

export function Leaf({ size = 26, color = PAINTS.green, className, rotate = 0 }: { size?: number; color?: string; className?: string; rotate?: number }) {
  return (
    <svg viewBox="-12 -12 24 24" width={size} height={size} className={className} style={{ transform: `rotate(${rotate}deg)` }} aria-hidden>
      <path d="M0 11 C-10 2 -6 -9 0 -11 C6 -9 10 2 0 11Z" fill={color} stroke={PAINTS.ink} strokeWidth="1.3" />
      <path d="M0 9 L0 -8" stroke={PAINTS.ink} strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Tassels (jhalor) — the fringe that hangs from every rickshaw hood.  */
/* They swing with scroll speed.                                       */
/* ------------------------------------------------------------------ */

export function Tassels({ count = 24, className }: { count?: number; className?: string }) {
  const { scrollY } = useScroll();
  const vel = useVelocity(scrollY);
  const swing = useSpring(useTransform(vel, [-3000, 0, 3000], [26, 0, -26]), {
    stiffness: 90,
    damping: 6,
    mass: 0.6,
  });
  return (
    <div className={clsx("pointer-events-none flex justify-between overflow-hidden px-1", className)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const c = PAINT_CYCLE[i % PAINT_CYCLE.length];
        return (
          <motion.div key={i} style={{ rotate: swing, originY: 0 }} className="shrink-0">
            <svg
              width="14"
              height="34"
              viewBox="0 0 14 34"
              className="sway"
              style={{ animationDelay: `${(i % 7) * -0.4}s`, animationDuration: `${2.6 + (i % 5) * 0.35}s` }}
            >
              <line x1="7" y1="0" x2="7" y2="8" stroke={PAINTS.ink} strokeWidth="1.2" />
              <circle cx="7" cy="10" r="3.6" fill={c} stroke={PAINTS.ink} strokeWidth="1.2" />
              <path d="M3 13 L2 32 M5 13 L5 33 M7 13 L7 34 M9 13 L9 33 M11 13 L12 32" stroke={c} strokeWidth="1.6" />
              <rect x="3.2" y="12.5" width="7.6" height="3" rx="1" fill={PAINTS.yellow} stroke={PAINTS.ink} strokeWidth="1" />
            </svg>
          </motion.div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hood band — stacked scallops in four paints: the section divider    */
/* ------------------------------------------------------------------ */

export function HoodBand({ className, tassels = true }: { className?: string; tassels?: boolean }) {
  const bands = [PAINTS.red, PAINTS.teal, PAINTS.yellow, PAINTS.blue];
  return (
    <div className={clsx("relative w-full", className)} aria-hidden>
      <div className="border-y-2 border-ink">
        {bands.map((c, i) => (
          <div key={c} className="relative h-3" style={{ background: c }}>
            {i < bands.length - 1 && (
              <div
                className="scallops absolute inset-x-0 top-full z-10"
                style={{ ["--sc" as string]: c, height: 10, backgroundSize: "20px 10px", backgroundImage: `radial-gradient(circle at 10px 0, ${c} 9px, transparent 9.5px)` }}
              />
            )}
          </div>
        ))}
      </div>
      {tassels && <Tassels className="absolute inset-x-0 top-full -mt-px" count={40} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Painted section heading — Bangla line + sign-lettered title that    */
/* wipes in like a brush stroke                                        */
/* ------------------------------------------------------------------ */

export function PaintHeading({
  bangla,
  title,
  color = PAINTS.red,
  id,
  kicker,
  className,
}: {
  bangla?: string;
  title: string;
  color?: string;
  id?: string;
  kicker?: string;
  className?: string;
}) {
  return (
    <div className={clsx("relative mb-10", className)}>
      {(bangla || kicker) && (
        <motion.p
          initial={{ opacity: 0, y: 10, rotate: -4 }}
          whileInView={{ opacity: 1, y: 0, rotate: -3 }}
          viewport={{ once: true, amount: 0.8 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="mb-2 flex items-baseline gap-3 text-ink"
        >
          {bangla && <span className="font-bangla text-[30px] leading-none" style={{ color: PAINTS.teal }}>{bangla}</span>}
          {kicker && <span className="font-mono text-[12px] text-muted">{kicker}</span>}
        </motion.p>
      )}
      <motion.h2
        id={id}
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        whileInView={{ clipPath: "inset(0 -6% -10% 0)" }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.9, ease: EASE }}
        className="sign text-[40px] leading-[1.05] sm:text-[56px] md:text-[68px]"
        style={{ color }}
      >
        {title}
      </motion.h2>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Enamel plate button                                                 */
/* ------------------------------------------------------------------ */

export function PlateButton({
  children,
  color = PAINTS.yellow,
  textColor = PAINTS.ink,
  href,
  onClick,
  className,
  cursorText,
  ariaLabel,
}: {
  children: React.ReactNode;
  color?: string;
  textColor?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
  cursorText?: string;
  ariaLabel?: string;
}) {
  const cls = clsx(
    "plate plate-press inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-extrabold",
    className
  );
  const style = { background: color, color: textColor };
  if (href) {
    const external = href.startsWith("http");
    return (
      <a href={href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} className={cls} style={style} data-cursor-text={cursorText} aria-label={ariaLabel}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} style={style} data-cursor-text={cursorText} aria-label={ariaLabel}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Dhaka rickshaw licence plate — used for the stats                   */
/* ------------------------------------------------------------------ */

export function LicencePlate({
  value,
  label,
  color = PAINTS.yellow,
  index = 0,
}: {
  value: React.ReactNode;
  label: string;
  color?: string;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: index % 2 ? 4 : -4 }}
      whileInView={{ opacity: 1, y: 0, rotate: index % 2 ? 1.5 : -1.5 }}
      whileHover={{ rotate: 0, y: -4 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ type: "spring", stiffness: 180, damping: 14, delay: index * 0.07 }}
      className="plate relative rounded-lg bg-panel p-1"
    >
      <span className="absolute left-2 top-2 h-2 w-2 rounded-full border-2 border-ink bg-[#c9ced6]" aria-hidden />
      <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-ink bg-[#c9ced6]" aria-hidden />
      <div className="rounded-md border-2 border-ink px-3 pb-3 pt-2 text-center" style={{ background: color }}>
        <div className="font-mono text-[10px] font-bold tracking-[0.2em] text-ink">ঢাকা · DHAKA</div>
        <div className="sign sign-sm mt-1 text-[34px] leading-none text-panel tabular-nums">{value}</div>
        <div className="mt-2 text-[12px] font-bold leading-tight text-ink">{label}</div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Painted panel — tin trim around enamel, the card of the site        */
/* ------------------------------------------------------------------ */

export function Panel({
  children,
  className,
  innerClassName,
  band,
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  /** colour of the painted band across the top */
  band?: string;
}) {
  return (
    <div className={clsx("plate rounded-2xl bg-panel", className)}>
      {band && (
        <div className="h-3 rounded-t-[14px] border-b-2 border-ink" style={{ background: band }} aria-hidden />
      )}
      <div className={clsx("p-5 sm:p-6", innerClassName)}>{children}</div>
    </div>
  );
}
