/**
 * Server-only link issuing for the secure in-browser PDF viewer.
 *
 * Nothing here trusts the client: every call proves ownership first, then signs
 * short-lived links for one stored object. Storage paths are never returned.
 */
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type ViewerResource = "question" | "markscheme" | "both" | "single";

export type ViewerLinks = {
  ready: true;
  resource: ViewerResource;
  title: string;
  fileName: string;
  viewUrl: string;
  downloadUrl: string;
  expiresIn: number;
};

export type ViewerPending = {
  ready: false;
  resource: ViewerResource;
  title: string;
  message: string;
  /** True when generation can be advanced by polling. */
  advanceable: boolean;
};

export type ViewerResult = ViewerLinks | ViewerPending;

const BUNDLE_BUCKET = "predicted-papers";
const PDF_TEMPLATE_VERSION = "practice-papers-v3";

type PurchaseRow = {
  id: string;
  user_id: string | null;
  guest_id: string | null;
  status: string;
  paper_label: string | null;
  notes: string | null;
  pdf_path: string | null;
  bundle_id: string | null;
};

/** Loads a paid purchase the caller genuinely owns (admins may open any). */
export async function ownedPurchaseRow(
  purchaseId: string,
  opts: { userId?: string | null; guestId?: string | null },
): Promise<PurchaseRow> {
  const { data: row, error } = await supabaseAdmin
    .from("purchases")
    .select("id, user_id, guest_id, status, paper_label, notes, pdf_path, bundle_id")
    .eq("id", purchaseId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!row) throw new Error("Purchase not found");
  const purchase = row as PurchaseRow;
  if (opts.guestId) {
    if (purchase.guest_id !== opts.guestId) throw new Error("Not your purchase");
  } else if (purchase.user_id !== opts.userId) {
    const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
    if (!(await hasAdminEntitlement(opts.userId ?? null))) throw new Error("Not your purchase");
  }
  if (purchase.status !== "paid") throw new Error("Payment not yet confirmed");
  return purchase;
}

/** Signs a library resource when the real stored pair exists. */
async function libraryLinks(
  libraryKey: string,
  label: string,
  resource: ViewerResource,
): Promise<ViewerResult> {
  const gen = await import("@/lib/paper-generation.server");
  const paths = gen.resourcePaths(libraryKey);
  const names = gen.pairFileNames(label);
  const avail = await gen.resourceAvailability(libraryKey);
  const title =
    resource === "markscheme" ? `${label} — Mark Scheme` : resource === "both" ? label : `${label} — Question Paper`;

  if (avail.question && avail.markscheme) {
    if (resource === "markscheme") {
      return { ready: true, resource, title, ...(await gen.createSignedLinks(paths.markscheme, names.markscheme)) };
    }
    if (resource === "both" && avail.zip) {
      return { ready: true, resource, title, ...(await gen.createSignedLinks(paths.zip, names.zip)) };
    }
    if (resource === "question" || resource === "single") {
      return { ready: true, resource, title, ...(await gen.createSignedLinks(paths.question, names.question)) };
    }
  }
  // Older purchases only ever had one combined booklet; still openable.
  if (avail.legacyCombined && (resource === "question" || resource === "single")) {
    const fileName = names.question.replace("-Question-Paper", "");
    return { ready: true, resource, title: label, ...(await gen.createSignedLinks(paths.combined, fileName)) };
  }

  const job = await gen.jobStatusForLibraryKey(libraryKey);
  if (job?.status === "failed") {
    return { ready: false, resource, title, message: job.error ?? "This paper failed its checks.", advanceable: true };
  }
  return {
    ready: false,
    resource,
    title,
    message: job ? gen.stageMessage(job.stage) : "This paper isn't stored yet — preparing it now.",
    advanceable: true,
  };
}

/** Library key for a purchase, preferring the one already linked to it. */
async function purchaseLibraryKey(purchase: PurchaseRow): Promise<{ key: string; label: string }> {
  const gen = await import("@/lib/paper-generation.server");
  const label = purchase.paper_label ?? "Revizo Practice Paper";
  const linked = purchase.pdf_path?.startsWith("library/") ? gen.libraryKeyFromPath(purchase.pdf_path) : null;
  if (linked) return { key: linked, label };
  const spec = await gen.specForPurchase(purchase);
  return { key: spec.libraryKey, label: spec.paperLabel };
}

