import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export const listMyPurchases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("purchases")
      .select("id, status, amount_pence, paper_label, notes, created_at, download_token")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
