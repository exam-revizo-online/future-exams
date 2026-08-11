// Lightweight WebAudio-based chat sound effects. No assets, no autoplay issues, 
// only fires after a user gesture (clicking Send / opening the widget).

const MUTE_KEY = "revizo-chat-muted";

let ctx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const Ctor = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  return ctx;
}

export function isMuted(): boolean {
  if (typeof window === "undefined") return false;
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
}
export function setMuted(v: boolean) {
  try { localStorage.setItem(MUTE_KEY, v ? "1" : "0"); } catch { /* ignore */ }
}

type Note = { freq: number; start: number; dur: number; type?: OscillatorType; gain?: number };

function play(notes: Note[], masterGain = 0.25) {
  if (isMuted()) return;
  const ac = getCtx();
  if (!ac) return;
  // resume if suspended (Safari/iOS)
  if (ac.state === "suspended") { ac.resume().catch(() => {}); }
  const now = ac.currentTime;
  notes.forEach((n) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = n.type ?? "sine";
    osc.frequency.setValueAtTime(n.freq, now + n.start);
    g.gain.setValueAtTime(0.0001, now + n.start);
    g.gain.exponentialRampToValueAtTime((n.gain ?? 1) * masterGain, now + n.start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
    osc.connect(g).connect(ac.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.02);
  });
}

export function playSendSound() {
  play([
    { freq: 660, start: 0, dur: 0.08, type: "sine", gain: 0.9 },
    { freq: 880, start: 0.04, dur: 0.1, type: "sine", gain: 0.7 },
  ], 0.22);
}

export function playReceiveSound() {
  play([
    { freq: 523.25, start: 0, dur: 0.16, type: "sine", gain: 1 },     // C5
    { freq: 783.99, start: 0.09, dur: 0.22, type: "sine", gain: 0.9 }, // G5
  ], 0.22);
}

export function playRejectSound() {
  play([
    { freq: 220, start: 0, dur: 0.12, type: "triangle", gain: 0.8 },
    { freq: 165, start: 0.08, dur: 0.18, type: "triangle", gain: 0.7 },
  ], 0.2);
}

/** Soft tick as the onboarding tour advances a step. */
export function playStepAdvance() {
  play([
    { freq: 740, start: 0, dur: 0.07, type: "sine", gain: 0.6 },
  ], 0.16);
}

/** Celebration arpeggio for finishing the dashboard tour / a milestone. */
export function playTourComplete() {
  play([
    { freq: 523.25, start: 0, dur: 0.28, type: "sine", gain: 1 },     // C5
    { freq: 659.25, start: 0.1, dur: 0.28, type: "sine", gain: 0.95 }, // E5
    { freq: 783.99, start: 0.2, dur: 0.3, type: "sine", gain: 0.9 },   // G5
    { freq: 1046.5, start: 0.3, dur: 0.5, type: "sine", gain: 0.85 },  // C6
    { freq: 1318.5, start: 0.42, dur: 0.45, type: "triangle", gain: 0.4 },
  ], 0.24);
}
