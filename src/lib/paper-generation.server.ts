/**
 * Multi-stage practice paper generation.
 *
 * Generating a full paper needs several minutes of model time — far more than
 * a single web request is allowed to take, which is why downloads used to spin
 * and then fail with no error at all. Work is now recorded in `paper_jobs` and
 * advanced one short stage at a time, so every request returns quickly and the
 * client can poll until the PDF exists.
 *
 * Output is cached per `library_key` (subject + paper label), so the second
 * buyer of the same paper gets an instant download.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import type { PaperDraft, PaperStageOpts } from "@/lib/ai-paper.server";

const BUCKET = "predicted-papers";
export const TOTAL_STAGES = 4;

export type PaperSpec = PaperStageOpts & {
  libraryKey: string;
  /** Present when the buyer chose an exam-board / tier version. */
  variantId?: string;
  productKey?: string;
  boardStyle?: string;
  paperId?: string;
};

export type JobView = {
  jobId: string;
  status: "queued" | "in_progress" | "completed" | "failed";
  stage: number;
  totalStages: number;
  pdfPath: string | null;
  error: string | null;
  message: string;
};

const STAGE_MESSAGES = [
  "Writing your exam questions…",
  "Marking scheme in progress…",
  "Adding examiner tips and topic guidance…",
  "Typesetting your PDF…",
];

export function stageMessage(stage: number) {
  return STAGE_MESSAGES[Math.min(stage, STAGE_MESSAGES.length - 1)] ?? "Preparing your paper…";
}

export function libraryKeyFor(label: string) {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

/** Derive a generation spec from a purchase's paper label. */
export function specFromLabel(label: string, notes?: string | null): PaperSpec {
  const board = label.match(/\(([^)]+)\)/)?.[1]?.split(",")[0]?.trim() || "AQA";
  const subject = label.match(/^(?:GCSE|A-Level|AS-Level)\s+([^(),-]+)/i)?.[1]?.trim() || "Revision";
  const aLevel = /a-level|as-level/i.test(label);
  return {
    libraryKey: libraryKeyFor(label),
    paperLabel: label,
    subject,
    examBoardStyle: board,
    tier: /foundation/i.test(label) ? "Foundation" : "Higher",
    timeAllowed: aLevel ? "2 hours" : "1 hour 30 minutes",
    totalMarks: aLevel ? 100 : 80,
    notes: notes ?? undefined,
  };
}

/**
 * Generation spec for a purchase.
 *
 * When the buyer picked a board style and tier, that exact version drives the
 * spec (its own library key, blueprint brief, mark total and timing) so each
 * variant generates a genuinely different paper. Older purchases with no stored
 * version fall back to parsing the paper label.
 */
export async function specForPurchase(purchase: {
  id: string;
  paper_label: string | null;
  notes: string | null;
}): Promise<PaperSpec> {
  const label = purchase.paper_label ?? "Revizo Practice Paper";
  try {
    const { getPurchaseVariant, specFromSelection } = await import("@/lib/variants/variants.server");
    const stored = await getPurchaseVariant(purchase.id);
    if (stored) {
      const spec = specFromSelection(stored);
      return {
        ...spec,
        productKey: stored.productKey,
        boardStyle: stored.boardStyle,
        paperId: stored.paperId,
        notes: [spec.notes, purchase.notes].filter(Boolean).join("\n\n"),
      };
    }
  } catch (e) {
    console.warn("[paper-jobs] variant_spec_skipped", (e as Error)?.message);
  }
  return specFromLabel(label, purchase.notes);
}

function view(row: {
  id: string;
  status: string;
  stage: number;
  total_stages: number;
  pdf_path: string | null;
  error: string | null;
}): JobView {
  return {
    jobId: row.id,
    status: row.status as JobView["status"],
    stage: row.stage,
    totalStages: row.total_stages,
    pdfPath: row.pdf_path,
    error: row.error,
    message:
      row.status === "completed"
        ? "Your paper is ready."
        : row.status === "failed"
          ? (row.error ?? "Generation failed.")
          : stageMessage(row.stage),
  };
}

const JOB_COLS = "id, status, stage, total_stages, pdf_path, error, spec, draft, attempts, library_key";

/**
 * Find a reusable finished paper, or create/return a live job for this spec.
 */
export async function ensurePaperJob(spec: PaperSpec): Promise<JobView> {
  const { data: existing } = await supabaseAdmin
    .from("paper_jobs")
    .select(JOB_COLS)
    .eq("library_key", spec.libraryKey)
    .order("created_at", { ascending: false })
    .limit(5);

  const done = existing?.find((j) => j.status === "completed" && j.pdf_path);
  if (done) return view(done);

  const live = existing?.find((j) => j.status === "queued" || j.status === "in_progress");
  if (live) {
    // A job stuck "in_progress" (request died mid-stage) is re-queued so the
    // next poll picks it up instead of hanging forever.
    if (live.status === "in_progress") {
      await supabaseAdmin.from("paper_jobs").update({ status: "queued" }).eq("id", live.id);
      return view({ ...live, status: "queued" });
    }
    return view(live);
  }

  const { data: created, error } = await supabaseAdmin
    .from("paper_jobs")
    .insert({
      library_key: spec.libraryKey,
      spec: spec as unknown as Json,
      total_stages: TOTAL_STAGES,
      status: "queued",
      stage: 0,
    })
    .select(JOB_COLS)
    .single();
  if (error || !created) throw new Error(error?.message ?? "Could not start paper generation");
  return view(created);
}

