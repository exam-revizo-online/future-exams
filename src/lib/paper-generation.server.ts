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
import { validatePaperPair, pairValidationSummary } from "@/lib/paper-pair-validator";
import { isPaperClaimStale, canRecoverHistoricalFailure, mustPausePaperPreparation } from "@/lib/paper-job-recovery";

const BUCKET = "predicted-papers";
export const TOTAL_STAGES = 4;

/** How many full regenerations a pair may take before the job is failed. */
export const MAX_PAIR_ATTEMPTS = 3;

/** A claimed stage may be recovered only after the worker has clearly expired. */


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

const JOB_COLS = "id, status, stage, total_stages, pdf_path, error, spec, draft, attempts, library_key, claimed_at";

/**
 * Is a finished job genuinely publishable?
 *
 * Requires the real permanent question PDF, mark-scheme PDF and ZIP to exist and
 * be non-trivial, and the stored draft to pass the deterministic pair validator.
 */
async function verifyCompletedJob(
  job: { id: string; pdf_path: string | null; draft: unknown },
  spec: PaperSpec,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const key = job.pdf_path ? libraryKeyFromPath(job.pdf_path) : null;
  if (!key) return { ok: false, reason: "stored path is not a library pair path" };
  const avail = await resourceAvailability(key);
  if (!avail.question || !avail.markscheme || !avail.zip) {
    return { ok: false, reason: "stored question/mark-scheme/ZIP objects are missing or too small" };
  }
  const draft = (job.draft ?? {}) as PaperDraft;
  if (!draft.questions || !draft.markscheme) return { ok: false, reason: "no stored draft to re-validate" };
  const verdict = validatePaperPair(draft.questions, draft.markscheme, spec.totalMarks ?? 80);
  if (!verdict.ok) return { ok: false, reason: pairValidationSummary(verdict) };
  return { ok: true };
}


/**
 * Find a reusable finished paper, or create/return a live job for this spec.
 */
