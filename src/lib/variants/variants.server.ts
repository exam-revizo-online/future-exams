/**
 * Server-side variant plumbing: validation, catalogue rows, entitlement records,
 * generation specs and originality checks.
 *
 * Server-only (`*.server.ts` is blocked from client bundles). Import it inside
 * server-function handlers with `await import(...)`.
 */
import {
  resolveVariant,
  variantConfigForProduct,
  variantId,
  variantLibraryKey,
  variantLabel,
  isVariantSubject,
  type VariantSelection,
} from "./catalogue";
import { tierSelectionSuspended } from "./restrictions";
import { buildBlueprint, boardName } from "./blueprint";

export interface VariantInput {
  boardStyle?: string | null;
  tier?: string | null;
  paperId?: string | null;
}

/**
 * Validates a requested variant on the server. The frontend is never trusted:
 * coming-soon and impossible combinations are rejected before any money moves.
 * Products with no variant config (legacy single-version papers) return null.
 */
export function validateSelection(productKey: string, input: VariantInput | null | undefined): VariantSelection | null {
  if (!isVariantSubject(productKey)) return null;
  const res = resolveVariant({
    productKey,
    boardStyle: input?.boardStyle ?? null,
    tier: input?.tier ?? null,
    paperId: input?.paperId ?? null,
  });
  if (res.availability !== "available" || !res.selection) {
    throw new Error(res.reason ?? "That version of this paper isn't available.");
  }
  return res.selection;
}

/** Keeps the public `paper_variants` catalogue row in step with the code config. */
export async function ensureVariantRow(selection: VariantSelection): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const config = variantConfigForProduct(selection.productKey);
  const id = variantId(selection);
  await supabaseAdmin
    .from("paper_variants")
    .upsert(
      {
        variant_id: id,
        product_key: selection.productKey,
        subject: selection.subject,
        board_style: selection.boardStyle,
        tier: selection.tier,
        paper_id: selection.paperId,
        paper_label: selection.paperLabel,
        library_key: variantLibraryKey(selection),
        total_marks: config?.totalMarks ?? 80,
        time_allowed: config?.timeAllowed ?? "1 hour 30 minutes",
        active: true,
        coming_soon: false,
      },
      { onConflict: "variant_id" },
    );
  return id;
}

export type VariantSource = "purchase" | "bundle" | "ultimate" | "pass" | "admin" | "migration";

/**
 * Records exactly which version a customer owns. Idempotent on
 * (purchase, product, variant) so a webhook retry cannot duplicate it.
 */
export async function recordEntitlementVariant(opts: {
  selection: VariantSelection;
  userId?: string | null;
  guestId?: string | null;
  purchaseId?: string | null;
  source: VariantSource;
}): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await ensureVariantRow(opts.selection);
  const { error } = await supabaseAdmin.from("entitlement_variants").upsert(
    {
      user_id: opts.userId ?? null,
      guest_id: opts.guestId ?? null,
      purchase_id: opts.purchaseId ?? null,
      product_key: opts.selection.productKey,
      variant_id: variantId(opts.selection),
      subject: opts.selection.subject,
      board_style: opts.selection.boardStyle,
      tier: opts.selection.tier,
      paper_id: opts.selection.paperId,
      paper_label: opts.selection.paperLabel,
      source: opts.source,
    },
    { onConflict: "purchase_id,product_key,variant_id", ignoreDuplicates: true },
  );
  // A duplicate is a successful retry, not a failure.
  if (error && !/duplicate key/i.test(error.message)) {
    console.error("[variants] record_failed", error.message);
  }
}

export interface StoredVariant extends VariantSelection {
  variantId: string;
  purchaseId: string | null;
  source: string;
  selectedAt: string;
}

function toStored(row: Record<string, unknown>): StoredVariant {
  return {
    variantId: row['variant_id'] as string,
    productKey: row['product_key'] as string,
    subject: row['subject'] as string,
    boardStyle: row['board_style'] as VariantSelection["boardStyle"],
    tier: (row['tier'] as VariantSelection["tier"]) ?? null,
    paperId: row['paper_id'] as string,
    paperLabel: row['paper_label'] as string,
    purchaseId: (row['purchase_id'] as string | null) ?? null,
    source: (row['source'] as string) ?? "purchase",
    selectedAt: (row['selected_at'] as string) ?? new Date().toISOString(),
  };
}

