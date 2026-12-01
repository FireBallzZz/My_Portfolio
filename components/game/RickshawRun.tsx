"use client";

/** Rickshaw Run — Forhad's World. Pedal a hand-painted rickshaw through
 *  night-time Dhaka; each fare drops you at a chapter of the story. */

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Bell, Camera, Pause, Play, RotateCcw, Share2, Volume2, VolumeX, X } from "lucide-react";
import clsx from "clsx";
import { STOPS, type Stop, type StopId } from "./rickshaw/world";
import { createGame, type CameraMode, type GameApi, type Quality, type QualityLevel, type TouchInput } from "./rickshaw/engine";
import { sfx } from "./rickshaw/sound";

type Phase = "intro" | "playing" | "paused" | "card" | "summary";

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

/** Analog steering stick for touch: drag sideways anywhere on the pad.
 *  Reports -1 (full right) ... 1 (full left), springs back on release. */
function SteerStick({ onSteer }: { onSteer: (v: number) => void }) {
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const origin = useRef<number | null>(null);
  const R = 56;
  const update = (clientX: number) => {
    if (origin.current === null) return;
    const dx = clamp(clientX - origin.current, -R, R);
    setX(dx);
    onSteer(-dx / R);
  };
  const end = () => {
    origin.current = null;
    setDragging(false);
    setX(0);
    onSteer(0);
  };
  return (
    <div
      className="relative flex h-32 w-44 select-none items-center justify-center rounded-full border border-white/10 bg-[#0b0d16]/60 backdrop-blur-md"
      style={{ touchAction: "none" }}
      aria-label="Steering"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        origin.current = e.clientX - x;
        setDragging(true);
        update(e.clientX);
      }}
      onPointerMove={(e) => update(e.clientX)}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute inset-x-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10" />
      <div
        className="relative h-16 w-16 rounded-full border border-white/25 bg-white/15 shadow-lg"
        style={{ transform: `translateX(${x}px)`, transition: dragging ? "none" : "transform 150ms ease-out" }}
      />
    </div>
  );
}

