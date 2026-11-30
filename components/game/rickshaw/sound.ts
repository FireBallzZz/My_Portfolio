/** Tiny synthesized sound effects — no audio files to download.
 *  The AudioContext is created lazily on the first user gesture. */

let ctx: AudioContext | null = null;
let muted = false;

try {
  muted = typeof window !== "undefined" && window.localStorage.getItem("rickshaw-muted") === "1";
} catch {
  /* storage blocked */
}

function ac() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  /** The rickshaw bell: tring-tring. */
  bell() {
    for (const s of [0, 0.16]) {
      tone(2350, s, 0.35, "sine", 0.12);
      tone(3120, s, 0.25, "sine", 0.06);
    }
  },
  honk(freq = 420) {
    tone(freq, 0, 0.22, "sawtooth", 0.035);
    tone(freq * 1.26, 0, 0.22, "square", 0.02);
  },
  bump() {
    tone(90, 0, 0.18, "triangle", 0.25);
  },
  arrive() {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle", 0.09));
  },
  get muted() {
    return muted;
  },
  setMuted(m: boolean) {
    muted = m;
    try {
      window.localStorage.setItem("rickshaw-muted", m ? "1" : "0");
    } catch {
      /* ignore */
    }
  },
};