export async function ensurePaperJob(spec: PaperSpec): Promise<JobView> {
  const { data: existing, error: readError } = await supabaseAdmin
    .from("paper_jobs")
    .select(JOB_COLS)
    .eq("library_key", spec.libraryKey)
    .order("created_at", { ascending: false })
    .limit(5);
  if (readError) throw new Error("Could not check paper preparation. Please try again.");

  const recoverable = existing?.find((job) => job.status === "failed" && canRecoverHistoricalFailure(job.error));
  if (recoverable) {
    const { data: restarted, error: restartError } = await supabaseAdmin.from("paper_jobs")
      .update({ status: "queued", stage: 0, attempts: 0, draft: {}, error: null, claimed_at: null })
      .eq("id", recoverable.id).eq("status", "failed").eq("error", recoverable.error ?? "")
      .select(JOB_COLS).maybeSingle();
    if (restartError) throw new Error("Could not restart paper preparation. Please try again.");
    if (restarted) return view(restarted);
  }

  // A completed job is only reused when its real stored pair still exists AND
  // its stored draft still passes the deterministic pair validator. A job whose
  // pdf_path merely looks right (old invalid pilots included) is regenerated.
  const candidate = existing?.find((j) => j.status === "completed" && j.pdf_path?.endsWith("-question.pdf"));
  if (candidate) {
    const verdict = await verifyCompletedJob(candidate, spec);
    if (verdict.ok) return view(candidate);
    console.warn("[paper-jobs] completed_job_rejected", {
      jobId: candidate.id,
      libraryKey: spec.libraryKey,
      reason: verdict.reason,
    });
    await supabaseAdmin
      .from("paper_jobs")
      .update({ status: "failed", error: `Superseded: ${verdict.reason}` })
      .eq("id", candidate.id);
  }




  const live = existing?.find((j) => j.status === "queued" || j.status === "in_progress");
  if (live) {
    // Do not steal a live claim from the hourly pre-warmer or another viewer.
    // Only recover a claim after its worker has had enough time to expire.
    if (live.status === "in_progress") {
      const claimedAt = live.claimed_at;
      const stale = isPaperClaimStale(claimedAt);
      if (stale) {
        const { data: recovered } = await supabaseAdmin
          .from("paper_jobs")
          .update({ status: "queued", claimed_at: null })
          .eq("id", live.id)
          .eq("status", "in_progress")
          .eq("stage", live.stage)
          .or(`claimed_at.is.null,claimed_at.lt.${new Date(Date.now() - 3 * 60_000).toISOString()}`)
          .select(JOB_COLS)
          .maybeSingle();
        if (recovered) return view(recovered);
      }
    }
    return view(live);
  }

  const { data: created, error } = await supabaseAdmin
    .from("paper_jobs")
    .upsert(
      {
        library_key: spec.libraryKey,
        spec: spec as unknown as NonNullable<Json>,
        total_stages: TOTAL_STAGES,
        status: "queued",
        stage: 0,
      },
      { onConflict: "library_key", ignoreDuplicates: true },
    )
    .select(JOB_COLS)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!created) {
    // A concurrent viewer/pre-warm request won the unique-key race. Join its
    // job instead of exposing a database constraint error to the student.
    const { data: winner, error: winnerError } = await supabaseAdmin
      .from("paper_jobs")
      .select(JOB_COLS)
      .eq("library_key", spec.libraryKey)
      .maybeSingle();
    if (winnerError || !winner) {
      throw new Error(winnerError?.message ?? "Could not start paper generation");
    }
    return view(winner);
  }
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

  const claimedAt = new Date().toISOString();
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from("paper_jobs")
    .update({ status: "in_progress", claimed_at: claimedAt })
    .eq("id", jobId)
    .eq("status", "queued")
    .eq("stage", job.stage)
    .select(JOB_COLS)
    .maybeSingle();
  if (claimError) throw new Error(claimError.message);
  // Another request claimed or advanced this stage first.
  if (!claimed) return readPaperJob(jobId);

  const spec = claimed.spec as unknown as PaperSpec;
  const draft = (claimed.draft ?? {}) as PaperDraft;

  try {
    const ai = await import("@/lib/ai-paper.server");
    let nextDraft: PaperDraft = draft;
    let pdfPath: string | null = claimed.pdf_path;

    if (claimed.stage === 0) {
      nextDraft = { ...draft, ...(await ai.generateQuestionsStage(spec)) };
    } else if (claimed.stage === 1) {
      nextDraft = { ...draft, ...(await ai.generateMarkSchemeStage({ ...spec, questions: draft.questions ?? "" })) };

      // Hard gate: the question paper and mark scheme must agree exactly before
      // anything is fingerprinted, rendered or uploaded.
      const verdict = validatePaperPair(
        nextDraft.questions ?? "",
        nextDraft.markscheme ?? "",
        spec.totalMarks ?? 80,
      );
      if (!verdict.ok) {
        const attempts = (claimed.attempts ?? 0) + 1;
        const summary = pairValidationSummary(verdict);
        console.warn("[paper-jobs] pair_invalid", { jobId, attempts, problems: verdict.problems.slice(0, 10) });
        const giveUp = attempts >= MAX_PAIR_ATTEMPTS;
        const { data: reset } = await supabaseAdmin
          .from("paper_jobs")
          .update({
            // Regenerate from scratch, never fall through to render/upload.
            stage: giveUp ? claimed.stage : 0,
            draft: giveUp ? (nextDraft as unknown as NonNullable<Json>) : {},
            status: giveUp ? "failed" : "queued",
            attempts,
            error: giveUp
              ? `Paper failed its question/mark-scheme checks ${attempts} times: ${summary}`
              : summary,
            updated_at: new Date().toISOString(),
          })
          .eq("id", jobId)
          .eq("status", "in_progress")
          .eq("claimed_at", claimedAt)
          .select(JOB_COLS)
          .single();
        if (reset) return view(reset);
        throw new Error(summary);
      }

      // Only a valid pair is fingerprinted, so rejected retries never leave
      // question_bank rows behind.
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
          const attempts = (claimed.attempts ?? 0) + 1;
          const giveUp = attempts >= MAX_PAIR_ATTEMPTS;
          const { data: reset } = await supabaseAdmin
            .from("paper_jobs")
            .update({
              stage: giveUp ? claimed.stage : 0,
              draft: giveUp ? (nextDraft as unknown as NonNullable<Json>) : {},
              status: giveUp ? "failed" : "queued",
              attempts,
              error: giveUp ? `Paper failed originality/quality checks: ${result.problems.join(" ")}` : null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", jobId)
            .eq("status", "in_progress")
            .eq("claimed_at", claimedAt)
            .select(JOB_COLS)
            .single();
          if (reset) return view(reset);
          throw new Error(result.problems.join(" "));
        }
      }

    } else if (claimed.stage === 2) {
      nextDraft = { ...draft, ...(await ai.generateStudyStage({ ...spec, questions: draft.questions ?? "" })) };
    } else {
      pdfPath = await renderAndStorePair(spec, ai.draftToSections(draft));
    }


    const stage = claimed.stage + 1;
    const completed = stage >= claimed.total_stages;
    const { data: updated, error: upErr2 } = await supabaseAdmin
      .from("paper_jobs")
      .update({
        stage,
        draft: nextDraft as unknown as NonNullable<Json>,
        pdf_path: pdfPath,
        status: completed ? "completed" : "queued",
        error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .eq("status", "in_progress")
      .eq("claimed_at", claimedAt)
      .select(JOB_COLS)
      .maybeSingle();
    if (upErr2 || !updated) throw new Error(upErr2?.message ?? "Could not save generation progress");
    return view(updated);
  } catch (e) {
    const message = (e as Error)?.message ?? "Generation failed";
    const attempts = (claimed.attempts ?? 0) + 1;
    const giveUp = attempts >= 4 || mustPausePaperPreparation(message);
    console.error("[paper-jobs] stage_failed", { jobId, stage: claimed.stage, attempts, message });
    const { data: updated } = await supabaseAdmin
      .from("paper_jobs")
      .update({
        attempts,
        status: giveUp ? "failed" : "queued",
        error: message,
        updated_at: new Date().toISOString(),
      })
      .eq("id", jobId)
      .eq("status", "in_progress")
      .eq("claimed_at", claimedAt)
      .select(JOB_COLS)
      .maybeSingle();
    if (updated) return view(updated);
    throw e;
  }
}

/* ==================================================================
   Paired resources: question paper, mark scheme and a ZIP of both.
   The question paper never contains answers; the mark scheme is a
   separate document written against the very same questions.
   ================================================================== */

/** Which document a caller wants. "both" is the paired ZIP. */
export type PaperResourceKind = "question" | "markscheme" | "both";

/** Permanent storage paths for one library key. */
export function resourcePaths(libraryKey: string) {
  return {
    question: `library/${libraryKey}-question.pdf`,
    markscheme: `library/${libraryKey}-markscheme.pdf`,
    zip: `library/${libraryKey}.zip`,
    /** Legacy single booklet produced before question/mark scheme were split. */
    combined: `library/${libraryKey}.pdf`,
  };
}

/** Recover the library key from any stored library path. */
export function libraryKeyFromPath(pdfPath: string): string | null {
  const m = pdfPath.match(/^library\/(.+?)(-question|-markscheme)?\.(pdf|zip)$/);
  return m?.[1] ?? null;
}

const MIN_PDF_BYTES = 2000;

/** True when a stored object exists and is big enough to be a real document. */
async function storedObject(path: string): Promise<{ name: string; size: number } | null> {
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data } = await supabaseAdmin.storage.from(BUCKET).list(folder, { search: name, limit: 100 });
  const found = data?.find((f) => f.name === name);
  if (!found) return null;
  const size = (found.metadata as { size?: number } | null)?.size ?? 0;
  return { name, size };
}

