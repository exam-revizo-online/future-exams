import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, publicSupabase, textResult } from "../supabase";

export default defineTool({
  name: "find_past_papers",
  title: "Find past exam papers",
  description:
    "Search the Revizo index of official UK past papers by subject, exam board, qualification or year. Returns links to the question paper, mark scheme and examiner report where available.",
  inputSchema: {
    subject: z.string().optional().describe("Subject name, e.g. \"Chemistry\". Partial matches allowed."),
    examBoard: z.string().optional().describe("Exam board, e.g. AQA, Edexcel, OCR."),
    qualification: z.string().optional().describe("Qualification, e.g. GCSE or A Level."),
    year: z.number().optional().describe("Exam year, e.g. 2024."),
    limit: z.number().optional().describe("Maximum number of papers to return. Defaults to 25."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ subject, examBoard, qualification, year, limit }) => {
    try {
      let query = publicSupabase()
        .from("past_papers")
        .select(
          "exam_board, qualification, subject, paper_name, paper_number, year, paper_type, file_url, mark_scheme_url, examiner_report_url, source_url",
        )
        .order("year", { ascending: false })
        .limit(Math.min(Math.max(limit ?? 25, 1), 100));

      if (subject) query = query.ilike("subject", `%${subject}%`);
      if (examBoard) query = query.ilike("exam_board", `%${examBoard}%`);
      if (qualification) query = query.ilike("qualification", `%${qualification}%`);
      if (year) query = query.eq("year", year);

      const { data, error } = await query;
      if (error) return errorResult(error.message);
      return textResult({ count: data?.length ?? 0, papers: data ?? [] });
    } catch (e) {
      return errorResult((e as Error).message);
    }
  },
});
