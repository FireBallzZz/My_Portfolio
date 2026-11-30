/** Small, code-drawn previews of each project. Neutral surfaces and one
 *  accent; only the attention framework (the featured research) gets a rich
 *  rendering. Server-safe: no hooks, no client JS. */

const ACCENT = "#22d3ee";
const POS = "#4cc38a";
const NEG = "#e5484d";

function Surface({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={
        "relative h-full w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#0a0c13] " +
        className
      }
    >
      {children}
    </div>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-[11px] text-muted">{children}</span>;
}

/* ------------------------------------------------------------------ */
/* Featured: classroom frame with pose keypoints + per-signal scores   */
/* ------------------------------------------------------------------ */

const SIGNALS = [
  { label: "Face", model: "ResNet50 + CBAM", v: 0.82 },
  { label: "Head pose", model: "6DRepNet", v: 0.71 },
  { label: "Gaze", model: "L2CS-Net", v: 0.64 },
  { label: "Posture", model: "YOLOv8-Pose", v: 0.88 },
];

// Fused attention over a 60-second window — dips at ~0:34 (state-aware drop).
const TRACE = [
  0.78, 0.8, 0.79, 0.81, 0.83, 0.82, 0.8, 0.79, 0.77, 0.74, 0.69, 0.61, 0.52,
  0.48, 0.5, 0.57, 0.66, 0.72, 0.76, 0.78, 0.77,
];

function Student({ x, y, s = 1, dim = false }: { x: number; y: number; s?: number; dim?: boolean }) {
  // Simplified COCO skeleton: head, shoulders, elbows, wrists, hips.
  const p = {
    head: [0, -34],
    ls: [-14, -18],
    rs: [14, -18],
    le: [-20, -2],
    re: [19, -1],
    lw: [-10, 8],
    rw: [9, 9],
    lh: [-9, 14],
    rh: [9, 14],
  } as const;
  const P = (k: keyof typeof p) => [x + p[k][0] * s, y + p[k][1] * s];
  const bones: [keyof typeof p, keyof typeof p][] = [
    ["ls", "rs"], ["ls", "le"], ["le", "lw"], ["rs", "re"], ["re", "rw"],
    ["ls", "lh"], ["rs", "rh"], ["lh", "rh"],
  ];
  const c = dim ? "rgba(233,234,242,0.35)" : ACCENT;
  return (
    <g>
      <circle cx={x} cy={y - 34 * s} r={9 * s} fill="none" stroke={c} strokeWidth={1.2} />
      {bones.map(([a, b]) => {
        const [x1, y1] = P(a);
        const [x2, y2] = P(b);
        return <line key={a + b} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={1.2} />;
      })}
      {(Object.keys(p) as (keyof typeof p)[]).filter((k) => k !== "head").map((k) => {
        const [cx, cy] = P(k);
        return <circle key={k} cx={cx} cy={cy} r={1.8} fill={c} />;
      })}
    </g>
  );
}

export function MockAttention() {
  const w = 200;
  const h = 44;
  const pts = TRACE.map((v, i) => `${(i / (TRACE.length - 1)) * w},${h - (v - 0.4) / 0.5 * h}`).join(" ");
  return (
    <Surface className="grid grid-cols-1 sm:grid-cols-[1.35fr_1fr]">
      {/* Camera frame */}
      <div className="relative min-h-[220px] border-b border-white/[0.07] sm:border-b-0 sm:border-r">
        <svg viewBox="0 0 320 220" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <linearGradient id="room" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#141826" />
              <stop offset="1" stopColor="#0b0d15" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill="url(#room)" />
          {/* desks */}
          {[150, 196].map((y) => (
            <rect key={y} x="18" y={y} width="284" height="5" rx="2" fill="rgba(233,234,242,0.06)" />
          ))}
          <Student x={70} y={136} s={0.9} dim />
          <Student x={160} y={132} s={1} />
          <Student x={250} y={136} s={0.9} dim />
          <Student x={112} y={184} s={1.05} dim />
          <Student x={208} y={184} s={1.05} dim />
          {/* tracked subject box + gaze ray */}
          <rect x="132" y="84" width="56" height="70" rx="3" fill="none" stroke={ACCENT} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="160" y1="98" x2="214" y2="64" stroke={ACCENT} strokeWidth="1" opacity="0.7" />
          <circle cx="214" cy="64" r="2.5" fill={ACCENT} />
        </svg>
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-black/50 px-2 py-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e5484d]" />
          <span className="font-mono text-[11px] text-ink">cam_02 · 00:34</span>
        </div>
        <div className="absolute bottom-3 left-3 rounded-md bg-black/50 px-2 py-1 font-mono text-[11px] text-ink">
          student_07 · tracked
        </div>
      </div>

      {/* Signals + fused trace */}
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          {SIGNALS.map((s) => (
            <div key={s.label} className="grid grid-cols-[72px_1fr_32px] items-center gap-2">
              <span className="text-[12px] text-ink">{s.label}</span>
              <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-white/40" style={{ width: `${s.v * 100}%` }} />
              </div>
              <span className="text-right font-mono text-[11px] tabular-nums text-muted">{s.v.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-muted">Fused attention</span>
            <span className="font-mono text-[13px] tabular-nums text-ink">
              0.48 <span className="text-[#e5484d]">drop</span>
            </span>
          </div>
          <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-12 w-full" preserveAspectRatio="none" aria-hidden>
            <line x1="0" y1={h - (0.6 - 0.4) / 0.5 * h} x2={w} y2={h - (0.6 - 0.4) / 0.5 * h} stroke="rgba(233,234,242,0.12)" strokeDasharray="2 3" />
            <polyline points={pts} fill="none" stroke={ACCENT} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <div className="mt-1 flex justify-between">
            <Meta>0:00</Meta>
            <Meta>threshold 0.60</Meta>
            <Meta>1:00</Meta>
          </div>
        </div>
      </div>
    </Surface>
  );
}

/* ------------------------------------------------------------------ */
/* Quiet previews                                                     */
/* ------------------------------------------------------------------ */

export function MockVoice() {
  const bars = Array.from({ length: 40 }, (_, i) =>
    Math.round(18 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 70)
  );
  return (
    <Surface className="flex flex-col justify-between p-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-ink">Session with Dhaka-2</span>
        <Meta>04:12</Meta>
      </div>
      <div className="flex h-12 items-center gap-[3px]">
        {bars.map((b, i) => (
          <div
            key={i}
            className="w-[3px] rounded-full"
            style={{ height: `${b}%`, background: i < 26 ? ACCENT : "rgba(233,234,242,0.18)" }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Meta>WebSocket · 38 ms RTT</Meta>
        <Meta>2 peers</Meta>
      </div>
    </Surface>
  );
}

export function MockCognitivedge() {
  const feats = [
    { l: "study_hours", v: 0.32 },
    { l: "attendance", v: 0.14 },
    { l: "sleep", v: 0.11 },
    { l: "screen_time", v: -0.09 },
    { l: "stress", v: -0.06 },
  ];
  return (
    <Surface className="grid grid-cols-[auto_1fr] gap-5 p-4">
      <div>
        <div className="text-[12px] text-muted">Predicted score</div>
        <div className="mt-1 font-display text-[32px] leading-none tabular-nums text-ink">
          87<span className="text-[14px] text-muted">/100</span>
        </div>
      </div>
      <div className="flex flex-col justify-center gap-1.5">
        {feats.map((f) => (
          <div key={f.l} className="grid grid-cols-[76px_1fr] items-center gap-2">
            <span className="truncate font-mono text-[11px] text-muted">{f.l}</span>
            <div className="relative h-1.5">
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
              <div
                className="absolute inset-y-0 rounded-sm"
                style={{
                  background: f.v > 0 ? POS : NEG,
                  opacity: 0.8,
                  left: f.v > 0 ? "50%" : `${50 + f.v * 140}%`,
                  width: `${Math.abs(f.v) * 140}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </Surface>
  );
}

export function MockTaskFlow() {
  const tasks = [
    { t: "Write API tests", done: true },
    { t: "Review PR #42", done: true },
    { t: "Thesis chapter 4", done: false },
  ];
  return (
    <Surface className="grid grid-cols-[1fr_auto] items-center gap-5 p-4">
      <div className="flex flex-col gap-2">
        {tasks.map((k) => (
          <div key={k.t} className="flex items-center gap-2">
            <span
              className={
                "flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border " +
                (k.done ? "border-transparent bg-white/70" : "border-white/25")
              }
            >
              {k.done && (
                <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden>
                  <path d="M2 5.2 4.2 7.4 8 3" stroke="#0a0c13" strokeWidth="1.6" fill="none" />
                </svg>
              )}
            </span>
            <span className={"text-[13px] " + (k.done ? "text-muted line-through" : "text-ink")}>{k.t}</span>
          </div>
        ))}
      </div>
      <div className="relative flex h-16 w-16 items-center justify-center">
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(233,234,242,0.08)" strokeWidth="2.5" />
          <circle cx="18" cy="18" r="15" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeDasharray={`${0.64 * 94.2} 94.2`} strokeLinecap="round" />
        </svg>
        <span className="font-mono text-[12px] tabular-nums text-ink">16:00</span>
      </div>
    </Surface>
  );
}

export function MockExpenseTap() {
  const cats = [
    { l: "Rent", v: 42 },
    { l: "Food", v: 24 },
    { l: "Transport", v: 14 },
    { l: "Other", v: 20 },
  ];
  const shades = [ACCENT, "rgba(233,234,242,0.45)", "rgba(233,234,242,0.28)", "rgba(233,234,242,0.14)"];
  return (
    <Surface className="flex flex-col justify-between p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] text-muted">Spent in November</span>
        <span className="font-display text-[24px] leading-none tabular-nums text-ink">৳18,450</span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full">
        {cats.map((c, i) => (
          <div key={c.l} style={{ width: `${c.v}%`, background: shades[i] }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {cats.map((c, i) => (
          <span key={c.l} className="flex items-center gap-1.5 text-[12px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: shades[i] }} />
            {c.l} <span className="font-mono tabular-nums">{c.v}%</span>
          </span>
        ))}
      </div>
    </Surface>
  );
}

export function MockMediCare() {
  const doses = [
    { time: "08:00", name: "Metformin 500 mg", state: "taken" },
    { time: "14:00", name: "Vitamin D", state: "next" },
    { time: "21:00", name: "Atorvastatin 10 mg", state: "later" },
  ];
  return (
    <Surface className="flex flex-col justify-center gap-2 p-4">
      {doses.map((d) => (
        <div key={d.time} className="grid grid-cols-[44px_1fr_auto] items-center gap-3">
          <span className="font-mono text-[11px] tabular-nums text-muted">{d.time}</span>
          <span className={"text-[13px] " + (d.state === "taken" ? "text-muted" : "text-ink")}>{d.name}</span>
          <span
            className="font-mono text-[11px]"
            style={{ color: d.state === "next" ? ACCENT : d.state === "taken" ? POS : "#8a8fa3" }}
          >
            {d.state === "taken" ? "taken" : d.state === "next" ? "in 40 min" : "later"}
          </span>
        </div>
      ))}
    </Surface>
  );
}

export function MockFinance() {
  const series = [32, 35, 34, 39, 41, 40, 46, 49, 47, 53, 56, 61];
  const w = 240;
  const h = 56;
  const max = 64;
  const min = 28;
  const pts = series.map((v, i) => [(i / (series.length - 1)) * w, h - ((v - min) / (max - min)) * h]);
  const line = pts.map((p) => p.join(",")).join(" ");
  const area = `0,${h} ${line} ${w},${h}`;
  return (
    <Surface className="flex flex-col justify-between p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-[12px] text-muted">Net savings</span>
        <span className="font-mono text-[12px] tabular-nums" style={{ color: POS }}>
          +9% vs last month
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-14 w-full" preserveAspectRatio="none" aria-hidden>
        <polygon points={area} fill="rgba(34,211,238,0.08)" />
        <polyline points={line} fill="none" stroke={ACCENT} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between">
        <Meta>Jan</Meta>
        <Meta>Dec</Meta>
      </div>
    </Surface>
  );
}

const MOCKS: Record<string, () => React.ReactElement> = {
  "attention-framework": MockAttention,
  "voice-bridge": MockVoice,
  cognitivedge: MockCognitivedge,
  taskflow: MockTaskFlow,
  expensetap: MockExpenseTap,
  medicareminder: MockMediCare,
  financemanager: MockFinance,
};

export function ProjectMock({ id }: { id: string }) {
  const Mock = MOCKS[id];
  return Mock ? <Mock /> : null;
}
