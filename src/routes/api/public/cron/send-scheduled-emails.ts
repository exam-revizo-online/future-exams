import { createFileRoute } from "@tanstack/react-router";

/**
 * Cron-only endpoint to send scheduled Revizo emails.
 * Protected by the Supabase anon key (apikey header) — same pattern as
 * other public cron callers. Add this URL to a pg_cron job.
 */

export const Route = createFileRoute("/api/public/cron/send-scheduled-emails")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
        const apikey =
          request.headers.get("apikey") ??
          request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
        if (!expected || apikey !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }
        try {
          const { runScheduledEmails, processPermanentDeletions } = await import("@/lib/email/scheduled.server");
          const [stats, deletions] = await Promise.all([
            runScheduledEmails(),
            processPermanentDeletions(),
          ]);
          return Response.json({ ok: true, stats, deletions });
        } catch (e) {
          console.error("[cron] runScheduledEmails crashed", e);
          return Response.json({ ok: false, error: "internal" }, { status: 500 });
        }
      },
    },
  },
});
