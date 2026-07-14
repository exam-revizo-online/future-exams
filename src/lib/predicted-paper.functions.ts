import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/clerk/require-supabase-auth";

export const getPredictedPaperDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ purchaseId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { ensurePdfForPurchase, createSignedDownloadUrl } = await import("@/lib/pdf-ensure.server");
    const { data: row, error } = await supabaseAdmin
      .from("purchases")
      .select("id, user_id, status")
      .eq("id", data.purchaseId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Purchase not found");
    if (row.user_id !== context.userId) {
      // Admin complimentary access: admins can open any purchase for testing.
      const { hasAdminEntitlement } = await import("@/lib/admin/guard.server");
      if (!(await hasAdminEntitlement(context.userId as string))) {
        throw new Error("Not your purchase");
      }
    }
    const path = await ensurePdfForPurchase({ purchaseId: data.purchaseId, folder: row.user_id ?? (context.userId as string) });
    const url = await createSignedDownloadUrl(path);
    return { url, expiresIn: 300 };
  });