export type ResourceAvailability = {
  question: boolean;
  markscheme: boolean;
  zip: boolean;
  /** A valid legacy combined booklet exists, but not a separated pair. */
  legacyCombined: boolean;
};

/**
 * Report which files genuinely exist for a library key, so the UI only ever
 * offers a download that will actually succeed.
 */
export async function resourceAvailability(libraryKey: string): Promise<ResourceAvailability> {
  const paths = resourcePaths(libraryKey);
  const [q, ms, zip, combined] = await Promise.all([
    storedObject(paths.question),
    storedObject(paths.markscheme),
    storedObject(paths.zip),
    storedObject(paths.combined),
  ]);
  const question = Boolean(q && q.size >= MIN_PDF_BYTES);
  const markscheme = Boolean(ms && ms.size >= MIN_PDF_BYTES);
  return {
    question,
    markscheme,
    zip: Boolean(zip && zip.size >= MIN_PDF_BYTES),
    // Only a legacy fallback when there is no completed pair.
    legacyCombined: !(question && markscheme) && Boolean(combined && combined.size >= MIN_PDF_BYTES),
  };
}

function safeFileName(label: string, suffix: string, ext = "pdf") {
  const base = label.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "Revizo-Practice-Paper";
  return `${base}-${suffix}.${ext}`;
}