/** Viewer links for a purchased practice paper (member or guest). */
export async function purchaseViewerLinks(opts: {
  purchaseId: string;
  userId?: string | null;
  guestId?: string | null;
  resource: ViewerResource;
}): Promise<ViewerResult> {
  const purchase = await ownedPurchaseRow(opts.purchaseId, { userId: opts.userId, guestId: opts.guestId });
  const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
  if (isPePaper(purchase.paper_label) || isPePaper(purchase.notes)) {
    throw new Error(PE_UNAVAILABLE_MESSAGE);
  }
  const { key, label } = await purchaseLibraryKey(purchase);
  return libraryLinks(key, label, opts.resource);
}

/** Advance generation for a purchase by exactly one stage. */
export async function advancePurchasePaper(opts: {
  purchaseId: string;
  userId?: string | null;
  guestId?: string | null;
}): Promise<{ status: string; stage: number; totalStages: number; message: string }> {
  const purchase = await ownedPurchaseRow(opts.purchaseId, { userId: opts.userId, guestId: opts.guestId });
  const gen = await import("@/lib/paper-generation.server");
  const spec = await gen.specForPurchase(purchase);
  let job = await gen.ensurePaperJob(spec);
  if (job.status !== "completed") job = await gen.advancePaperJob(job.jobId);
  if (job.status === "completed" && job.pdfPath) await gen.linkPurchasePdf(purchase.id, job.pdfPath);
  return { status: job.status, stage: job.stage, totalStages: job.totalStages, message: job.message };
}

/* ------------------------------------------------------------------ */
/* Bundle items                                                        */
/* ------------------------------------------------------------------ */

export type BundleItemRow = {
  slug: string;
  kind: string;
  title: string;
  subject: string | null;
  exam_board: string | null;
  paper_label: string | null;
  notes: string | null;
  coming_soon: boolean | null;
};

