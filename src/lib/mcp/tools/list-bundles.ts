import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, publicSupabase, textResult } from "../supabase";

export default defineTool({
  name: "list_bundles",
  title: "List Revizo bundles",
  description:
    "List the Revizo practice paper bundles, including the flagship GCSE Full Pack, with price in pence and what each bundle includes.",
  inputSchema: {
    slug: z.string().optional().describe("Optional bundle slug to fetch a single bundle."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }) => {
    try {
      const supabase = publicSupabase();
      let query = supabase
        .from("bundles")
        .select("id, slug, title, short_description, who_for, price_pence, badge, sort_order")
        .order("sort_order", { ascending: true });
      if (slug) query = query.eq("slug", slug);

      const { data: bundles, error } = await query;
      if (error) return errorResult(error.message);
      if (!bundles?.length) return textResult({ count: 0, bundles: [] });

      const { data: items } = await supabase
        .from("bundle_items")
        .select("bundle_id, title, subject, exam_board, paper_label, kind, sort_order")
        .in("bundle_id", bundles.map((b) => b.id))
        .order("sort_order", { ascending: true });

      return textResult({
        count: bundles.length,
        currency: "GBP",
        bundles: bundles.map(({ id, ...bundle }) => ({
          ...bundle,
          items: (items ?? []).filter((i) => i.bundle_id === id).map(({ bundle_id: _b, ...i }) => i),
        })),
      });
    } catch (e) {
      return errorResult((e as Error).message);
    }
  },
});