/** Readable names used inside the paired ZIP. */
export function pairFileNames(paperLabel: string) {
  return {
    question: safeFileName(paperLabel, "Question-Paper"),
    markscheme: safeFileName(paperLabel, "Mark-Scheme"),
    zip: safeFileName(paperLabel, "Question-Paper-and-Mark-Scheme", "zip"),
  };
}

/**
 * Typesetting stage: render the question paper and its matching mark scheme as
 * two separate PDFs, store both permanently plus a ZIP containing exactly that
 * pair, and validate the result before reporting success.
 */
export async function renderAndStorePair(
  spec: PaperSpec,
  sections: import("@/lib/pdf-render.server").RevizoSection[],
): Promise<string> {
  const { renderRevizoPaperPdf } = await import("@/lib/pdf-render.server");
  // Print the mark total the paper actually carries, never the target, so the
  // cover and instructions can never contradict the questions themselves.
  const questionBody = sections.find((s) => s.kind === "questions")?.body ?? "";
  const countedMarks = [...questionBody.matchAll(/\[\s*(\d+)\s*marks?\s*\]/gi)].reduce(
    (sum, m) => sum + parseInt(m[1], 10),
    0,
  );
  const base = {
    title: spec.paperLabel,
    subject: spec.subject,
    examBoardStyle: `${spec.examBoardStyle}-style`,
    tier: spec.tier,
    timeAllowed: spec.timeAllowed ?? "1 hour 30 minutes",
    totalMarks: countedMarks > 0 ? countedMarks : (spec.totalMarks ?? 80),
    sections,
  };


  const questionPdf = await renderRevizoPaperPdf({ ...base, resource: "question" });
  const markschemePdf = await renderRevizoPaperPdf({ ...base, resource: "markscheme" });
  if (questionPdf.length < MIN_PDF_BYTES || markschemePdf.length < MIN_PDF_BYTES) {
    throw new Error("Generated paper failed validation, please try again");
  }

  const paths = resourcePaths(spec.libraryKey);
  const names = pairFileNames(spec.paperLabel);
  const { createZip } = await import("@/lib/zip.server");
  const zip = createZip([
    { name: names.question, bytes: questionPdf },
    { name: names.markscheme, bytes: markschemePdf },
  ]);

  const uploads: Array<[string, Uint8Array, string]> = [
    [paths.question, questionPdf, "application/pdf"],
    [paths.markscheme, markschemePdf, "application/pdf"],
    [paths.zip, zip, "application/zip"],
  ];
  for (const [path, bytes, contentType] of uploads) {
    const { error } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, bytes, { contentType, upsert: true });
    if (error) throw new Error(`Upload failed: ${error.message}`);
  }

  const availability = await resourceAvailability(spec.libraryKey);
  if (!availability.question || !availability.markscheme || !availability.zip) {
    throw new Error("Stored paper files failed validation, please try again");
  }
  // pdf_path points at the question paper; siblings are derived from its key.
  return paths.question;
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

/** How long a viewer/download link stays valid, in seconds. */
export const SIGNED_LINK_TTL = 900;

/**
 * Time-limited links for one stored object: one that opens inline in a browser
 * viewer, one that forces a save-as download. Neither exposes the storage path,
 * and both expire, so a copied link cannot be shared indefinitely.
 */
export async function createSignedLinks(
  path: string,
  fileName: string,
): Promise<{ viewUrl: string; downloadUrl: string; fileName: string; expiresIn: number }> {
  const store = supabaseAdmin.storage.from(BUCKET);
  const [inline, dl] = await Promise.all([
    store.createSignedUrl(path, SIGNED_LINK_TTL),
    store.createSignedUrl(path, SIGNED_LINK_TTL, { download: fileName }),
  ]);
  if (inline.error || !inline.data) throw new Error(inline.error?.message ?? "Could not create view link");
  if (dl.error || !dl.data) throw new Error(dl.error?.message ?? "Could not create download link");
  return {
    viewUrl: inline.data.signedUrl,
    downloadUrl: dl.data.signedUrl,
    fileName,
    expiresIn: SIGNED_LINK_TTL,
  };
}

/** Live generation state for a library key, used for honest "preparing" labels. */
export async function jobStatusForLibraryKey(
  libraryKey: string,
): Promise<{ status: JobView["status"]; stage: number; totalStages: number; error: string | null } | null> {
  const { data } = await supabaseAdmin
    .from("paper_jobs")
    .select("status, stage, total_stages, error")
    .eq("library_key", libraryKey)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return {
    status: data.status as JobView["status"],
    stage: data.stage,
    totalStages: data.total_stages,
    error: data.error,
  };
}