const VARIANT_COLS =
  "variant_id, product_key, subject, board_style, tier, paper_id, paper_label, purchase_id, source, selected_at";

/** The version attached to one purchase, if the customer chose one. */
export async function getPurchaseVariant(purchaseId: string): Promise<StoredVariant | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("entitlement_variants")
    .select(VARIANT_COLS)
    .eq("purchase_id", purchaseId)
    .order("selected_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? toStored(data as Record<string, unknown>) : null;
}

/** Every version a member owns, newest first. */
export async function listOwnedVariants(opts: { userId?: string | null; guestId?: string | null }): Promise<StoredVariant[]> {
  if (!opts.userId && !opts.guestId) return [];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("entitlement_variants").select(VARIANT_COLS);
  query = opts.userId ? query.eq("user_id", opts.userId) : query.eq("guest_id", opts.guestId as string);
  const { data } = await query.order("selected_at", { ascending: false });
  return ((data ?? []) as Record<string, unknown>[]).map(toStored);
}

/**
 * Gate for opening a specific version.
 *
 * Entitlement to the *product* is checked first (admin > Pass > Ultimate >
 * bundle > purchase). Permanent owners may only open the exact version they
 * bought; Pass holders and admins may open any supported version.
 */
export async function assertVariantAccess(
  userId: string | null | undefined,
  productKey: string,
  requested: VariantInput | null | undefined,
): Promise<{ selection: VariantSelection | null; source: string }> {
  const { assertPaperEntitlement, resolveEntitlements } = await import("@/lib/entitlements.server");
  const source = await assertPaperEntitlement(userId, productKey);
  if (!isVariantSubject(productKey)) return { selection: null, source };

  const selection = validateSelection(productKey, requested);
  if (!selection) return { selection: null, source };

  // Admin and Pass are not tied to a stored version.
  if (source === "admin" || source === "pass") return { selection, source };

  const state = await resolveEntitlements(userId);
  if (state.isAdmin || state.pass.active) return { selection, source };

  const owned = await listOwnedVariants({ userId });
  // Tier-agnostic fallback: entitlements bought while the Foundation/Higher
  // choice was suspended stored an untiered variant id (and vice-versa), so a
  // tier-only difference must still count as ownership.
  const targetId = variantId(selection);
  const targetIdUntiered = variantId({ ...selection, tier: null });
  const match = owned.find((v) => {
    if (v.productKey !== productKey) return false;
    if (v.variantId === targetId) return true;
    return variantId({ ...v, tier: null }) === targetIdUntiered;
  });

  if (!match) {
    const stored = owned.filter((v) => v.productKey === productKey);
    if (!stored.length) {
      throw new Error(
        "Choose which version of this paper you want before downloading it — head to My Papers to pick your exam board and tier.",
      );
    }
    throw new Error(
      `You own the ${stored[0]!.boardStyle}${stored[0]!.tier ? ` ${stored[0]!.tier}` : ""} ${stored[0]!.paperLabel} version of this paper. Open that version, or buy the one you need.`,
    );
  }
  return { selection, source };
}

/** Generation spec for a variant, complete with its board/tier blueprint. */
export function specFromSelection(selection: VariantSelection): {
  libraryKey: string;
  paperLabel: string;
  subject: string;
  examBoardStyle: string;
  tier?: string;
  totalMarks: number;
  timeAllowed: string;
  notes: string;
  variantId: string;
} {
  const blueprint = buildBlueprint(selection);
  return {
    libraryKey: variantLibraryKey(selection),
    paperLabel: variantLabel(selection),
    subject: selection.subject,
    examBoardStyle: boardName(selection.boardStyle),
    ...(selection.tier ? { tier: selection.tier } : {}),
    totalMarks: blueprint.totalMarks,
    timeAllowed: blueprint.timeAllowed,
    notes: blueprint.brief,
    variantId: variantId(selection),
  };
}

