import { createServerFn } from "@tanstack/react-start";

export interface PromoCampaign {
  key: string;
  kind: string;
  title: string;
  body: string;
  cta_label: string;
  cta_href: string;
  starts_at: string;
  ends_at: string;
}

/**
 * Public read of the currently live seasonal campaigns. Campaigns switch over
 * automatically by date (Results Day → Back to School) and are archived
 * afterwards, so nothing needs turning off manually.
 */
export const listActiveCampaigns = createServerFn({ method: "GET" }).handler(
  async (): Promise<PromoCampaign[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const nowIso = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from("promo_campaigns")
      .select("key, kind, title, body, cta_label, cta_href, starts_at, ends_at")
      .eq("archived", false)
      .lte("starts_at", nowIso)
      .gte("ends_at", nowIso)
      .order("sort_order", { ascending: true });
    if (error) return [];
    return (data ?? []) as PromoCampaign[];
  },
);
