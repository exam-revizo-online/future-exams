import { createFileRoute } from "@tanstack/react-router";
import { getRequestIP } from "@tanstack/react-start/server";
import { verifyClerkSessionToken } from "@/integrations/clerk/server-auth.server";
import {
  ATLAS_ALLOWED_TYPES,
  ATLAS_MAX_FILE_BYTES,
  resolveAtlasType,
  sanitizeAtlasFilename,
} from "@/lib/atlas/attachments";
import { ATLAS_BUCKET, atlasOwnerKey } from "@/lib/atlas/attachments.server";

/**
 * Atlas attachment upload. Accepts one file per request (the composer uploads in
 * parallel so users never press the button twice) and validates type + size
 * SERVER-SIDE before anything touches storage.
 *
 * Files land in the private `atlas-attachments` bucket under an owner-scoped
 * prefix (`u/<clerkUserId>/…` or `g/<random-browser-id>/…`). No public URL is
 * ever produced, and the chat route re-checks the prefix before reading a file.
 */

const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 40;
const rate = new Map<string, { count: number; windowStart: number }>();
function allow(ip: string) {
  const now = Date.now();
  const r = rate.get(ip);
  if (!r || now - r.windowStart > RATE_WINDOW_MS) {
    rate.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (r.count >= RATE_MAX) return false;
  r.count += 1;
  return true;
}

function bad(message: string, status = 400) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export const Route = createFileRoute("/api/atlas/attachment")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const ip = (() => {
          try {
            return getRequestIP({ xForwardedFor: true }) ?? "unknown";
          } catch {
            return "unknown";
          }
        })();
        if (!allow(ip)) return bad("Too many uploads. Please wait a few minutes.", 429);

        const auth = request.headers.get("authorization") ?? "";
        const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
        let userId: string | null = null;
        if (token) {
          try {
            ({ userId } = await verifyClerkSessionToken(token));
          } catch {
            userId = null;
          }
        }

        const ownerKey = atlasOwnerKey(userId, request.headers.get("x-atlas-guest"));
        if (!ownerKey) return bad("Attachments are unavailable in this browser session.", 400);

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return bad("Upload failed. Please try again.");
        }

        const file = form.get("file");
        if (!(file instanceof File)) return bad("No file received.");
        if (file.size === 0) return bad("That file is empty.");
        if (file.size > ATLAS_MAX_FILE_BYTES) {
          return bad(`"${file.name}" is too large (max ${Math.round(ATLAS_MAX_FILE_BYTES / (1024 * 1024))} MB).`);
        }

        const resolved = resolveAtlasType(file.name, file.type);
        if (!resolved) return bad(`"${file.name}" isn't a supported file type.`);
        const meta = ATLAS_ALLOWED_TYPES[resolved]!;

        const safeName = sanitizeAtlasFilename(file.name, meta.ext);
        const key = `${ownerKey}/${Date.now().toString(36)}-${crypto.randomUUID()}-${safeName}`;

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const bytes = new Uint8Array(await file.arrayBuffer());
          const { error } = await supabaseAdmin.storage.from(ATLAS_BUCKET).upload(key, bytes, {
            contentType: resolved,
            upsert: false,
          });
          if (error) {
            console.error("[atlas-attachment] upload error", error);
            return bad("Upload failed. Please try again.", 502);
          }
        } catch (e) {
          console.error("[atlas-attachment] unexpected error", e);
          return bad("Upload failed. Please try again.", 502);
        }

        return new Response(
          JSON.stringify({
            path: key,
            name: safeName,
            type: resolved,
            size: file.size,
            kind: meta.kind,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
