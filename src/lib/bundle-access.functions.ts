// Per-bundle-item unlocks: list everything a user owns + generate/return signed PDFs.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

const BUCKET = "predicted-papers";
const PDF_TEMPLATE_VERSION = "practice-papers-v3";

export type BundleUnlock = {
  purchaseId: string;
  bundleId: string;
  bundleSlug: string;
  bundleTitle: string;
  status: string;
  createdAt: string;
  items: Array<{
    itemSlug: string;
    title: string;
    kind: string;
    subject: string | null;
    examBoard: string | null;
    comingSoon: boolean;
  }>;
};

export const listMyBundleUnlocks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BundleUnlock[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: purchases, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, created_at, bundle_id, bundles(id, slug, title)")
      .eq("user_id", context.userId)
      .not("bundle_id", "is", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const result: BundleUnlock[] = [];
    for (const p of (purchases ?? []) as any[]) {
      if (!p.bundles) continue;
      const { data: items } = await supabaseAdmin
        .from("bundle_items")
        .select("slug, kind, title, subject, exam_board, coming_soon")
        .eq("bundle_id", p.bundle_id)
        .order("sort_order", { ascending: true });
      result.push({
        purchaseId: p.id,
        bundleId: p.bundles.id,
        bundleSlug: p.bundles.slug,
        bundleTitle: p.bundles.title,
        status: p.status,
        createdAt: p.created_at,
        items: (items ?? []).map((i: any) => ({
          itemSlug: i.slug, title: i.title, kind: i.kind,
          subject: i.subject, examBoard: i.exam_board,
          comingSoon: i.coming_soon === true,
        })),
      });
    }
    return result;
  });



export const getBundleItemDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i) => z.object({
    purchaseId: z.string().uuid(),
    itemSlug: z.string().min(1).max(64).regex(/^[a-z0-9_-]+$/),
  }).parse(i))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { renderRevizoPaperPdf } = await import("@/lib/pdf-render.server");
    const ai = await import("@/lib/ai-paper.server");

    // 1. Verify purchase ownership & paid status
    const { data: purchase, error } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status, bundle_id")
      .eq("id", data.purchaseId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!purchase) throw new Error("Purchase not found");
    if (purchase.user_id !== context.userId) {
      // Admin complimentary access: admins can open any bundle purchase for testing.
      const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
      if (!(await hasAdminEntitlement(context.userId as string))) {
        throw new Error("Not your purchase");
      }
    }
    if (purchase.status !== "paid") throw new Error("Payment not yet confirmed");
    if (!purchase.bundle_id) throw new Error("Not a bundle purchase");

    // 2. Resolve item from the bundle
    const { data: item, error: iErr } = await supabaseAdmin
      .from("bundle_items")
      .select("slug, kind, title, subject, exam_board, paper_label, notes")
      .eq("bundle_id", purchase.bundle_id)
      .eq("slug", data.itemSlug)
      .maybeSingle();
    if (iErr) throw new Error(iErr.message);
    if (!item) throw new Error("Item not found in this bundle");

    // PE hasn't been written yet: never attempt generation, explain instead.
    const { isPePaper, PE_UNAVAILABLE_MESSAGE } = await import("@/lib/pe-availability");
    if (isPePaper(item.title) || isPePaper(item.subject)) throw new Error(PE_UNAVAILABLE_MESSAGE);


    // 3. Storage path includes the template version so old compressed PDFs are not reused.
    const storagePath = `bundles/${PDF_TEMPLATE_VERSION}/${data.purchaseId}/${data.itemSlug}.pdf`;
    const fileName = `${item.title.replace(/[^A-Za-z0-9 _-]/g, "").trim() || "revizo"}.pdf`;

    // 4. Existing file? sign and return
    const { data: existing } = await supabaseAdmin.storage.from(BUCKET).list(`bundles/${PDF_TEMPLATE_VERSION}/${data.purchaseId}`);
    const found = existing?.find((f) => f.name === `${data.itemSlug}.pdf`);

    if (!found) {
      if (item.kind === "extra") {
        // "Priority access" style items, no PDF to generate, return a marker
        if (/priority/i.test(item.title)) {
          throw new Error(
            "This is an evergreen perk, there's no PDF to download. We'll email you the moment a new practice paper is released."
          );
        }
      }

      const label = item.paper_label || item.title;
      const notes = item.notes || undefined;
      let sections;
      switch (item.kind) {
        case "paper":         sections = await ai.generatePaperSections({ paperLabel: label, subject: item.subject ?? "Revision", examBoardStyle: item.exam_board ?? "AQA", tier: "Higher", notes }); break;
        case "mark_scheme":   sections = await ai.generateMarkSchemeSections({ paperLabel: label, notes }); break;
        case "checklist":     sections = await ai.generateChecklistSections({ paperLabel: label, notes }); break;
        case "model_answers": sections = await ai.generateModelAnswerSections({ paperLabel: label, notes }); break;
        case "timetable":
        case "extra":
        default:              sections = await ai.generateExtraSections({ paperLabel: label, notes }); break;
      }

      const pdf = await renderRevizoPaperPdf({
        title: label,
        subject: item.subject ?? "Revision",
        examBoardStyle: `${item.exam_board ?? "Revizo"}-style`,
        tier: "Higher",
        timeAllowed: item.kind === "paper" ? "1 hour 30 minutes" : undefined,
        totalMarks: item.kind === "paper" ? 80 : undefined,
        sections,
      });

      const { error: upErr } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(storagePath, pdf, { contentType: "application/pdf", upsert: true });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
    }

    const { data: signed, error: sErr } = await supabaseAdmin.storage
      .from(BUCKET)
      .createSignedUrl(storagePath, 300, { download: fileName });
    if (sErr || !signed) throw new Error(sErr?.message ?? "Could not create download link");
    return { url: signed.signedUrl, expiresIn: 300 };
  });
