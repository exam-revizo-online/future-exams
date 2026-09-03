/**
 * Pre-generation engine.
 *
 * Enumerates every genuinely valid, available catalogue variant and stores its
 * question paper / mark scheme / ZIP triplet *before* a student clicks, so
 * "Open PDF" is instant. Work is time-budgeted: each run advances as many
 * generation stages as it can inside the budget and reports exactly what it did,
 * so it is safe to call from an admin button or a cron schedule.
 */
import { SUBJECT_VARIANTS, resolveVariant, type VariantSelection } from "@/lib/variants/catalogue";

export type LibraryVariant = {
  variantId: string;
  libraryKey: string;
  label: string;
  subject: string;
  selection: VariantSelection;
};

/** Every valid available combination in the catalogue — no invalid variants. */
export async function enumerateAvailableVariants(): Promise<LibraryVariant[]> {
  const { variantId, variantLibraryKey, variantLabel } = await import("@/lib/variants/catalogue");
  const { isPePaper } = await import("@/lib/pe-availability");
  const out: LibraryVariant[] = [];
  const seen = new Set<string>();

  for (const config of SUBJECT_VARIANTS) {
    if (isPePaper(config.subject)) continue;
    const tiers: (string | null)[] = config.tiers.length ? config.tiers : [null];
    for (const board of config.boards) {
      for (const tier of tiers) {
        for (const paper of config.papers) {
          const res = resolveVariant({
            productKey: config.productKey,
            boardStyle: board,
            tier,
            paperId: paper.id,
          });
          if (res.availability !== "available" || !res.selection) continue;
          const id = variantId(res.selection);
          if (seen.has(id)) continue;
          seen.add(id);
          out.push({
            variantId: id,
            libraryKey: variantLibraryKey(res.selection),
            label: variantLabel(res.selection),
            subject: config.subject,
            selection: res.selection,
          });
        }
      }
    }
  }
  return out;
}

export type LibraryStatus = {
  total: number;
  stored: number;
  preparing: number;
  missing: number;
  failed: number;
  variants: Array<{
    variantId: string;
    label: string;
    subject: string;
    state: "stored" | "preparing" | "failed" | "missing";
    stage?: number;
    totalStages?: number;
    error?: string | null;
  }>;
};

/** Honest report of what is really stored right now. */
export async function libraryStatus(): Promise<LibraryStatus> {
  const gen = await import("@/lib/paper-generation.server");
  const variants = await enumerateAvailableVariants();
  const rows: LibraryStatus["variants"] = [];
  let stored = 0;
  let preparing = 0;
  let failed = 0;

  for (const v of variants) {
    const [avail, job] = await Promise.all([
      gen.resourceAvailability(v.libraryKey),
      gen.jobStatusForLibraryKey(v.libraryKey),
    ]);
    if (avail.question && avail.markscheme && avail.zip) {
      stored += 1;
      rows.push({ variantId: v.variantId, label: v.label, subject: v.subject, state: "stored" });
      continue;
    }
    if (job?.status === "queued" || job?.status === "in_progress") {
      preparing += 1;
      rows.push({
        variantId: v.variantId,
        label: v.label,
        subject: v.subject,
        state: "preparing",
        stage: job.stage,
        totalStages: job.totalStages,
      });
      continue;
    }
    if (job?.status === "failed") {
      failed += 1;
      rows.push({
        variantId: v.variantId,
        label: v.label,
        subject: v.subject,
        state: "failed",
        error: job.error,
      });
      continue;
    }
    rows.push({ variantId: v.variantId, label: v.label, subject: v.subject, state: "missing" });
  }

  return {
    total: variants.length,
    stored,
    preparing,
    failed,
    missing: variants.length - stored - preparing - failed,
    variants: rows,
  };
}

export type PrewarmReport = {
  budgetMs: number;
  durationMs: number;
  considered: number;
  alreadyStored: number;
  stagesRun: number;
  completed: string[];
  advanced: string[];
  errors: Array<{ variantId: string; message: string }>;
  remaining: number;
};

/**
 * Advance stored-paper generation inside a time budget.
 * Returns only work that actually happened — never a claimed success.
 */
export async function prewarmPapers(opts?: {
  budgetMs?: number;
  maxVariants?: number;
}): Promise<PrewarmReport> {
  const budgetMs = Math.min(Math.max(opts?.budgetMs ?? 45_000, 5_000), 240_000);
  const startedAt = Date.now();
  const gen = await import("@/lib/paper-generation.server");
  const { specFromSelection } = await import("@/lib/variants/variants.server");

  const variants = await enumerateAvailableVariants();
  const report: PrewarmReport = {
    budgetMs,
    durationMs: 0,
    considered: 0,
    alreadyStored: 0,
    stagesRun: 0,
    completed: [],
    advanced: [],
    errors: [],
    remaining: 0,
  };

  const queue = typeof opts?.maxVariants === "number" ? variants.slice(0, opts.maxVariants) : variants;

  for (const v of queue) {
    if (Date.now() - startedAt > budgetMs) break;
    report.considered += 1;
    try {
      const avail = await gen.resourceAvailability(v.libraryKey);
      if (avail.question && avail.markscheme && avail.zip) {
        report.alreadyStored += 1;
        continue;
      }
      const spec = { ...specFromSelection(v.selection), productKey: v.selection.productKey, boardStyle: v.selection.boardStyle, paperId: v.selection.paperId };
      let job = await gen.ensurePaperJob(spec);
      while (job.status !== "completed" && job.status !== "failed" && Date.now() - startedAt <= budgetMs) {
        job = await gen.advancePaperJob(job.jobId);
        report.stagesRun += 1;
      }
      if (job.status === "completed") report.completed.push(v.variantId);
      else if (job.status === "failed") report.errors.push({ variantId: v.variantId, message: job.error ?? "failed" });
      else report.advanced.push(v.variantId);
    } catch (e) {
      report.errors.push({ variantId: v.variantId, message: (e as Error)?.message ?? "unknown error" });
    }
  }

  report.durationMs = Date.now() - startedAt;
  report.remaining = Math.max(0, queue.length - report.considered);
  return report;
}
