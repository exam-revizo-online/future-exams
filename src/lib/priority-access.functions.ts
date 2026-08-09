import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export interface PaperRelease {
  product_key: string;
  title: string;
  subject: string | null;
  qualification: string | null;
  exam_board: string | null;
  notes: string | null;
  priority_release_at: string;
  public_release_at: string;
}

export interface PriorityAccessState {
  eligible: boolean;
  source: "admin" | "granted" | "bundle" | null;
  /** Releases the caller can already open (early access included). */
  available: PaperRelease[];
  /** Releases still locked behind the public release date. */
  upcoming: PaperRelease[];
}

/**
 * Priority access = admins, manually granted accounts, and anyone who owns a
 * bundle. It unlocks newly released practice papers during the early-access
 * window before their public release date.
 */
export const getMyPriorityAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PriorityAccessState> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId as string;

    const [{ data: isAdmin }, { data: profile }, { data: bundlePurchase }, { data: releases }] =
      await Promise.all([
        supabaseAdmin.rpc("has_admin_entitlement", { _user_id: userId }),
        supabaseAdmin.from("profiles").select("priority_access").eq("id", userId).maybeSingle(),
        supabaseAdmin
          .from("purchases")
          .select("id")
          .eq("user_id", userId)
          .eq("status", "paid")
          .not("bundle_id", "is", null)
          .limit(1)
          .maybeSingle(),
        supabaseAdmin
          .from("paper_releases")
          .select("product_key, title, subject, qualification, exam_board, notes, priority_release_at, public_release_at")
          .order("priority_release_at", { ascending: false })
          .limit(24),
      ]);

    const source: PriorityAccessState["source"] = isAdmin
      ? "admin"
      : profile?.priority_access
        ? "granted"
        : bundlePurchase
          ? "bundle"
          : null;
    const eligible = source !== null;

    const now = Date.now();
    const rows = (releases ?? []) as PaperRelease[];
    const available: PaperRelease[] = [];
    const upcoming: PaperRelease[] = [];
    for (const r of rows) {
      const openAt = eligible ? r.priority_release_at : r.public_release_at;
      if (Date.parse(openAt) <= now) available.push(r);
      else upcoming.push(r);
    }

    return { eligible, source, available, upcoming };
  });
