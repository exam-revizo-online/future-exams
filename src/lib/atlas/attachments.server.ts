/**
 * Server-side Atlas attachment helpers: owner scoping, storage access and
 * conversion of stored files into multimodal model content.
 *
 * Attachments live in the PRIVATE `atlas-attachments` bucket, which has no RLS
 * policies at all — only the service-role client used here can read it, so raw
 * storage URLs are never reachable from a browser. Every path is namespaced by
 * an owner key and re-validated on use, so one user can never reference
 * another user's file.
 */

import { unzipSync, strFromU8 } from "fflate";
import {
  ATLAS_ALLOWED_TYPES,
  ATLAS_MAX_ATTACHMENTS,
  ATLAS_MAX_FILE_BYTES,
  type AtlasAttachment,
} from "@/lib/atlas/attachments";

export const ATLAS_BUCKET = "atlas-attachments";

export function atlasOwnerKey(userId: string | null, guestId: string | null): string | null {
  if (userId) return `u/${userId.replace(/[^A-Za-z0-9_-]/g, "")}`;
  const g = (guestId ?? "").trim();
  if (/^[a-z0-9]{24,64}$/.test(g)) return `g/${g}`;
  return null;
}

export function ownsAtlasPath(ownerKey: string, path: string): boolean {
  return typeof path === "string" && !path.includes("..") && path.startsWith(`${ownerKey}/`);
}

async function downloadAttachment(path: string): Promise<Uint8Array | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from(ATLAS_BUCKET).download(path);
  if (error || !data) return null;
  return new Uint8Array(await data.arrayBuffer());
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function docxToText(bytes: Uint8Array): string {
  try {
    const files = unzipSync(bytes);
    const doc = files["word/document.xml"];
    if (!doc) return "";
    const xml = strFromU8(doc);
    return xml
      .replace(/<\/w:p>/g, "\n")
      .replace(/<w:tab[^>]*\/>/g, "\t")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  } catch {
    return "";
  }
}

export type ModelContentBlock =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

/**
 * Turns validated attachment references into model content blocks so Atlas can
 * actually read the screenshot / paper / notes the student attached.
 */
export async function buildAtlasAttachmentBlocks(
  ownerKey: string,
  attachments: AtlasAttachment[],
): Promise<{ blocks: ModelContentBlock[]; notes: string[] }> {
  const blocks: ModelContentBlock[] = [];
  const notes: string[] = [];

  for (const a of attachments.slice(0, ATLAS_MAX_ATTACHMENTS)) {
    if (!ownsAtlasPath(ownerKey, a.path)) {
      notes.push(`An attachment could not be accessed and has been ignored.`);
      continue;
    }
    const meta = ATLAS_ALLOWED_TYPES[a.type];
    if (!meta) {
      notes.push(`"${a.name}" is an unsupported file type and was ignored.`);
      continue;
    }
    const bytes = await downloadAttachment(a.path);
    if (!bytes || bytes.length === 0 || bytes.length > ATLAS_MAX_FILE_BYTES) {
      notes.push(`"${a.name}" could not be read.`);
      continue;
    }

    if (meta.kind === "image") {
      blocks.push({ type: "image_url", image_url: { url: `data:${a.type};base64,${toBase64(bytes)}` } });
      notes.push(`The student attached an image named "${a.name}" — read it and use what you can see.`);
    } else if (meta.kind === "pdf") {
      blocks.push({ type: "file", file: { filename: a.name, file_data: `data:application/pdf;base64,${toBase64(bytes)}` } });
      notes.push(`The student attached a PDF named "${a.name}".`);
    } else if (meta.kind === "text") {
      const text = strFromU8(bytes).slice(0, 20_000);
      blocks.push({ type: "text", text: `Contents of attached file "${a.name}":\n\n${text}` });
    } else if (meta.kind === "doc") {
      const text = docxToText(bytes).slice(0, 20_000);
      if (text) blocks.push({ type: "text", text: `Contents of attached document "${a.name}":\n\n${text}` });
      else notes.push(`"${a.name}" couldn't be read as text — ask the student to paste the key part or send a PDF/screenshot.`);
    }
  }

  return { blocks, notes };
}
