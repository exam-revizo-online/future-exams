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
import { cover as englishLiterature } from "./english-literature.cover";
import { cover as religiousStudies } from "./religious-studies.cover";
import { cover as french } from "./french.cover";
import { cover as spanish } from "./spanish.cover";
import { cover as combinedScience } from "./combined-science.cover";
import { cover as business } from "./business.cover";
import { cover as sociology } from "./sociology.cover";

export type CoverKey =
  | "maths" | "english" | "physics" | "chemistry"
  | "biology" | "geography" | "computer_science" | "history"
  | "english_literature" | "religious_studies" | "french" | "spanish"
  | "combined_science" | "business" | "sociology";

const COVERS: Record<CoverKey, string> = {
  maths, english, physics, chemistry, biology, geography,
  computer_science: cs, history,
  english_literature: englishLiterature,
  religious_studies: religiousStudies,
  french, spanish,
  combined_science: combinedScience,
  business, sociology,
};

// Resolve any free-form subject name to a cover key. Order matters: the more
// specific subjects (English Literature, Combined Science) must be tested
// before the generic ones (English, Biology/Chemistry/Physics).
export function resolveCoverKey(subject: string): CoverKey | null {
  const s = subject.toLowerCase();
  if (/combined\s*science|trilogy/.test(s)) return "combined_science";
  if (/english\s*lit|literature|eng_?lit/.test(s)) return "english_literature";
  if (/religious|\brs\b|religion/.test(s)) return "religious_studies";
  if (/sociolog/.test(s)) return "sociology";
  if (/business/.test(s)) return "business";
  if (/french/.test(s)) return "french";
  if (/spanish/.test(s)) return "spanish";
  if (/math/.test(s)) return "maths";
  if (/english|language/.test(s)) return "english";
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
