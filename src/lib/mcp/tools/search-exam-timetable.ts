import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, publicSupabase, textResult } from "../supabase";

export default defineTool({
  name: "search_exam_timetable",
  title: "Search UK exam timetable",
  description:
    "Search upcoming UK GCSE and A Level exam dates by subject, exam board or qualification. Returns paper name, code, date, duration and status.",
  inputSchema: {
    subject: z.string().optional().describe("Subject name, e.g. \"Biology\". Partial matches allowed."),
    examBoard: z.string().optional().describe("Exam board, e.g. AQA, Edexcel, OCR, WJEC, Eduqas, CCEA, SQA."),
    qualification: z.string().optional().describe("Qualification, e.g. GCSE or A Level."),
    limit: z.number().optional().describe("Maximum number of exams to return. Defaults to 25."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ subject, examBoard, qualification, limit }) => {
    try {
      let query = publicSupabase()
        .from("exam_timetables")
        .select("exam_board, qualification, subject, paper_name, paper_code, exam_date, duration_mins, status")
        .eq("archived", false)
        .order("exam_date", { ascending: true })
        .limit(Math.min(Math.max(limit ?? 25, 1), 100));

      if (subject) query = query.ilike("subject", `%${subject}%`);
      if (examBoard) query = query.ilike("exam_board", `%${examBoard}%`);
      if (qualification) query = query.ilike("qualification", `%${qualification}%`);

      const { data, error } = await query;
      if (error) return errorResult(error.message);
      return textResult({ count: data?.length ?? 0, exams: data ?? [] });
    } catch (e) {
      return errorResult((e as Error).message);
    }
  },
});
