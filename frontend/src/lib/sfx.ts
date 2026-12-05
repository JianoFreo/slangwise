/*
 * Sound effects, synthesized live with the Web Audio API: no audio files to download or host.
 * Each sound is a few short notes with a soft attack and decay, kept quiet so it never startles.
 * Learners can turn them off on their Profile page (saved per browser).
 */
export type Sfx = "correct" | "wrong" | "complete" | "fail" | "badge" | "send" | "receive" | "vote" | "tap";

const KEY = "slangwise:sfx";
let ctx: AudioContext | null = null;

export function sfxEnabled() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setSfxEnabled(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked: stays on for this visit */ }
  if (on) play("tap");
}

interface Note { f: number; at: number; dur: number; type?: OscillatorType; vol?: number; slide?: number }

// note frequencies (Hz)
const C5 = 523.25, D5 = 587.33, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G4 = 392, E4 = 329.63, C4 = 261.63;

const SOUNDS: Record<Sfx, Note[]> = {
  // bright rising two-note "ding-ding"
  correct: [{ f: E5, at: 0, dur: 0.12 }, { f: A5, at: 0.09, dur: 0.22 }],
  // soft low falling "bwomp", not harsh
  wrong: [{ f: G4, at: 0, dur: 0.16, type: "triangle", vol: 0.9 }, { f: E4, at: 0.12, dur: 0.26, type: "triangle", vol: 0.9, slide: -30 }],
  // little fanfare arpeggio
  complete: [
    { f: C5, at: 0, dur: 0.14 }, { f: E5, at: 0.11, dur: 0.14 }, { f: G5, at: 0.22, dur: 0.14 },
    { f: C6, at: 0.33, dur: 0.45 }, { f: E6, at: 0.33, dur: 0.45, vol: 0.4 },
  ],
  // gentle "aww" descending
  fail: [{ f: E5, at: 0, dur: 0.2, type: "triangle" }, { f: C5, at: 0.18, dur: 0.2, type: "triangle" }, { f: G4, at: 0.36, dur: 0.4, type: "triangle", slide: -20 }],
  // sparkly shimmer
  badge: [
    { f: G5, at: 0, dur: 0.1, vol: 0.6 }, { f: C6, at: 0.07, dur: 0.1, vol: 0.6 }, { f: E6, at: 0.14, dur: 0.12, vol: 0.6 },
    { f: G5 * 2, at: 0.21, dur: 0.35, vol: 0.45 },
  ],
  // quick upward "whoosh-pop" when you send a chat message
  send: [{ f: 600, at: 0, dur: 0.08, slide: 500, vol: 0.5 }],
  // two soft pings, like a message notification
  receive: [{ f: D5, at: 0, dur: 0.09, vol: 0.55 }, { f: G5, at: 0.08, dur: 0.14, vol: 0.55 }],
  // single pop for a vote
  vote: [{ f: C5, at: 0, dur: 0.07, slide: 300, vol: 0.6 }],
  // tiny click
  tap: [{ f: C4 * 4, at: 0, dur: 0.04, vol: 0.4 }],
};

export function play(name: Sfx) {
  if (!sfxEnabled() || typeof window === "undefined" || !("AudioContext" in window)) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime + 0.01;
    const master = ctx.createGain();
    master.gain.value = 0.18; // keep it quiet
    master.connect(ctx.destination);
    for (const n of SOUNDS[name]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = n.type ?? "sine";
      const start = t0 + n.at, end = start + n.dur;
      osc.frequency.setValueAtTime(n.f, start);
      if (n.slide) osc.frequency.linearRampToValueAtTime(n.f + n.slide, end);
      const peak = n.vol ?? 1;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(peak, start + 0.012); // soft attack, no click
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g).connect(master);
      osc.start(start);
      osc.stop(end + 0.02);
    }
  } catch { /* audio unavailable: stay silent */ }
}
