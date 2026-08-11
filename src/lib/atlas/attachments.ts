/**
 * Shared Atlas attachment rules — imported by both the browser composer and the
 * server upload/chat routes so client-side and server-side validation agree.
 */

export type AtlasAttachmentKind = "image" | "pdf" | "text" | "doc";

export type AtlasAttachment = {
  /** Private storage path — never a public URL. */
  path: string;
  name: string;
  type: string;
  size: number;
  kind: AtlasAttachmentKind;
};

export const ATLAS_MAX_ATTACHMENTS = 4;
export const ATLAS_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ATLAS_ALLOWED_TYPES: Record<string, { kind: AtlasAttachmentKind; ext: string }> = {
  "image/png": { kind: "image", ext: "png" },
  "image/jpeg": { kind: "image", ext: "jpg" },
  "image/webp": { kind: "image", ext: "webp" },
  "application/pdf": { kind: "pdf", ext: "pdf" },
  "text/plain": { kind: "text", ext: "txt" },
  "text/markdown": { kind: "text", ext: "md" },
  "text/csv": { kind: "text", ext: "csv" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { kind: "doc", ext: "docx" },
};

export const ATLAS_ACCEPT_ATTR = ".png,.jpg,.jpeg,.webp,.pdf,.txt,.md,.csv,.docx,image/png,image/jpeg,image/webp,application/pdf,text/plain";

const EXT_TO_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Resolves a trustworthy MIME type from the browser type plus the extension. */
export function resolveAtlasType(name: string, type: string): string | null {
  if (type && ATLAS_ALLOWED_TYPES[type]) return type;
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const fromExt = EXT_TO_TYPE[ext];
  return fromExt && ATLAS_ALLOWED_TYPES[fromExt] ? fromExt : null;
}

export function atlasKindFor(type: string): AtlasAttachmentKind | null {
  return ATLAS_ALLOWED_TYPES[type]?.kind ?? null;
}

/** Strips paths, control characters and anything non-portable from a filename. */
export function sanitizeAtlasFilename(raw: string, fallbackExt: string): string {
  const base = (raw.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f]/g, "").trim();
  const cleaned = base
    .replace(/[^A-Za-z0-9._ -]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^\.+/, "")
    .slice(0, 80);
  if (!cleaned || cleaned === "_") return `attachment.${fallbackExt}`;
  return /\.[A-Za-z0-9]{1,5}$/.test(cleaned) ? cleaned : `${cleaned}.${fallbackExt}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function attachmentTypeLabel(a: { type: string; name: string }): string {
  const ext = a.name.split(".").pop()?.toUpperCase();
  if (ext && ext.length <= 5) return ext;
  return a.type.split("/").pop()?.toUpperCase() ?? "FILE";
}

/** Random, unguessable browser-scoped id used to namespace guest attachments. */
const GUEST_KEY = "atlas.attachOwner";
export function getAtlasGuestOwnerId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(GUEST_KEY);
    if (existing && /^[a-z0-9]{24,}$/.test(existing)) return existing;
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 32);
    window.localStorage.setItem(GUEST_KEY, id);
    return id;
  } catch {
    return "";
  }
}
