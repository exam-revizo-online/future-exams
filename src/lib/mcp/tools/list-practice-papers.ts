import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, publicSupabase, textResult } from "../supabase";

export default defineTool({
  name: "list_practice_papers",
  title: "List Revizo Practice Papers",
  description:
    "List the Revizo GCSE Practice Papers on sale, with subject, exam-board style and price in pence. These are original Revizo-written papers with matching mark schemes, not official exam board papers.",
  inputSchema: {
    subject: z.string().optional().describe("Filter by subject, e.g. \"Maths\". Partial matches allowed."),
    examBoard: z.string().optional().describe("Filter by exam-board style, e.g. AQA."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ subject, examBoard }) => {
    try {
      let query = publicSupabase()
        .from("predicted_papers")
        .select("subject, qualification, exam_board, provider, price_pence")
        .order("subject", { ascending: true });

      if (subject) query = query.ilike("subject", `%${subject}%`);
      if (examBoard) query = query.ilike("exam_board", `%${examBoard}%`);

      const { data, error } = await query;
      if (error) return errorResult(error.message);
      return textResult({
        count: data?.length ?? 0,
        currency: "GBP",
        note: "Original Revizo-written practice papers mapped to the official spec. Not leaked or official exam board papers.",
        papers: data ?? [],
      });
    } catch (e) {
      return errorResult((e as Error).message);
    }
  },
});
