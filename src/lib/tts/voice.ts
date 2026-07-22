/**
 * Voice engine for EduOwl.
 *
 * Thin client wrapper around the /api/eduowl/tts route with:
 *  - request de-duplication + LRU-ish cache (blob URLs keyed by text)
 *  - a shared audio element so only one utterance plays at a time
 *  - amplitude sampling for lip-sync animation
 *  - graceful retry
 *
 * The provider (currently ElevenLabs) lives entirely server-side. To swap
 * providers, only change /api/eduowl/tts — this module never sees the vendor.
 */

const CACHE_LIMIT = 24;
const cache = new Map<string, string>(); // text -> objectURL
const inflight = new Map<string, Promise<string>>();

function cacheKey(text: string) {
  return text.trim().slice(0, 500);
}

function remember(key: string, url: string) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, url);
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (!oldest) break;
    const old = cache.get(oldest);
    if (old) URL.revokeObjectURL(old);
    cache.delete(oldest);
  }
}

async function fetchOnce(text: string, token: string, attempt = 0): Promise<string> {
  try {
    const res = await fetch("/api/eduowl/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`TTS ${res.status}`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  } catch (err) {
    if (attempt < 1) {
      await new Promise((r) => setTimeout(r, 600));
      return fetchOnce(text, token, attempt + 1);
    }
    throw err;
  }
}

export async function synthesize(text: string, token: string): Promise<string> {
  const key = cacheKey(text);
  const hit = cache.get(key);
  if (hit) return hit;
  const pending = inflight.get(key);
  if (pending) return pending;

  const p = fetchOnce(text, token)
    .then((url) => {
      remember(key, url);
      return url;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// ----- Shared player + lip-sync amplitude -----

type Listener = (state: { speaking: boolean; amplitude: number; id: string | null }) => void;
const listeners = new Set<Listener>();
let currentAudio: HTMLAudioElement | null = null;
let currentId: string | null = null;
let audioCtx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let sourceNode: MediaElementAudioSourceNode | null = null;
let rafId: number | null = null;

function emit(speaking: boolean, amplitude: number) {
  listeners.forEach((l) => l({ speaking, amplitude, id: currentId }));
}

function tick() {
  if (!analyser) return;
  const buf = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i];
  const amp = Math.min(1, sum / buf.length / 128);
  emit(true, amp);
  rafId = requestAnimationFrame(tick);
}

function teardown() {
  if (rafId != null) cancelAnimationFrame(rafId);
  rafId = null;
  analyser = null;
  sourceNode = null;
  currentAudio = null;
  const wasId = currentId;
  currentId = null;
  emit(false, 0);
  void wasId;
}

export function stopSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  teardown();
}

export async function playSpeech(text: string, id: string, token: string): Promise<void> {
  stopSpeech();
  const url = await synthesize(text, token);
  const audio = new Audio(url);
  audio.crossOrigin = "anonymous";
  currentAudio = audio;
  currentId = id;

  try {
    if (!audioCtx)
      audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audioCtx.state === "suspended") await audioCtx.resume().catch(() => {});
    sourceNode = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    sourceNode.connect(analyser);
    analyser.connect(audioCtx.destination);
  } catch {
    // If Web Audio isn't available, we still play — just no lip-sync data.
  }

  audio.addEventListener("ended", teardown);
  audio.addEventListener("error", teardown);
  emit(true, 0.1);
  if (analyser) rafId = requestAnimationFrame(tick);
  await audio.play();
}

export function subscribeSpeech(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
