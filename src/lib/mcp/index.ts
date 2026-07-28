import { defineMcp } from "@lovable.dev/mcp-js";
import searchExamTimetable from "./tools/search-exam-timetable";
import findPastPapers from "./tools/find-past-papers";
import listPracticePapers from "./tools/list-practice-papers";
import listBundles from "./tools/list-bundles";
import listSubjects from "./tools/list-subjects";

export default defineMcp({
  name: "revizo-mcp",
  title: "Revizo",
  version: "0.1.0",
  instructions:
    "Public read-only tools for Revizo, a UK GCSE and A Level revision platform. Use `list_subjects` to discover valid qualifications, subjects and exam boards, `search_exam_timetable` for upcoming exam dates, `find_past_papers` for the official past paper index, and `list_practice_papers` / `list_bundles` for the Revizo Practice Paper catalogue and pricing. Revizo Practice Papers are original papers written to match exam board style, not official or leaked exam board papers.",
  tools: [listSubjects, searchExamTimetable, findPastPapers, listPracticePapers, listBundles],
});
