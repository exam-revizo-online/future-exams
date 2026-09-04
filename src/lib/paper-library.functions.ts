/**
 * Admin-only controls for the stored-PDF library: honest status plus a
 * time-budgeted pre-generation run.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";
import type { LibraryStatus, PrewarmReport } from "@/lib/paper-library.server";

export type { LibraryStatus, PrewarmReport };

export const getPaperLibraryStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<LibraryStatus> => {
    const { assertAdmin } = await import("@/lib/admin/guard.server");
    await assertAdmin(context.userId as string);
    const { libraryStatus } = await import("@/lib/paper-library.server");
    return libraryStatus();
  });

export const prewarmPaperLibrary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        budgetMs: z.number().int().min(5_000).max(240_000).optional(),
        maxVariants: z.number().int().min(1).max(500).optional(),
      })
      .parse(i ?? {}),
  )
  .handler(async ({ data, context }): Promise<PrewarmReport> => {
    const { assertAdmin, logAdminAction } = await import("@/lib/admin/guard.server");
    const actorId = await assertAdmin(context.userId as string);
    const { prewarmPapers } = await import("@/lib/paper-library.server");
    const report = await prewarmPapers({
      ...(data.budgetMs !== undefined ? { budgetMs: data.budgetMs } : {}),
      ...(data.maxVariants !== undefined ? { maxVariants: data.maxVariants } : {}),
    });
    await logAdminAction({
      actorId,
      action: "prewarm_papers",
      targetType: "paper_library",
      meta: {
        considered: report.considered,
        completed: report.completed.length,
        errors: report.errors.length,
        durationMs: report.durationMs,
      },
    });
    return report;
  });
