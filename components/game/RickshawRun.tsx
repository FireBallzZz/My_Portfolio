"use client";

/** Rickshaw Run — Forhad's World. Pedal a hand-painted rickshaw through
 *  night-time Dhaka; each fare drops you at a chapter of the story. */

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bell, Share2, Volume2, VolumeX, X } from "lucide-react";
import clsx from "clsx";
import { STOPS, type Stop, type StopId } from "./rickshaw/world";
import { createGame, type GameApi, type TouchInput } from "./rickshaw/engine";
import { sfx } from "./rickshaw/sound";

type Phase = "intro" | "playing" | "card" | "summary";

const BEST_KEY = "rickshaw-best-ms";

const fmtTime = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-[5px] border border-white/15 bg-white/[0.04] px-1.5 font-mono text-[11px] text-ink">
      {children}
    </kbd>
  );
}

function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={clsx("rounded-xl border border-white/[0.08] bg-[#0b0d16]/90 backdrop-blur-md", className)}>
      {children}
    </div>
  );
}

function StopLinks({ links }: { links?: { label: string; href: string }[] }) {
  if (!links?.length) return null;
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          target={l.href.startsWith("http") ? "_blank" : undefined}
          rel={l.href.startsWith("http") ? "noreferrer" : undefined}
          className="inline-flex items-center gap-1 text-[13px] text-ink transition-colors duration-150 hover:text-cyan"
        >
          {l.label}
          <ArrowUpRight size={14} strokeWidth={1.5} className="text-muted" />
        </a>
      ))}
    </div>
  );
}

function StopBody({ stop }: { stop: Stop }) {
  const c = stop.card;
  return (
    <>
      <div className="flex items-center gap-2 text-[12px] text-muted">
        <span className="h-2 w-2 rounded-full" style={{ background: stop.color }} />
        {c.eyebrow}
      </div>
      <h3 className="mt-2 font-display text-[22px] font-medium leading-tight text-ink sm:text-[26px]">{c.title}</h3>
      <ul className="mt-4 flex flex-col gap-2">
        {c.lines.map((l) => (
          <li key={l} className="text-[14px] leading-[22px] text-muted">
            {l}
          </li>
        ))}
      </ul>
      {c.chips && (
        <p className="mt-4 font-mono text-[12px] text-ink/70">{c.chips.join(" · ")}</p>
      )}
      {c.links && (
        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <StopLinks links={c.links} />
        </div>
      )}
    </>
  );
}

