// Simple localStorage-backed progress store for Revizo papers.
// Keyed per paper id. Values are strings (MCQ selection or textarea contents).

type Progress = Record<string, string>;

const key = (paperId: string) => `paper:${paperId}`;

export function loadPaperProgress(paperId: string): Progress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key(paperId));
    return raw ? (JSON.parse(raw) as Progress) : {};
  } catch {
    return {};
  }
}

export function savePaperProgress(paperId: string, patch: Progress): void {
  if (typeof window === "undefined") return;
  try {
    const current = loadPaperProgress(paperId) ?? {};
    const next = { ...current, ...patch };
    window.localStorage.setItem(key(paperId), JSON.stringify(next));
  } catch {
    /* quota or private mode, ignore */
  }
}

export function clearPaperProgress(paperId: string): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(key(paperId)); } catch { /* ignore */ }
}
