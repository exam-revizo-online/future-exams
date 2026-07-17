import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "crypto";

/**
 * Cron-only endpoint to send scheduled Revizo emails.
 * Protected by the Supabase service role key (server-only secret) provided
 * by pg_cron in the Authorization: Bearer header. The publishable/anon key
 * is NOT accepted here, it is in the public client bundle and would let
 * anyone trigger email sends and permanent account deletions.
 */

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export const Route = createFileRoute("/api/public/cron/send-scheduled-emails")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.SUPABASE_SERVICE_ROLE_KEY;
        const provided =
          request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ??
          request.headers.get("apikey") ??
          "";
        if (!expected || !provided || !safeEqual(provided, expected)) {
          return new Response("Unauthorized", { status: 401 });
        }
        const startedAt = Date.now();
        try {
          const { runScheduledEmails, processPermanentDeletions } = await import("@/lib/email/scheduled.server");
          const [stats, deletions] = await Promise.all([
            runScheduledEmails(),
            processPermanentDeletions(),
          ]);
          const durationMs = Date.now() - startedAt;
          console.log("[cron] runScheduledEmails ok", { durationMs, stats, deletions });
          return Response.json({ ok: true, durationMs, stats, deletions });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          console.error("[cron] runScheduledEmails crashed", { durationMs: Date.now() - startedAt, msg });
          return Response.json({ ok: false, error: "internal", message: msg }, { status: 500 });
        }
      },
    },
  },
});