function HoldButton({
  label,
  onChange,
  className,
  children,
}: {
  label: string;
  onChange: (down: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className={clsx(
        "flex h-16 w-16 select-none items-center justify-center rounded-2xl border border-white/10 bg-[#0b0d16]/80 text-ink backdrop-blur-md active:bg-white/10",
        className
      )}
      style={{ touchAction: "none", WebkitUserSelect: "none" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onChange(true);
      }}
      onPointerUp={() => onChange(false)}
      onPointerCancel={() => onChange(false)}
      onLostPointerCapture={() => onChange(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

const Tri = ({ dir }: { dir: "up" | "down" | "left" | "right" }) => {
  const rot = { up: 0, right: 90, down: 180, left: 270 }[dir];
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
      <path d="M12 6 19 17H5Z" fill="currentColor" />
    </svg>
  );
};

export default function RickshawRun({ onExit }: { onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameApi | null>(null);

  const [phase, setPhase] = useState<Phase>("intro");
  const [leg, setLeg] = useState(0); // index into STOPS
  const [earned, setEarned] = useState(0);
  const [lastFare, setLastFare] = useState(0);
  const [hud, setHud] = useState({ kmh: 0, dist: null as number | null });
  const [muted, setMuted] = useState(sfx.muted);
  const [skipped, setSkipped] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState<{ ms: number; isNew: boolean } | null>(null);
  const [shared, setShared] = useState(false);

  // play-time bookkeeping (pauses while reading a card)
  const accRef = useRef(0);
  const runStartRef = useRef<number | null>(null);
  const legStartRef = useRef(0);
  const playMs = () => accRef.current + (runStartRef.current ? performance.now() - runStartRef.current : 0);

  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const onArrive = useCallback((id: StopId) => {
    if (phaseRef.current !== "playing") return;
    const stop = STOPS.find((s) => s.id === id)!;
    if (runStartRef.current) {
      accRef.current += performance.now() - runStartRef.current;
      runStartRef.current = null;
    }
    const legSec = (accRef.current - legStartRef.current) / 1000;
    const tip = Math.max(0, Math.round((45 - legSec) * 2));
    setLastFare(stop.fare + tip);
    setEarned((e) => e + stop.fare + tip);
    gameRef.current?.setPaused(true);
    gameRef.current?.setTarget(null);
    setPhase("card");
  }, []);

  // mount engine once
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
    const game = createGame(el, mapRef.current, {
      onArrive,
      onTick: (s) => setHud(s),
    });
    game.setPaused(true);
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, [onArrive]);

  // tick the on-screen clock while playing
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setNow(playMs()), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  const startLeg = (index: number) => {
    setLeg(index);
    legStartRef.current = accRef.current;
    runStartRef.current = performance.now();
    gameRef.current?.setTarget(STOPS[index].id);
    gameRef.current?.setPaused(false);
    setPhase("playing");
  };

  const start = () => {
    accRef.current = 0;
    setEarned(0);
    setSkipped(false);
    setShared(false);
    gameRef.current?.reset();
    sfx.bell();
    startLeg(0);
  };

  const next = () => {
    if (leg + 1 >= STOPS.length) {
      const total = playMs();
      setNow(total);
      // personal best, kept in this browser only
      let prev: number | null = null;
      try {
        const raw = window.localStorage.getItem(BEST_KEY);
        prev = raw ? Number(raw) : null;
        if (prev === null || total < prev) window.localStorage.setItem(BEST_KEY, String(Math.round(total)));
      } catch {
        /* storage blocked — no best time */
      }
      setBest({ ms: prev === null ? total : Math.min(prev, total), isNew: prev === null || total < prev });
      setPhase("summary");
      return;
    }
    startLeg(leg + 1);
  };

  const skip = () => {
    gameRef.current?.setPaused(true);
    setSkipped(true);
    setPhase("summary");
  };

  const setTouch = (t: Partial<TouchInput>) => gameRef.current?.setTouch(t);
  const stop = STOPS[leg];

  return (
    <div className="theme-night fixed inset-0 bg-[#0a0b14] text-ink">
      <div ref={stageRef} className="absolute inset-0" />

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <button
          onClick={onExit}
          className="pointer-events-auto flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0b0d16]/90 px-3 text-[13px] text-ink backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.06]"
          aria-label="Exit Rickshaw Run"
        >
          <X size={16} strokeWidth={1.5} className="text-muted" />
          <span className="hidden sm:inline">Exit</span>
        </button>

        {phase === "playing" && (
          <Panel className="pointer-events-auto max-w-md flex-1 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[12px] text-muted">
                Fare {leg + 1} of {STOPS.length}
              </span>
              <span className="font-mono text-[12px] tabular-nums" style={{ color: stop.color }}>
                {hud.dist !== null ? `${hud.dist} m` : ""}
              </span>
            </div>
            <p className="mt-1 text-[14px] leading-5 text-ink">{stop.mission}</p>
          </Panel>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {phase !== "intro" && phase !== "summary" && (
            <Panel className="hidden h-9 items-center gap-3 px-3 font-mono text-[13px] tabular-nums sm:flex">
              <span>{taka(earned)}</span>
              <span className="text-muted">{fmtTime(now)}</span>
            </Panel>
          )}
          <button
            onClick={() => {
              sfx.setMuted(!muted);
              setMuted(!muted);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0b0d16]/90 text-muted backdrop-blur-md transition-colors duration-150 hover:text-ink"
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? <VolumeX size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Minimap + speed */}
      <div
        className={clsx(
          "pointer-events-none absolute flex flex-col gap-2",
          isTouch ? "right-3 top-[124px]" : "bottom-4 left-4",
          phase === "playing" || phase === "card" ? "opacity-100" : "opacity-0"
        )}
      >
        <Panel className="overflow-hidden p-1.5">
          <canvas
            ref={mapRef}
            width={240}
            height={240}
            className={clsx("block rounded-md", isTouch ? "h-[96px] w-[96px]" : "h-[140px] w-[140px]")}
            aria-hidden
          />
        </Panel>
        {!isTouch && (
          <Panel className="flex items-baseline justify-between px-3 py-1.5">
            <span className="font-mono text-[16px] tabular-nums text-ink">{hud.kmh}</span>
            <span className="text-[12px] text-muted">km/h</span>
          </Panel>
        )}
      </div>

      {/* Bell (desktop) */}
      {phase === "playing" && !isTouch && (
        <div className="absolute bottom-4 right-4 flex items-center gap-2 text-[12px] text-muted">
          <Key>W A S D</Key> drive
          <button
            onClick={() => gameRef.current?.ring()}
            className="ml-2 flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#0b0d16]/90 px-3 text-ink backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.06]"
          >
            <Bell size={16} strokeWidth={1.5} className="text-muted" />
            Bell <Key>Space</Key>
          </button>
        </div>
      )}

      {/* Touch controls */}
      {phase === "playing" && isTouch && (
        <>
          <div className="absolute bottom-5 left-4 flex gap-3">
            <HoldButton label="Steer left" onChange={(d) => setTouch({ left: d })}>
              <Tri dir="left" />
            </HoldButton>
            <HoldButton label="Steer right" onChange={(d) => setTouch({ right: d })}>
              <Tri dir="right" />
            </HoldButton>
          </div>
          <div className="absolute bottom-5 right-4 flex items-end gap-3">
            <button
              aria-label="Ring bell"
              onClick={() => gameRef.current?.ring()}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-[#0b0d16]/80 text-ink backdrop-blur-md"
            >
              <Bell size={18} strokeWidth={1.5} />
            </button>
            <div className="flex flex-col gap-3">
              <HoldButton label="Pedal" onChange={(d) => setTouch({ up: d })}>
                <Tri dir="up" />
              </HoldButton>
              <HoldButton label="Brake and reverse" onChange={(d) => setTouch({ down: d })} className="h-12">
                <Tri dir="down" />
              </HoldButton>
            </div>
          </div>
        </>
      )}

      {/* Intro */}
      {phase === "intro" && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0b14]/55 p-4">
          <Panel className="w-full max-w-md p-6 sm:p-8">
            <p className="text-[12px] text-muted">Forhad&rsquo;s World</p>
            <h2 className="mt-2 font-display text-[36px] font-medium leading-none tracking-tight text-ink">
              Rickshaw Run
            </h2>
            <p className="mt-4 text-[15px] leading-6 text-muted">
              Six fares across Dhaka after dark. Every stop is a chapter of Forhad&rsquo;s story: university, thesis research, an internship, shipped projects, the toolbox, and how to reach him.
            </p>
            <div className="mt-6 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-[13px] text-muted">
              {isTouch ? (
                <>
                  <span className="text-ink">Left thumb</span> steer
                  <span className="text-ink">Right thumb</span> pedal and brake
                </>
              ) : (
                <>
                  <span className="flex gap-1"><Key>W</Key><Key>A</Key><Key>S</Key><Key>D</Key></span> pedal, brake and steer
                  <span><Key>Space</Key></span> ring the bell
                  <span><Key>Esc</Key></span> leave the game
                </>
              )}
            </div>
            <p className="mt-4 text-[13px] text-muted">Follow the arrow. Traffic drives on the left, and nobody gives way.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                autoFocus
                onClick={start}
                className="h-11 rounded-[10px] bg-ink px-5 text-[14px] font-medium text-[#0a0b14] shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98]"
              >
                Start the shift
              </button>
              <button onClick={skip} className="text-[14px] text-muted transition-colors duration-150 hover:text-ink">
                Skip to the summary
              </button>
            </div>
          </Panel>
        </div>
      )}

      {/* Stop card */}
      {phase === "card" && (
        <div className="absolute inset-0 flex items-end justify-center bg-[#0a0b14]/40 p-4 sm:items-center">
          <Panel className="max-h-[85svh] w-full max-w-lg overflow-y-auto p-6 sm:p-7">
            <StopBody stop={stop} />
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/[0.07] pt-4">
              <span className="font-mono text-[13px] tabular-nums text-muted">
                +{taka(lastFare)} <span className="text-muted/70">· total {taka(earned)}</span>
              </span>
              <button
                autoFocus
                onClick={next}
                className="h-10 rounded-[10px] bg-ink px-4 text-[14px] font-medium text-[#0a0b14] transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98]"
              >
                {leg + 1 >= STOPS.length ? "End the shift" : "Next fare"}
              </button>
            </div>
          </Panel>
        </div>
      )}

      {/* Summary */}
      {phase === "summary" && (
        <div className="absolute inset-0 overflow-y-auto bg-[#0a0b14]/85 backdrop-blur-sm">
          <div className="mx-auto max-w-4xl px-4 pb-16 pt-20 sm:px-6">
            <p className="text-[12px] text-muted">Forhad&rsquo;s World</p>
            <h2 className="mt-2 font-display text-[32px] font-medium leading-tight tracking-tight sm:text-[40px]">
              {skipped ? "The whole route at a glance" : "Shift complete"}
            </h2>
            {!skipped && (
              <>
                <dl className="mt-6 grid max-w-lg grid-cols-3 gap-4">
                  {[
                    ["Earned", taka(earned)],
                    ["Time", fmtTime(now)],
                    ["Best", best ? fmtTime(best.ms) : "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex flex-col-reverse">
                      <dt className="mt-1 text-[12px] text-muted">
                        {k === "Best" && best?.isNew ? "New best" : k}
                      </dt>
                      <dd className="font-mono text-[22px] tabular-nums text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
                <button
                  onClick={async () => {
                    const url = window.location.origin;
                    const text = `I finished Rickshaw Run on Forhad's portfolio in ${fmtTime(now)} and earned ${taka(earned)}. Can you beat it?`;
                    try {
                      if (navigator.share) {
                        await navigator.share({ title: "Rickshaw Run", text, url });
                        return;
                      }
                      await navigator.clipboard.writeText(`${text} ${url}`);
                      setShared(true);
                    } catch {
                      /* share cancelled */
                    }
                  }}
                  className="mt-6 inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.03] px-3 text-[13px] text-ink transition-colors duration-150 hover:bg-white/[0.07]"
                >
                  <Share2 size={14} strokeWidth={1.5} className="text-muted" />
                  {shared ? "Copied to clipboard" : "Share your time"}
                </button>
              </>
            )}
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
              {STOPS.map((s) => (
                <Panel key={s.id} className="p-6">
                  <StopBody stop={s} />
                </Panel>
              ))}
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                onClick={start}
                className="h-11 rounded-[10px] bg-ink px-5 text-[14px] font-medium text-[#0a0b14] transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98]"
              >
                {skipped ? "Play it instead" : "Ride again"}
              </button>
              <button onClick={onExit} className="text-[14px] text-muted transition-colors duration-150 hover:text-ink">
                Back to the portfolio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
