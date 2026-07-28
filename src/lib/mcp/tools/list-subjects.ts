import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, publicSupabase, textResult } from "../supabase";

export default defineTool({
  name: "list_subjects",
  title: "List qualifications, subjects and exam boards",
  description:
    "List the UK qualifications, subjects and exam boards covered by Revizo. Useful for discovering valid values before calling the timetable or past paper tools.",
  inputSchema: {
    qualification: z.string().optional().describe("Filter subjects by qualification name, e.g. GCSE."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ qualification }) => {
    try {
      const supabase = publicSupabase();
      const [qualsRes, boardsRes, subjectsRes] = await Promise.all([
        supabase.from("qualifications").select("id, name, description").order("sort_order", { ascending: true }),
        supabase.from("exam_boards").select("name, website").order("name", { ascending: true }),
        supabase.from("subjects").select("name, category, qualification_id").order("name", { ascending: true }),
      ]);

      if (qualsRes.error) return errorResult(qualsRes.error.message);

      const quals = qualsRes.data ?? [];
      const match = qualification
        ? quals.find((q) => q.name.toLowerCase().includes(qualification.toLowerCase()))
        : null;

      const subjects = (subjectsRes.data ?? [])
        .filter((s) => (match ? s.qualification_id === match.id : true))
        .map((s) => ({
          name: s.name,
          category: s.category,
          qualification: quals.find((q) => q.id === s.qualification_id)?.name ?? null,
        }));

      return textResult({
        qualifications: quals.map(({ id: _id, ...q }) => q),
        examBoards: boardsRes.data ?? [],
        subjectCount: subjects.length,
        subjects,
      });
    } catch (e) {
      return errorResult((e as Error).message);
    }
  },
});