/** Hold-to-press pedal. Sends `value` while held, 0 on release. */
function Pedal({ label, value, onChange, className, children }: { label: string; value: number; onChange: (v: number) => void; className?: string; children: React.ReactNode }) {
  const [down, setDown] = useState(false);
  const set = (d: boolean) => {
    setDown(d);
    onChange(d ? value : 0);
  };
  return (
    <button
      aria-label={label}
      className={clsx(
        "flex select-none items-center justify-center rounded-2xl border text-ink backdrop-blur-md transition-[transform,background-color] duration-75",
        down ? "scale-95 border-white/30 bg-white/20" : "border-white/10 bg-[#0b0d16]/70",
        className
      )}
      style={{ touchAction: "none", WebkitUserSelect: "none" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Analog speedometer: 240-degree arc, needle-free fill, km/h readout. */
function Speedo({ kmh, reverse, size = 132 }: { kmh: number; reverse: boolean; size?: number }) {
  const max = 50;
  const frac = clamp(kmh / max, 0, 1);
  const r = 44;
  const arc = (from: number, to: number) => {
    const p = (a: number) => [50 + r * Math.cos((a * Math.PI) / 180), 50 + r * Math.sin((a * Math.PI) / 180)];
    const [x1, y1] = p(from);
    const [x2, y2] = p(to);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  const start = 150;
  const end = 390;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <circle cx="50" cy="50" r="49" fill="rgba(11,13,22,0.75)" stroke="rgba(255,255,255,0.08)" />
        <path d={arc(start, end)} stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" strokeLinecap="round" />
        {frac > 0.005 && (
          <path
            d={arc(start, start + (end - start) * frac)}
            stroke={frac > 0.85 ? "#f87171" : "#22d3ee"}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
          />
        )}
        {Array.from({ length: 6 }, (_, i) => {
          const a = ((start + ((end - start) * i) / 5) * Math.PI) / 180;
          return (
            <line key={i} x1={50 + 35 * Math.cos(a)} y1={50 + 35 * Math.sin(a)} x2={50 + 38 * Math.cos(a)} y2={50 + 38 * Math.sin(a)} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[30px] font-medium leading-none tabular-nums text-ink">{kmh}</span>
        <span className="mt-1 text-[11px] text-muted">{reverse ? "reverse" : "km/h"}</span>
      </div>
    </div>
  );
}

export default function RickshawRun({ onExit }: { onExit: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<GameApi | null>(null);

  const [phase, setPhase] = useState<Phase>("intro");
  const [leg, setLeg] = useState(0); // index into STOPS
  const [earned, setEarned] = useState(0);
  const [lastFare, setLastFare] = useState(0);
  const [hud, setHud] = useState({ kmh: 0, dist: null as number | null, reverse: false });
  const [countdown, setCountdown] = useState<number | null>(null);
  const [quality, setQualityPref] = useState<Quality>("auto");
  const [qualityLevel, setQualityLevel] = useState<QualityLevel>("high");
  const [cam, setCam] = useState<CameraMode>("chase");
  const timers = useRef<number[]>([]);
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

  const pause = useCallback(() => {
    if (phaseRef.current !== "playing") return;
    if (runStartRef.current) {
      accRef.current += performance.now() - runStartRef.current;
      runStartRef.current = null;
    }
    gameRef.current?.setPaused(true);
    setPhase("paused");
  }, []);

  const resume = useCallback(() => {
    runStartRef.current = performance.now();
    gameRef.current?.setPaused(false);
    setPhase("playing");
  }, []);

  // mount engine once
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
    const game = createGame(el, mapRef.current, {
      onArrive,
      onTick: (s) => setHud(s),
      onPauseRequest: pause,
      onQuality: (l) => setQualityLevel(l),
      onCamera: (m) => setCam(m),
    });
    game.setPaused(true);
    gameRef.current = game;
    const pending = timers.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      game.dispose();
      gameRef.current = null;
    };
  }, [onArrive, pause]);

  // tick the on-screen clock while playing
  useEffect(() => {
    if (phase !== "playing" || countdown !== null) return;
    const id = window.setInterval(() => setNow(playMs()), 250);
    return () => window.clearInterval(id);
  }, [phase, countdown]);

  const startLeg = (index: number) => {
    setLeg(index);
    legStartRef.current = accRef.current;
    runStartRef.current = performance.now();
    gameRef.current?.setTarget(STOPS[index].id);
    gameRef.current?.setPaused(false);
    setPhase("playing");
  };

  const start = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    accRef.current = 0;
    setNow(0);
    setEarned(0);
    setSkipped(false);
    setShared(false);
    gameRef.current?.reset();
    // 3-2-1-GO: the scene renders, the rickshaw waits
    setLeg(0);
    legStartRef.current = 0;
    runStartRef.current = null;
    gameRef.current?.setTarget(STOPS[0].id);
    gameRef.current?.setPaused(true);
    setPhase("playing");
    setCountdown(3);
    [2, 1, 0].forEach((n, i) => {
      timers.current.push(
        window.setTimeout(() => {
          setCountdown(n);
          if (n === 0) {
            sfx.bell();
            runStartRef.current = performance.now();
            gameRef.current?.setPaused(false);
            timers.current.push(window.setTimeout(() => setCountdown(null), 700));
          }
        }, (i + 1) * 800)
      );
    });
  };

  // Esc pauses (or resumes) instead of leaving the game; captured before the
  // page-level handler so it doesn't close the whole overlay mid-ride.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const ph = phaseRef.current;
      if (ph === "playing" || ph === "paused" || ph === "card") {
        e.preventDefault();
        e.stopPropagation();
      }
      if (ph === "playing") pause();
      else if (ph === "paused") resume();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pause, resume]);

  const chooseQuality = (q: Quality) => {
    setQualityPref(q);
    gameRef.current?.setQuality(q);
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
        {phase === "playing" ? (
          <button
            onClick={pause}
            className="pointer-events-auto flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0d16]/90 px-3 text-[13px] text-ink backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.06]"
            aria-label="Pause"
          >
            <Pause size={16} strokeWidth={1.75} />
            <span className="hidden sm:inline">Pause</span>
            {!isTouch && <Key>Esc</Key>}
          </button>
        ) : (
          <button
            onClick={onExit}
            className="pointer-events-auto flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b0d16]/90 px-3 text-[13px] text-ink backdrop-blur-md transition-colors duration-150 hover:bg-white/[0.06]"
            aria-label="Exit Rickshaw Run"
          >
            <X size={16} strokeWidth={1.5} className="text-muted" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        )}

        {(phase === "playing" || phase === "paused") && (
          <Panel className="pointer-events-auto max-w-md flex-1 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[12px] text-muted">
                Fare {leg + 1} of {STOPS.length}
              </span>
              <span className="font-mono text-[13px] tabular-nums" style={{ color: stop.color }}>
                {hud.dist !== null ? `${hud.dist} m` : ""}
              </span>
            </div>
            <p className="mt-1 text-[14px] leading-5 text-ink">{stop.mission}</p>
            {hud.dist !== null && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${clamp(100 - hud.dist / 2.4, 4, 100)}%`, background: stop.color }}
                />
              </div>
            )}
          </Panel>
        )}

        <div className="pointer-events-auto flex items-center gap-2">
          {phase !== "intro" && phase !== "summary" && (
            <Panel className="hidden h-10 items-center gap-3 px-3 font-mono text-[13px] tabular-nums sm:flex">
              <span>{taka(earned)}</span>
              <span className="text-muted">{fmtTime(now)}</span>
            </Panel>
          )}
          <button
            onClick={() => gameRef.current?.toggleCamera()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0d16]/90 text-muted backdrop-blur-md transition-colors duration-150 hover:text-ink"
            aria-label={`Switch camera (now ${cam === "chase" ? "chase" : "top-down"})`}
            title="Camera (C)"
          >
            <Camera size={16} strokeWidth={1.5} />
          </button>
          <button
            onClick={() => {
              sfx.setMuted(!muted);
              setMuted(!muted);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0b0d16]/90 text-muted backdrop-blur-md transition-colors duration-150 hover:text-ink"
            aria-label={muted ? "Unmute sound" : "Mute sound"}
          >
            {muted ? <VolumeX size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {/* Minimap (round, rotates with you in chase view) */}
      <div
        className={clsx(
          "pointer-events-none absolute transition-opacity duration-300",
          isTouch ? "right-3 top-[132px]" : "bottom-5 left-5",
          phase === "playing" || phase === "paused" || phase === "card" ? "opacity-100" : "opacity-0"
        )}
      >
        <div className="rounded-full border border-white/10 bg-[#0b0d16]/80 p-1 shadow-xl backdrop-blur-md">
          <canvas
            ref={mapRef}
            width={280}
            height={280}
            className={clsx("block rounded-full", isTouch ? "h-[104px] w-[104px]" : "h-[160px] w-[160px]")}
            aria-hidden
          />
        </div>
      </div>

      {/* Speedometer + hints (desktop) */}
      {(phase === "playing" || phase === "paused") && !isTouch && (
        <div className="pointer-events-none absolute bottom-5 right-5 flex items-end gap-4">
          <div className="hidden flex-col items-end gap-1.5 text-[12px] text-muted lg:flex">
            <span className="flex items-center gap-1.5">
              <Key>W</Key>
              <Key>A</Key>
              <Key>S</Key>
              <Key>D</Key> drive
            </span>
            <span className="flex items-center gap-1.5">
              <Key>Space</Key> bell · <Key>C</Key> camera
            </span>
            <span>Gamepad works too</span>
          </div>
          <Speedo kmh={hud.kmh} reverse={hud.reverse} />
        </div>
      )}

      {/* Touch controls */}
      {phase === "playing" && isTouch && countdown === null && (
        <>
          <div className="absolute bottom-6 left-4">
            <SteerStick onSteer={(v) => setTouch({ steer: v })} />
          </div>
          <div className="absolute bottom-6 right-4 flex items-end gap-3">
            <div className="flex flex-col items-center gap-3">
              <span className="rounded-lg bg-[#0b0d16]/70 px-2 py-0.5 font-mono text-[13px] tabular-nums text-ink">
                {hud.kmh}
                <span className="text-muted"> {hud.reverse ? "R" : "km/h"}</span>
              </span>
              <button
                aria-label="Ring bell"
                onClick={() => gameRef.current?.ring()}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-[#0b0d16]/80 text-ink backdrop-blur-md"
              >
                <Bell size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <Pedal label="Pedal" value={1} onChange={(v) => setTouch({ throttle: v })} className="h-24 w-20 text-[13px] font-medium">
                Go
              </Pedal>
              <Pedal label="Brake and reverse" value={-1} onChange={(v) => setTouch({ throttle: v })} className="h-14 w-20 text-[13px]">
                Brake
              </Pedal>
            </div>
          </div>
        </>
      )}

      {/* Countdown */}
      {countdown !== null && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span
            key={countdown}
            className="font-display text-[120px] font-semibold leading-none text-ink drop-shadow-[0_0_30px_rgba(34,211,238,0.6)] sm:text-[160px]"
            style={{ animation: "countdown-pop 700ms cubic-bezier(0.22,1,0.36,1) both" }}
          >
            {countdown === 0 ? "GO" : countdown}
          </span>
          <style>{`@keyframes countdown-pop { from { transform: scale(1.8); opacity: 0 } 30% { opacity: 1 } to { transform: scale(1); opacity: 0.9 } }`}</style>
        </div>
      )}

      {/* Pause menu */}
      {phase === "paused" && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0b14]/60 p-4 backdrop-blur-sm">
          <Panel className="w-full max-w-sm p-6">
            <p className="text-[12px] text-muted">Paused</p>
            <h2 className="mt-1 font-display text-[28px] font-medium leading-none text-ink">Take a breather</h2>
            <div className="mt-6 flex flex-col gap-2">
              <button
                autoFocus
                onClick={resume}
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] bg-ink text-[14px] font-medium text-[#0a0b14] transition-[background-color,transform] duration-150 hover:bg-white active:scale-[0.98]"
              >
                <Play size={16} fill="currentColor" /> Resume
              </button>
              <button
                onClick={start}
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] border border-white/10 text-[14px] text-ink transition-colors duration-150 hover:bg-white/[0.06]"
              >
                <RotateCcw size={16} /> Restart shift
              </button>
            </div>

            <div className="mt-6 space-y-4 border-t border-white/[0.07] pt-5 text-[13px]">
              <div>
                <p className="mb-2 text-muted">Camera</p>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-white/[0.04] p-1">
                  {(["chase", "top"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => gameRef.current?.setCamera(m)}
                      className={clsx("h-8 rounded-md transition-colors", cam === m ? "bg-white/15 text-ink" : "text-muted hover:text-ink")}
                    >
                      {m === "chase" ? "Chase" : "Top-down"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 flex justify-between text-muted">
                  Graphics <span className="font-mono text-[12px]">now: {qualityLevel}</span>
                </p>
                <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-white/[0.04] p-1">
                  {(["auto", "high", "medium", "low"] as const).map((q) => (
                    <button
                      key={q}
                      onClick={() => chooseQuality(q)}
                      className={clsx("h-8 rounded-md capitalize transition-colors", quality === q ? "bg-white/15 text-ink" : "text-muted hover:text-ink")}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={onExit} className="mt-6 w-full text-center text-[13px] text-muted transition-colors hover:text-ink">
              Exit to portfolio
            </button>
          </Panel>
        </div>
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
                  <span className="text-ink">Left thumb</span> drag to steer
                  <span className="text-ink">Right thumb</span> Go and Brake
                  <span className="text-ink">Camera</span> button, top right
                </>
              ) : (
                <>
                  <span className="flex gap-1"><Key>W</Key><Key>A</Key><Key>S</Key><Key>D</Key></span> pedal, brake and steer
                  <span><Key>Space</Key></span> ring the bell
                  <span><Key>C</Key></span> switch camera
                  <span><Key>Esc</Key></span> pause menu
                  <span className="text-ink">Gamepad</span> stick steers, triggers pedal and brake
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