/** Read the current state of a job without doing any work. */
export async function readPaperJob(jobId: string): Promise<JobView> {
  const { data, error } = await supabaseAdmin.from("paper_jobs").select(JOB_COLS).eq("id", jobId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Generation job not found");
  return view(data);
}

/**
 * Run at most one stage of the job and return the updated state.
 * Safe to call repeatedly; completed jobs return immediately.
 */
export async function advancePaperJob(jobId: string): Promise<JobView> {
  const { data: job, error } = await supabaseAdmin.from("paper_jobs").select(JOB_COLS).eq("id", jobId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!job) throw new Error("Generation job not found");
  if (job.status === "completed" || job.status === "failed") return view(job);

  if (job.status === "in_progress") {
    // Another request is mid-stage; let the caller keep polling.
    return view(job);
  }

  await supabaseAdmin
    .from("paper_jobs")
    .update({ status: "in_progress", claimed_at: new Date().toISOString() })
    .eq("id", jobId);

  const spec = job.spec as unknown as PaperSpec;
  const draft = (job.draft ?? {}) as PaperDraft;

  try {
    const ai = await import("@/lib/ai-paper.server");
    let nextDraft: PaperDraft = draft;
    let pdfPath: string | null = job.pdf_path;

    if (job.stage === 0) {
      nextDraft = { ...draft, ...(await ai.generateQuestionsStage(spec)) };
    } else if (job.stage === 1) {
      nextDraft = { ...draft, ...(await ai.generateMarkSchemeStage({ ...spec, questions: draft.questions ?? "" })) };
      // Questions are final at this point, so this is where originality and
      // mark totals are checked and fingerprinted against sibling variants.
      if (spec.variantId && spec.productKey && nextDraft.questions) {
        const { validateAndRecordQuestions } = await import("@/lib/variants/variants.server");
        const result = await validateAndRecordQuestions({
          variantId: spec.variantId,
          productKey: spec.productKey,
          subject: spec.subject,
          boardStyle: spec.boardStyle ?? spec.examBoardStyle,
          tier: spec.tier ?? null,
          paperId: spec.paperId ?? spec.libraryKey,
          expectedMarks: spec.totalMarks ?? 80,
          questions: nextDraft.questions,
        });
        if (!result.ok) {
          console.warn("[paper-jobs] variant_quality", { jobId, problems: result.problems });
          // One rewrite attempt: clear the questions and go back to stage 0.
          if ((job.attempts ?? 0) < 1) {
            const { data: reset } = await supabaseAdmin
              .from("paper_jobs")
              .update({
                stage: 0,
                draft: {} as unknown as Json,
                status: "queued",
                attempts: (job.attempts ?? 0) + 1,
                error: null,
                updated_at: new Date().toISOString(),
              })
              .eq("id", jobId)
              .select(JOB_COLS)
              .single();
            if (reset) return view(reset);
          }
        }
      }
    } else if (job.stage === 2) {
      nextDraft = { ...draft, ...(await ai.generateStudyStage({ ...spec, questions: draft.questions ?? "" })) };
    } else {
      const { renderRevizoPaperPdf } = await import("@/lib/pdf-render.server");
      const pdf = await renderRevizoPaperPdf({
        title: spec.paperLabel,
        subject: spec.subject,
        examBoardStyle: `${spec.examBoardStyle}-style`,
        tier: spec.tier,
        timeAllowed: spec.timeAllowed ?? "1 hour 30 minutes",
        totalMarks: spec.totalMarks ?? 80,
        sections: ai.draftToSections(draft),
      });
      pdfPath = `library/${spec.libraryKey}.pdf`;
      const { error: upErr } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(pdfPath, pdf, { contentType: "application/pdf", upsert: true });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
    }

    const stage = job.stage + 1;
    const completed = stage >= job.total_stages;
    const { data: updated, error: upErr2 } = await supabaseAdmin
      .from("paper_jobs")
      .update({
        stage,
        draft: nextDraft as unknown as Json,
        pdf_path: pdfPath,
        status: completed ? "completed" : "queued",
        error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .select(JOB_COLS)
      .single();
    if (upErr2 || !updated) throw new Error(upErr2?.message ?? "Could not save generation progress");
    return view(updated);
  } catch (e) {
    const message = (e as Error)?.message ?? "Generation failed";
    const attempts = (job.attempts ?? 0) + 1;
    const giveUp = attempts >= 4;
    console.error("[paper-jobs] stage_failed", { jobId, stage: job.stage, attempts, message });
    const { data: updated } = await supabaseAdmin
      .from("paper_jobs")
      .update({
        attempts,
        status: giveUp ? "failed" : "queued",
        error: message,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .select(JOB_COLS)
      .single();
    if (updated) return view(updated);
    throw e;
  }
}

/** Attach a finished library PDF to a purchase so it downloads instantly later. */
export async function linkPurchasePdf(purchaseId: string, pdfPath: string) {
  await supabaseAdmin.from("purchases").update({ pdf_path: pdfPath }).eq("id", purchaseId);
}

export async function createSignedUrl(path: string, fileName?: string): Promise<string> {
  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(path, 600, { download: fileName ?? path.split("/").pop() ?? "revizo-paper.pdf" });
  if (error || !data) throw new Error(error?.message ?? "Could not create download link");
  return data.signedUrl;
}
