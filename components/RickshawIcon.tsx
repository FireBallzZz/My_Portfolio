/** A small hand-painted Dhaka rickshaw, side view, facing right. Wheels
 *  spin while a parent with the `group` class is hovered. */

const BANDS = ["#d7263d", "#12907e", "#f4c430", "#2a5bd7"];

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g
      className="origin-center transition-transform duration-700 [transform-box:fill-box] group-hover:rotate-[360deg]"
    >
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1c1530" strokeWidth="1.8" />
      <circle cx={cx} cy={cy} r={r - 1.6} fill="none" stroke="#c9ced6" strokeWidth="0.8" />
      <path d={`M${cx - r} ${cy} H${cx + r} M${cx} ${cy - r} V${cy + r}`} stroke="#1c1530" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r="1.3" fill="#d7263d" />
    </g>
  );
}

export default function RickshawIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 44" className={className} aria-hidden>
      <defs>
        <linearGradient id="ri-hood" x1="0" y1="0" x2="0" y2="1">
          {BANDS.flatMap((c, i) => [
            <stop key={`${c}a`} offset={i / BANDS.length} stopColor={c} />,
            <stop key={`${c}b`} offset={(i + 1) / BANDS.length} stopColor={c} />,
          ])}
        </linearGradient>
      </defs>
      {/* frame */}
      <g stroke="#1c1530" strokeWidth="1.5" strokeLinecap="round" fill="none">
        <path d="M15 34 L40 30 L53 35" />
        <path d="M50 19 L53 35" />
        <path d="M47 19 L52.5 19" />
        <path d="M40 30 L39 22" />
      </g>
      {/* seat + painted back board */}
      <rect x="8.5" y="22" width="17" height="4.2" rx="1.2" fill="#b3202f" stroke="#1c1530" strokeWidth="0.8" />
      <rect x="6" y="26.5" width="7" height="8" rx="1" fill="#f4c430" stroke="#1c1530" strokeWidth="0.8" />
      <rect x="6" y="31" width="7" height="3.5" fill="#d7263d" />
      {/* hood */}
      <path d="M6 24 Q5 6 26 7.5 L27.5 22 Z" fill="url(#ri-hood)" stroke="#1c1530" strokeWidth="1" />
      <path d="M8 9 L8 13 M12 8 L12 12 M16 7.5 L16 11.5 M20 7.3 L20 11.3" stroke="#f4c430" strokeWidth="1.2" strokeLinecap="round" />
      {/* rider */}
      <g strokeLinecap="round">
        <path d="M39 22 L41 30" stroke="#1f6f8b" strokeWidth="2.6" />
        <path d="M39 22 L45 12.5" stroke="#f2f2f2" strokeWidth="3.2" />
        <path d="M45 14 L49 19" stroke="#8d5a3b" strokeWidth="1.5" />
        <circle cx="46" cy="9" r="2.8" fill="#8d5a3b" />
        <path d="M43.2 7.6 L48.8 7.6" stroke="#d7263d" strokeWidth="1.7" />
      </g>
      <Wheel cx={15} cy={34} r={7.5} />
      <Wheel cx={53} cy={35} r={6.5} />
      <circle cx="54.5" cy="21" r="1.4" fill="#fff3c4" stroke="#1c1530" strokeWidth="0.6" />
    </svg>
  );
}
