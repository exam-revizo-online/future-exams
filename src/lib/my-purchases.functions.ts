import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export const listMyPurchases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
    const isAdmin = await hasAdminEntitlement(context.userId as string);

    let query = supabaseAdmin
      .from("purchases")
      .select("id, status, amount_pence, paper_label, notes, created_at, download_token, user_id")
      .order("created_at", { ascending: false })
      .limit(isAdmin ? 200 : 50);
    // Admins see all purchases for testing / moderation. Regular users see only their own.
    if (!isAdmin) query = query.eq("user_id", context.userId);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data ?? [];
  });