async function bundleItem(bundleId: string, itemSlug: string): Promise<BundleItemRow> {
  const { data, error } = await supabaseAdmin
    .from("bundle_items")
    .select("slug, kind, title, subject, exam_board, paper_label, notes, coming_soon")
    .eq("bundle_id", bundleId)
    .eq("slug", itemSlug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Item not found in this bundle");
  return data as BundleItemRow;
}

/** Practice-paper bundle items share the same library pair as everyone else. */
export async function bundleItemLibrary(item: BundleItemRow): Promise<{ key: string; label: string } | null> {
  if (item.kind !== "paper") return null;
  const gen = await import("@/lib/paper-generation.server");
  const label = item.paper_label || item.title;
  const spec = gen.specFromLabel(label, item.notes);
  return { key: spec.libraryKey, label: spec.paperLabel };
}

function singleBundlePath(purchaseId: string, itemSlug: string) {
  return `bundles/${PDF_TEMPLATE_VERSION}/${purchaseId}/${itemSlug}.pdf`;
}

async function singleBundleStored(purchaseId: string, itemSlug: string): Promise<boolean> {
  const folder = `bundles/${PDF_TEMPLATE_VERSION}/${purchaseId}`;
  const { data } = await supabaseAdmin.storage.from(BUNDLE_BUCKET).list(folder, { search: `${itemSlug}.pdf`, limit: 50 });
  return Boolean(data?.some((f) => f.name === `${itemSlug}.pdf`));
}

/** Viewer links for one item inside an owned bundle. */
export async function bundleItemViewerLinks(opts: {
  purchaseId: string;
  itemSlug: string;
  userId: string;
  resource: ViewerResource;
}): Promise<ViewerResult> {
  const purchase = await ownedPurchaseRow(opts.purchaseId, { userId: opts.userId });
  if (!purchase.bundle_id) throw new Error("Not a bundle purchase");
  const item = await bundleItem(purchase.bundle_id, opts.itemSlug);

  const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
  if (isPePaper(item.title) || isPePaper(item.subject)) throw new Error(PE_UNAVAILABLE_MESSAGE);

  const lib = await bundleItemLibrary(item);
  if (lib) return libraryLinks(lib.key, lib.label, opts.resource);

  // Non-paper extras remain a single document generated per purchase.
  const path = singleBundlePath(opts.purchaseId, opts.itemSlug);
  if (!(await singleBundleStored(opts.purchaseId, opts.itemSlug))) {
    return {
      ready: false,
      resource: "single",
      title: item.title,
      message: "This document hasn't been prepared yet. Use Prepare to create it.",
      advanceable: false,
    };
  }
  const gen = await import("@/lib/paper-generation.server");
  const fileName = `${item.title.replace(/[^A-Za-z0-9 _-]/g, "").trim() || "revizo"}.pdf`;
  const links = await gen.createSignedLinks(path, fileName);
  return { ready: true, resource: "single", title: item.title, ...links };
}

export type BundleLibraryEntry = {
  itemSlug: string;
  title: string;
  kind: string;
  /** "paper" items expose a question paper and a matching mark scheme. */
  paired: boolean;
  question: "stored" | "preparing" | "not_generated";
  markscheme: "stored" | "preparing" | "not_generated";
  single: "stored" | "not_generated" | "n/a";
  unavailableReason: string | null;
};

/** Every PDF included in an owned bundle, with its real stored status. */
export async function bundleLibrary(opts: {
  purchaseId: string;
  userId: string;
}): Promise<{ bundleTitle: string; items: BundleLibraryEntry[] }> {
  const purchase = await ownedPurchaseRow(opts.purchaseId, { userId: opts.userId });
  if (!purchase.bundle_id) throw new Error("Not a bundle purchase");

  const [{ data: bundle }, { data: items }] = await Promise.all([
    supabaseAdmin.from("bundles").select("title").eq("id", purchase.bundle_id).maybeSingle(),
    supabaseAdmin
      .from("bundle_items")
      .select("slug, kind, title, subject, exam_board, paper_label, notes, coming_soon")
      .eq("bundle_id", purchase.bundle_id)
      .order("sort_order", { ascending: true }),
  ]);

  const gen = await import("@/lib/paper-generation.server");
  const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");

  const entries: BundleLibraryEntry[] = [];
  for (const raw of (items ?? []) as BundleItemRow[]) {
    const pe = isPePaper(raw.title) || isPePaper(raw.subject);
    const lib = pe ? null : await bundleItemLibrary(raw);
    if (lib) {
      const [avail, job] = await Promise.all([
        gen.resourceAvailability(lib.key),
        gen.jobStatusForLibraryKey(lib.key),
      ]);
      const live = job?.status === "queued" || job?.status === "in_progress";
      const state = (stored: boolean): "stored" | "preparing" | "not_generated" =>
        stored ? "stored" : live ? "preparing" : "not_generated";

      entries.push({
        itemSlug: raw.slug,
        title: raw.title,
        kind: raw.kind,
        paired: true,
        question: state(avail.question || avail.legacyCombined),
        markscheme: state(avail.markscheme),
        single: "n/a",
        unavailableReason: null,
      });
      continue;
    }
    entries.push({
      itemSlug: raw.slug,
      title: raw.title,
      kind: raw.kind,
      paired: false,
      question: "not_generated",
      markscheme: "not_generated",
      single: pe ? "n/a" : (await singleBundleStored(opts.purchaseId, raw.slug)) ? "stored" : "not_generated",
      unavailableReason: pe ? PE_UNAVAILABLE_MESSAGE : null,
    });
  }

  return { bundleTitle: (bundle as { title?: string } | null)?.title ?? "Bundle", items: entries };
}

/** Advance generation of a bundle paper item by one stage. */
export async function advanceBundleItemPaper(opts: {
  purchaseId: string;
  itemSlug: string;
  userId: string;
}): Promise<{ status: string; stage: number; totalStages: number; message: string }> {
  const purchase = await ownedPurchaseRow(opts.purchaseId, { userId: opts.userId });
  if (!purchase.bundle_id) throw new Error("Not a bundle purchase");
  const item = await bundleItem(purchase.bundle_id, opts.itemSlug);
  const lib = await bundleItemLibrary(item);
  if (!lib) throw new Error("This item isn't a practice paper pair");
  const gen = await import("@/lib/paper-generation.server");
  const spec = gen.specFromLabel(lib.label, item.notes);
  let job = await gen.ensurePaperJob(spec);
  if (job.status !== "completed") job = await gen.advancePaperJob(job.jobId);
  return { status: job.status, stage: job.stage, totalStages: job.totalStages, message: job.message };
}