// ---------------------------------------------------------------------------
// Originality + quality checks
// ---------------------------------------------------------------------------

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normaliseQuestion(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Splits a generated question paper into numbered question chunks. */
export function splitQuestions(questions: string): Array<{ number: string; text: string; marks: number }> {
  const lines = questions.split(/\r?\n/);
  const out: Array<{ number: string; text: string; marks: number }> = [];
  let current: { number: string; text: string; marks: number } | null = null;
  for (const line of lines) {
    const start = line.match(/^\s*(?:Question\s+)?(\d{1,2})[.)]\s+(.*)$/i);
    if (start) {
      if (current) out.push(current);
      current = { number: start[1]!, text: start[2] ?? "", marks: 0 };
      continue;
    }
    if (current) current.text += `\n${line}`;
  }
  if (current) out.push(current);
  for (const q of out) {
    let total = 0;
    for (const m of q.text.matchAll(/\[(\d{1,2})\s*(?:marks?)?\]/gi)) total += Number(m[1]);
    q.marks = total;
  }
  return out;
}

export interface PaperValidation {
  ok: boolean;
  problems: string[];
  totalMarks: number;
  questionCount: number;
  duplicateCount: number;
}

/**
 * Checks a freshly generated paper before it is published, and records question
 * fingerprints so sibling board/tier variants can't quietly converge.
 */
export async function validateAndRecordQuestions(opts: {
  variantId: string;
  productKey: string;
  subject: string;
  boardStyle: string;
  tier: string | null;
  paperId: string;
  expectedMarks: number;
  questions: string;
}): Promise<PaperValidation> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const parsed = splitQuestions(opts.questions);
  const problems: string[] = [];

  const totalMarks = parsed.reduce((sum, q) => sum + q.marks, 0);
  if (!parsed.length) problems.push("No numbered questions were produced.");

  // Numbering must be a clean 1..n run.
  const numbers = parsed.map((q) => Number(q.number));
  numbers.forEach((n, i) => {
    if (n !== i + 1) problems.push(`Question numbering jumps at position ${i + 1} (found ${n}).`);
  });

  // Allow a small tolerance: writers round to sensible question sizes.
  if (totalMarks && Math.abs(totalMarks - opts.expectedMarks) > Math.max(6, opts.expectedMarks * 0.15)) {
    problems.push(`Total marks ${totalMarks} is too far from the target ${opts.expectedMarks}.`);
  }

  const hashes = await Promise.all(parsed.map((q) => sha256(normaliseQuestion(q.text).slice(0, 400))));

  let duplicateCount = 0;
  if (hashes.length) {
    const { data: clashes } = await supabaseAdmin
      .from("question_bank")
      .select("content_hash, variant_id")
      .in("content_hash", hashes)
      .neq("variant_id", opts.variantId);
    duplicateCount = (clashes ?? []).length;
    if (duplicateCount > Math.ceil(hashes.length * 0.25)) {
      problems.push(`${duplicateCount} questions repeat another variant of this subject.`);
    }
  }

  if (parsed.length) {
    await supabaseAdmin.from("question_bank").insert(
      parsed.map((q, i) => ({
        variant_id: opts.variantId,
        product_key: opts.productKey,
        subject: opts.subject,
        board_style: opts.boardStyle,
        tier: opts.tier,
        paper_id: opts.paperId,
        question_number: q.number,
        marks: q.marks || 1,
        difficulty: Math.min(5, 1 + Math.floor((i / Math.max(1, parsed.length - 1)) * 4)),
        command_word: q.text.match(/\b(calculate|explain|describe|state|evaluate|discuss|compare|analyse|justify|suggest|prove|show that)\b/i)?.[1]?.toLowerCase() ?? null,
        content_hash: hashes[i]!,
      })),
    );
  }

  return {
    ok: problems.length === 0,
    problems,
    totalMarks,
    questionCount: parsed.length,
    duplicateCount,
  };
}
