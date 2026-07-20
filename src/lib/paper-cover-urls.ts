// Client-side cover image URLs (CDN-hosted assets). Keyed by cover subject
// name matching `resolveCoverKey` in `src/assets/paper-covers/index.ts`.
import maths from "@/assets/paper-covers/maths.jpg.asset.json";
import english from "@/assets/paper-covers/english.jpg.asset.json";
import biology from "@/assets/paper-covers/biology.jpg.asset.json";
import chemistry from "@/assets/paper-covers/chemistry.jpg.asset.json";
import physics from "@/assets/paper-covers/physics.jpg.asset.json";
import geography from "@/assets/paper-covers/geography.jpg.asset.json";
import cs from "@/assets/paper-covers/computer-science.jpg.asset.json";
import history from "@/assets/paper-covers/history.jpg.asset.json";

const MAP: Record<string, string> = {
  maths: maths.url,
  english: english.url,
  biology: biology.url,
  chemistry: chemistry.url,
  physics: physics.url,
  geography: geography.url,
  computer_science: cs.url,
  history: history.url,
};

export function coverUrlForSubject(subject: string): string | null {
  const s = subject.toLowerCase();
  if (/math/.test(s)) return MAP.maths;
  if (/english|language|literature/.test(s)) return MAP.english;
  if (/physics/.test(s)) return MAP.physics;
  if (/chem/.test(s)) return MAP.chemistry;
  if (/bio/.test(s)) return MAP.biology;
  if (/geo/.test(s)) return MAP.geography;
  if (/computer|computing|cs\b/.test(s)) return MAP.computer_science;
  if (/history/.test(s)) return MAP.history;
  return null;
}
