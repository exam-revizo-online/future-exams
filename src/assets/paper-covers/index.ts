// Revizo official practice paper covers. Do NOT modify unless the user
// explicitly ships a new cover. Each entry is a base64-encoded JPEG that gets
// embedded as page 1 of every generated PDF.
import { cover as maths } from "./maths.cover";
import { cover as english } from "./english.cover";
import { cover as physics } from "./physics.cover";
import { cover as chemistry } from "./chemistry.cover";
import { cover as biology } from "./biology.cover";
import { cover as geography } from "./geography.cover";
import { cover as cs } from "./cs.cover";
import { cover as history } from "./history.cover";

export type CoverKey =
  | "maths" | "english" | "physics" | "chemistry"
  | "biology" | "geography" | "computer_science" | "history";

const COVERS: Record<CoverKey, string> = {
  maths, english, physics, chemistry, biology, geography,
  computer_science: cs, history,
};

// Resolve any free-form subject name to a cover key.
export function resolveCoverKey(subject: string): CoverKey | null {
  const s = subject.toLowerCase();
  if (/math/.test(s)) return "maths";
  if (/english|language|literature/.test(s)) return "english";
  if (/physics/.test(s)) return "physics";
  if (/chem/.test(s)) return "chemistry";
  if (/bio/.test(s)) return "biology";
  if (/geo/.test(s)) return "geography";
  if (/computer|computing|cs\b/.test(s)) return "computer_science";
  if (/history/.test(s)) return "history";
  return null;
}

export function getCoverBase64(subject: string): string | null {
  const key = resolveCoverKey(subject);
  return key ? COVERS[key] : null;
}

function decodeBase64(b64: string): Uint8Array {
  // Works in both Node/Cloudflare Workers runtimes.
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function getCoverBytes(subject: string): Uint8Array | null {
  const b64 = getCoverBase64(subject);
  return b64 ? decodeBase64(b64) : null;
}
