import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "crypto";

/**
 * Cron-only endpoint that pre-generates and stores practice-paper PDFs before
 * students click, so "Open PDF" is instant.
 *
 * Protected by the server-only Supabase service role key supplied by the caller
 * in `Authorization: Bearer …`. The publishable/anon key is NOT accepted: it
 * ships in the browser bundle and would let anyone burn generation budget.
 */

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

export const Route = createFileRoute("/api/public/cron/prewarm-papers")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        const provided =
          request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ??
          request.headers.get("apikey") ??
          "";
        if (!expected || !provided || !safeEqual(provided, expected)) {
          return new Response("Unauthorized", { status: 401 });
        }
        try {
          const url = new URL(request.url);
          const budgetRaw = Number(url.searchParams.get("budgetMs"));
          const maxRaw = Number(url.searchParams.get("maxVariants"));
          const { prewarmPapers } = await import("@/lib/paper-library.server");
          const report = await prewarmPapers({
            budgetMs: Number.isFinite(budgetRaw) && budgetRaw > 0 ? budgetRaw : 45_000,
            ...(Number.isFinite(maxRaw) && maxRaw > 0 ? { maxVariants: Math.floor(maxRaw) } : {}),
          });
          console.log("[cron] prewarm-papers", {
            considered: report.considered,
            completed: report.completed.length,
            errors: report.errors.length,
            durationMs: report.durationMs,
          });
          return Response.json({ ok: true, report });
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          console.error("[cron] prewarm-papers crashed", msg);
          return Response.json({ ok: false, error: "internal", message: msg }, { status: 500 });
        }
      },
    },
  },
});
