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
import englishLiterature from "@/assets/paper-covers/english-literature.jpg.asset.json";
import religiousStudies from "@/assets/paper-covers/religious-studies.jpg.asset.json";
import french from "@/assets/paper-covers/french.jpg.asset.json";
import spanish from "@/assets/paper-covers/spanish.jpg.asset.json";
import combinedScience from "@/assets/paper-covers/combined-science.jpg.asset.json";
import business from "@/assets/paper-covers/business.jpg.asset.json";
import sociology from "@/assets/paper-covers/sociology.jpg.asset.json";

const MAP: Record<string, string> = {
  maths: maths.url,
  english: english.url,
  biology: biology.url,
  chemistry: chemistry.url,
  physics: physics.url,
  geography: geography.url,
  computer_science: cs.url,
  history: history.url,
  english_literature: englishLiterature.url,
  religious_studies: religiousStudies.url,
  french: french.url,
  spanish: spanish.url,
  combined_science: combinedScience.url,
  business: business.url,
  sociology: sociology.url,
};

// Keep the ordering identical to `resolveCoverKey` on the server so the
// browser preview and the generated PDF always show the same artwork.
export function coverUrlForSubject(subject: string): string | null {
  const s = subject.toLowerCase();
  if (/combined\s*science|trilogy/.test(s)) return MAP.combined_science;
  if (/english\s*lit|literature|eng_?lit/.test(s)) return MAP.english_literature;
  if (/religious|\brs\b|religion/.test(s)) return MAP.religious_studies;
  if (/sociolog/.test(s)) return MAP.sociology;
  if (/business/.test(s)) return MAP.business;
  if (/french/.test(s)) return MAP.french;
  if (/spanish/.test(s)) return MAP.spanish;
  if (/math/.test(s)) return MAP.maths;
  if (/english|language/.test(s)) return MAP.english;
  if (/physics/.test(s)) return MAP.physics;
  if (/chem/.test(s)) return MAP.chemistry;
  if (/bio/.test(s)) return MAP.biology;
  if (/geo/.test(s)) return MAP.geography;
  if (/computer|computing|cs\b/.test(s)) return MAP.computer_science;
  if (/history/.test(s)) return MAP.history;
  return null;
}
