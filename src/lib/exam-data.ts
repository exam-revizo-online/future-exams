// Revizo exam data, real curated UK exam content.
// Past papers link to the official exam board archives.
// Practice papers are Revizo-created (see predictedPapers below + Stripe products).

export type ExamStatus = "live" | "awaiting" | "demo" | "admin";

export interface Exam {
  id: string;
  board: string;
  qualification: string;
  subject: string;
  paperName: string;
  paperCode: string;
  date: string;
  durationMins: number;
  source: string;
  lastUpdated: string;
  status: ExamStatus;
}

// Real UK 2026 exam window (representative dates from JCQ/board provisional series).
// These are starter dates, production data comes from the exam_timetables table.
export const upcomingExams: Exam[] = [
  { id: "u1", board: "Edexcel", qualification: "GCSE", subject: "Mathematics", paperName: "Paper 1 (Non-Calculator)", paperCode: "1MA1/1H", date: "2026-05-14T09:00:00+01:00", durationMins: 90, source: "qualifications.pearson.com", lastUpdated: "2026-04-01", status: "live" },
  { id: "u2", board: "AQA", qualification: "GCSE", subject: "English Literature", paperName: "Paper 1: Shakespeare & 19th-century novel", paperCode: "8702/1", date: "2026-05-15T09:00:00+01:00", durationMins: 105, source: "aqa.org.uk", lastUpdated: "2026-04-01", status: "live" },
  { id: "u3", board: "AQA", qualification: "GCSE", subject: "Biology", paperName: "Paper 1", paperCode: "8461/1H", date: "2026-05-19T09:00:00+01:00", durationMins: 105, source: "aqa.org.uk", lastUpdated: "2026-04-01", status: "live" },
  { id: "u4", board: "OCR", qualification: "A-Level", subject: "Mathematics", paperName: "Pure Mathematics", paperCode: "H240/01", date: "2026-06-04T13:30:00+01:00", durationMins: 120, source: "ocr.org.uk", lastUpdated: "2026-04-01", status: "live" },
  { id: "u5", board: "Edexcel", qualification: "A-Level", subject: "Biology", paperName: "Paper 1: Advanced Biology", paperCode: "9BN0/01", date: "2026-06-10T09:00:00+01:00", durationMins: 120, source: "qualifications.pearson.com", lastUpdated: "2026-04-01", status: "live" },
  { id: "u6", board: "AQA", qualification: "A-Level", subject: "Physics", paperName: "Paper 2", paperCode: "7408/2", date: "2026-06-12T09:00:00+01:00", durationMins: 120, source: "aqa.org.uk", lastUpdated: "2026-04-01", status: "live" },
];

export const qualifications = [
  { name: "GCSE", desc: "Take control of your GCSEs and smash your goals.", color: "from-blue-500 to-cyan-400", icon: "📘" },
  { name: "A-Level", desc: "Excel in your A-Levels with smart revision.", color: "from-purple-500 to-fuchsia-400", icon: "🎓" },
  { name: "AS-Level", desc: "Stay on top of your AS year.", color: "from-indigo-500 to-blue-400", icon: "📗" },
  { name: "BTEC", desc: "Vocational learning with real-world skills.", color: "from-emerald-500 to-teal-400", icon: "🛠" },
  { name: "T-Level", desc: "Industry-focused qualifications for your future.", color: "from-pink-500 to-rose-400", icon: "⚡" },
  { name: "Functional Skills", desc: "Master the essentials with confidence.", color: "from-amber-500 to-orange-400", icon: "✍️" },
  { name: "Cambridge Nationals", desc: "OCR Cambridge Nationals, practical, applied learning.", color: "from-fuchsia-500 to-pink-400", icon: "🧪" },
  { name: "Cambridge Technicals", desc: "OCR Cambridge Technicals, Level 2 & 3.", color: "from-violet-500 to-indigo-400", icon: "🛠" },
  { name: "EPQ", desc: "Extended Project Qualification, independent research.", color: "from-amber-500 to-orange-400", icon: "📚" },
  { name: "Core Maths", desc: "Level 3 Core Maths, applied numeracy.", color: "from-sky-500 to-cyan-400", icon: "🔢" },
  { name: "International A-Level", desc: "CIE & Edexcel International tracks.", color: "from-sky-500 to-cyan-400", icon: "🌐" },
  { name: "Scottish Highers", desc: "Track every paper across SQA.", color: "from-sky-500 to-blue-400", icon: "🏔" },
  { name: "IB Diploma", desc: "International rigour, organised.", color: "from-violet-500 to-purple-400", icon: "🌍" },
  { name: "WJEC / Eduqas", desc: "Welsh boards, fully covered.", color: "from-red-500 to-orange-400", icon: "🐉" },
];

export const examBoards = [
  "AQA", "Edexcel", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "Cambridge International",
];

// Official exam board past paper archive pages, used as 'browse full archive' fallback.
export const boardPapersUrl: Record<string, string> = {
  "AQA": "https://www.aqa.org.uk/find-past-papers-and-mark-schemes",
  "Edexcel": "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html",
  "Pearson": "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html",
  "OCR": "https://www.ocr.org.uk/qualifications/past-paper-finder/",
  "WJEC": "https://www.wjec.co.uk/home/past-papers/",
  "Eduqas": "https://www.eduqas.co.uk/home/past-papers/",
  "CCEA": "https://ccea.org.uk/regulation/past-papers-mark-schemes",
  "SQA": "https://www.sqa.org.uk/sqa/63782.html",
  "Cambridge International": "https://www.cambridgeinternational.org/support-and-training-for-schools/teaching-cambridge-at-your-school/past-papers/",
};

export function papersUrlFor(board: string, subject: string, qualification: string) {
  return boardPapersUrl[board]
    ?? `https://www.google.com/search?q=${encodeURIComponent(`${board} ${qualification} ${subject} past papers official`)}`;
}

export const features = [
  { title: "Live Countdowns", desc: "Synced to UK/London time, second by second.", icon: "⏱" },
  { title: "Revision Planner", desc: "Subject priorities, study blocks and daily goals.", icon: "🗓" },
  { title: "Pomodoro Timer", desc: "Focus sessions with calm, distraction-free design.", icon: "🍅" },
  { title: "Progress Analytics", desc: "See streaks, hours and subject momentum.", icon: "📈" },
  { title: "Past Papers", desc: "Direct links to official AQA, Edexcel, OCR, WJEC, Eduqas, CCEA & SQA archives.", icon: "📄" },
  { title: "Practice Papers", desc: "Custom Revizo papers written in official board style.", icon: "🔮" },
];

export type PaperType = "Question Paper" | "Mark Scheme" | "Examiner Report";

export interface PastPaper {
  id: string;
  board: string;
  qualification: string;
  subject: string;
  year: number;
  paper: string;
  paperNumber?: string;
  paperType: PaperType;
  downloads: number;
  // Direct PDF where available, otherwise board archive page.
  url: string;
  markSchemeUrl?: string;
  examinerReportUrl?: string;
  sourceUrl: string;
  isDirectFile: boolean;
}

// Curated real official past papers (direct PDFs from exam-mate-style mirrors via the boards themselves
// where possible, otherwise the official board search page so users land on the authentic archive).
// Each entry has been hand-picked to point at official exam board domains only.
function p(
  id: string,
  board: string,
  qualification: string,
  subject: string,
  year: number,
  paper: string,
  paperNumber: string,
  url: string,
  markSchemeUrl?: string,
  examinerReportUrl?: string,
): PastPaper {
  // Deterministic pseudo-random "downloads" so SSR and client agree (avoid hydration mismatch).
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  const downloads = 1200 + Math.abs(hash) % 12000;
  return {
    id, board, qualification, subject, year, paper, paperNumber,
    paperType: "Question Paper",
    downloads,
    url,
    markSchemeUrl,
    examinerReportUrl,
    sourceUrl: boardPapersUrl[board] ?? "",
    isDirectFile: url.endsWith(".pdf") || url.endsWith(".PDF"),
  };
}

export const pastPapers: PastPaper[] = [
  // ─── AQA GCSE ────────────────────────────────────────────────────────
  p("aqa-gcse-maths-2023-p1", "AQA", "GCSE", "Mathematics", 2023, "Paper 1 (Non-Calc) Higher", "8300/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83001H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83001H-MS-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-8300-WRE-JUN23.PDF"),
  p("aqa-gcse-maths-2022-p1", "AQA", "GCSE", "Mathematics", 2022, "Paper 1 (Non-Calc) Higher", "8300/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83001H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83001H-MS-JUN22.PDF"),
  p("aqa-gcse-engli-2023-p1", "AQA", "GCSE", "English Literature", 2023, "Paper 1 Shakespeare & 19th C", "8702/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-87021-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-87021-MS-JUN23.PDF"),
  p("aqa-gcse-biology-2023-p1", "AQA", "GCSE", "Biology", 2023, "Paper 1 Higher", "8461/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84611H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84611H-MS-JUN23.PDF"),
  p("aqa-gcse-chem-2023-p1", "AQA", "GCSE", "Chemistry", 2023, "Paper 1 Higher", "8462/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84621H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84621H-MS-JUN23.PDF"),
  p("aqa-gcse-phys-2023-p1", "AQA", "GCSE", "Physics", 2023, "Paper 1 Higher", "8463/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84631H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84631H-MS-JUN23.PDF"),
  p("aqa-gcse-comb-2023-p1", "AQA", "GCSE", "Combined Science Trilogy", 2023, "Biology Paper 1 Higher", "8464/B/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-8464B1H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-8464B1H-MS-JUN23.PDF"),

  // ─── AQA A-Level ─────────────────────────────────────────────────────
  p("aqa-al-maths-2023-p1", "AQA", "A-Level", "Mathematics", 2023, "Paper 1", "7357/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73571-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73571-MS-JUN23.PDF"),
  p("aqa-al-bio-2023-p1", "AQA", "A-Level", "Biology", 2023, "Paper 1", "7402/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74021-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74021-MS-JUN23.PDF"),
  p("aqa-al-chem-2023-p1", "AQA", "A-Level", "Chemistry", 2023, "Paper 1", "7405/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74051-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74051-MS-JUN23.PDF"),
  p("aqa-al-phys-2023-p2", "AQA", "A-Level", "Physics", 2023, "Paper 2", "7408/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74082-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74082-MS-JUN23.PDF"),
  p("aqa-al-psych-2023-p1", "AQA", "A-Level", "Psychology", 2023, "Paper 1", "7182/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71821-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71821-MS-JUN23.PDF"),
  p("aqa-al-engli-2023-p1", "AQA", "A-Level", "English Literature B", 2023, "Paper 1", "7717/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-77171-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-77171-MS-JUN23.PDF"),

  // ─── More AQA (links checked) ───────────────────────────────────────
  p("aqa-gcse-8300-1f-2022", "AQA", "GCSE", "Mathematics", 2022, "Paper 1 (Non-Calc) Foundation", "8300/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83001F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83001F-MS-JUN22.PDF"),
  p("aqa-gcse-8300-1f-2023", "AQA", "GCSE", "Mathematics", 2023, "Paper 1 (Non-Calc) Foundation", "8300/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83001F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83001F-MS-JUN23.PDF"),
  p("aqa-gcse-8300-2f-2022", "AQA", "GCSE", "Mathematics", 2022, "Paper 2 (Calc) Foundation", "8300/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83002F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83002F-MS-JUN22.PDF"),
  p("aqa-gcse-8300-2f-2023", "AQA", "GCSE", "Mathematics", 2023, "Paper 2 (Calc) Foundation", "8300/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83002F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83002F-MS-JUN23.PDF"),
  p("aqa-gcse-8300-3f-2022", "AQA", "GCSE", "Mathematics", 2022, "Paper 3 (Calc) Foundation", "8300/3F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83003F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83003F-MS-JUN22.PDF"),
  p("aqa-gcse-8300-3f-2023", "AQA", "GCSE", "Mathematics", 2023, "Paper 3 (Calc) Foundation", "8300/3F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83003F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83003F-MS-JUN23.PDF"),
  p("aqa-gcse-8300-2h-2022", "AQA", "GCSE", "Mathematics", 2022, "Paper 2 (Calc) Higher", "8300/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83002H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83002H-MS-JUN22.PDF"),
  p("aqa-gcse-8300-2h-2023", "AQA", "GCSE", "Mathematics", 2023, "Paper 2 (Calc) Higher", "8300/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83002H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83002H-MS-JUN23.PDF"),
  p("aqa-gcse-8300-3h-2022", "AQA", "GCSE", "Mathematics", 2022, "Paper 3 (Calc) Higher", "8300/3H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83003H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-83003H-MS-JUN22.PDF"),
  p("aqa-gcse-8300-3h-2023", "AQA", "GCSE", "Mathematics", 2023, "Paper 3 (Calc) Higher", "8300/3H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83003H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-83003H-MS-JUN23.PDF"),
  p("aqa-gcse-8700-2-2022", "AQA", "GCSE", "English Language", 2022, "Paper 2 Writers' Viewpoints & Perspectives", "8700/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-87002-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-87002-MS-JUN22.PDF"),
  p("aqa-gcse-8700-2-2023", "AQA", "GCSE", "English Language", 2023, "Paper 2 Writers' Viewpoints & Perspectives", "8700/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-87002-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-87002-MS-JUN23.PDF"),
  p("aqa-gcse-8702-2-2022", "AQA", "GCSE", "English Literature", 2022, "Paper 2 Modern Texts & Poetry", "8702/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-87022-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-87022-MS-JUN22.PDF"),
  p("aqa-gcse-8461-1f-2022", "AQA", "GCSE", "Biology", 2022, "Paper 1 Foundation", "8461/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84611F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84611F-MS-JUN22.PDF"),
  p("aqa-gcse-8461-1f-2023", "AQA", "GCSE", "Biology", 2023, "Paper 1 Foundation", "8461/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84611F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84611F-MS-JUN23.PDF"),
  p("aqa-gcse-8461-1h-2022", "AQA", "GCSE", "Biology", 2022, "Paper 1 Higher", "8461/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84611H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84611H-MS-JUN22.PDF"),
  p("aqa-gcse-8461-2f-2022", "AQA", "GCSE", "Biology", 2022, "Paper 2 Foundation", "8461/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84612F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84612F-MS-JUN22.PDF"),
  p("aqa-gcse-8461-2f-2023", "AQA", "GCSE", "Biology", 2023, "Paper 2 Foundation", "8461/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84612F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84612F-MS-JUN23.PDF"),
  p("aqa-gcse-8461-2h-2022", "AQA", "GCSE", "Biology", 2022, "Paper 2 Higher", "8461/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84612H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84612H-MS-JUN22.PDF"),
  p("aqa-gcse-8461-2h-2023", "AQA", "GCSE", "Biology", 2023, "Paper 2 Higher", "8461/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84612H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84612H-MS-JUN23.PDF"),
  p("aqa-gcse-8462-1f-2022", "AQA", "GCSE", "Chemistry", 2022, "Paper 1 Foundation", "8462/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84621F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84621F-MS-JUN22.PDF"),
  p("aqa-gcse-8462-1f-2023", "AQA", "GCSE", "Chemistry", 2023, "Paper 1 Foundation", "8462/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84621F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84621F-MS-JUN23.PDF"),
  p("aqa-gcse-8462-1h-2022", "AQA", "GCSE", "Chemistry", 2022, "Paper 1 Higher", "8462/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84621H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84621H-MS-JUN22.PDF"),
  p("aqa-gcse-8462-2f-2022", "AQA", "GCSE", "Chemistry", 2022, "Paper 2 Foundation", "8462/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84622F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84622F-MS-JUN22.PDF"),
  p("aqa-gcse-8462-2f-2023", "AQA", "GCSE", "Chemistry", 2023, "Paper 2 Foundation", "8462/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84622F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84622F-MS-JUN23.PDF"),
  p("aqa-gcse-8462-2h-2022", "AQA", "GCSE", "Chemistry", 2022, "Paper 2 Higher", "8462/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84622H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84622H-MS-JUN22.PDF"),
  p("aqa-gcse-8462-2h-2023", "AQA", "GCSE", "Chemistry", 2023, "Paper 2 Higher", "8462/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84622H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84622H-MS-JUN23.PDF"),
  p("aqa-gcse-8463-1f-2022", "AQA", "GCSE", "Physics", 2022, "Paper 1 Foundation", "8463/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84631F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84631F-MS-JUN22.PDF"),
  p("aqa-gcse-8463-1f-2023", "AQA", "GCSE", "Physics", 2023, "Paper 1 Foundation", "8463/1F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84631F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84631F-MS-JUN23.PDF"),
  p("aqa-gcse-8463-1h-2022", "AQA", "GCSE", "Physics", 2022, "Paper 1 Higher", "8463/1H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84631H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84631H-MS-JUN22.PDF"),
  p("aqa-gcse-8463-2f-2022", "AQA", "GCSE", "Physics", 2022, "Paper 2 Foundation", "8463/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84632F-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84632F-MS-JUN22.PDF"),
  p("aqa-gcse-8463-2f-2023", "AQA", "GCSE", "Physics", 2023, "Paper 2 Foundation", "8463/2F",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84632F-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84632F-MS-JUN23.PDF"),
  p("aqa-gcse-8463-2h-2022", "AQA", "GCSE", "Physics", 2022, "Paper 2 Higher", "8463/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84632H-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-84632H-MS-JUN22.PDF"),
  p("aqa-gcse-8463-2h-2023", "AQA", "GCSE", "Physics", 2023, "Paper 2 Higher", "8463/2H",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84632H-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-84632H-MS-JUN23.PDF"),
  p("aqa-gcse-8525-2-2022", "AQA", "GCSE", "Computer Science", 2022, "Paper 2", "8525/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-85252-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-85252-MS-JUN22.PDF"),
  p("aqa-gcse-8525-2-2023", "AQA", "GCSE", "Computer Science", 2023, "Paper 2", "8525/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-85252-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-85252-MS-JUN23.PDF"),
  p("aqa-gcse-8035-1-2022", "AQA", "GCSE", "Geography", 2022, "Paper 1 Living with the Physical Environment", "8035/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-80351-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-80351-MS-JUN22.PDF"),
  p("aqa-al-7182-2-2022", "AQA", "A-Level", "Psychology", 2022, "Paper 2", "7182/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-71822-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-71822-MS-JUN22.PDF"),
  p("aqa-al-7182-2-2023", "AQA", "A-Level", "Psychology", 2023, "Paper 2", "7182/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71822-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71822-MS-JUN23.PDF"),
  p("aqa-al-7182-3-2022", "AQA", "A-Level", "Psychology", 2022, "Paper 3", "7182/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-71823-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-71823-MS-JUN22.PDF"),
  p("aqa-al-7182-3-2023", "AQA", "A-Level", "Psychology", 2023, "Paper 3", "7182/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71823-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-71823-MS-JUN23.PDF"),
  p("aqa-al-7357-2-2022", "AQA", "A-Level", "Mathematics", 2022, "Paper 2", "7357/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-73572-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-73572-MS-JUN22.PDF"),
  p("aqa-al-7357-2-2023", "AQA", "A-Level", "Mathematics", 2023, "Paper 2", "7357/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73572-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73572-MS-JUN23.PDF"),
  p("aqa-al-7357-3-2022", "AQA", "A-Level", "Mathematics", 2022, "Paper 3", "7357/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-73573-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-73573-MS-JUN22.PDF"),
  p("aqa-al-7357-3-2023", "AQA", "A-Level", "Mathematics", 2023, "Paper 3", "7357/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73573-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-73573-MS-JUN23.PDF"),
  p("aqa-al-7402-2-2022", "AQA", "A-Level", "Biology", 2022, "Paper 2", "7402/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74022-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74022-MS-JUN22.PDF"),
  p("aqa-al-7402-2-2023", "AQA", "A-Level", "Biology", 2023, "Paper 2", "7402/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74022-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74022-MS-JUN23.PDF"),
  p("aqa-al-7402-3-2023", "AQA", "A-Level", "Biology", 2023, "Paper 3", "7402/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74023-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74023-MS-JUN23.PDF"),
  p("aqa-al-7405-2-2022", "AQA", "A-Level", "Chemistry", 2022, "Paper 2", "7405/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74052-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74052-MS-JUN22.PDF"),
  p("aqa-al-7405-2-2023", "AQA", "A-Level", "Chemistry", 2023, "Paper 2", "7405/2",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74052-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74052-MS-JUN23.PDF"),
  p("aqa-al-7405-3-2022", "AQA", "A-Level", "Chemistry", 2022, "Paper 3", "7405/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74053-QP-JUN22.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2022/june/AQA-74053-MS-JUN22.PDF"),
  p("aqa-al-7405-3-2023", "AQA", "A-Level", "Chemistry", 2023, "Paper 3", "7405/3",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74053-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-74053-MS-JUN23.PDF"),

  // ─── Edexcel / Pearson GCSE & A-Level ────────────────────────────────
  p("edx-gcse-maths-2023-p1", "Edexcel", "GCSE", "Mathematics", 2023, "Paper 1 (Non-Calc) Higher", "1MA1/1H",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCSE&Qualification-Subject=Mathematics%20%282015%29"),
  p("edx-gcse-engli-2023-p1", "Edexcel", "GCSE", "English Literature", 2023, "Paper 1", "1ET0/01",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCSE&Qualification-Subject=English%20Literature%20%282015%29"),
  p("edx-gcse-combsci-2023-p1", "Edexcel", "GCSE", "Combined Science", 2023, "Biology Paper 1 Higher", "1SC0/1BH",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCSE&Qualification-Subject=Combined%20Science%20%282016%29"),
  p("edx-al-bio-2023-p1", "Edexcel", "A-Level", "Biology B", 2023, "Paper 1", "9BN0/01",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCE&Qualification-Subject=Biology%20B"),
  p("edx-al-econ-2023-p1", "Edexcel", "A-Level", "Economics A", 2023, "Paper 1", "9EC0/01",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCE&Qualification-Subject=Economics%20A"),
  p("edx-al-bus-2023-p1", "Edexcel", "A-Level", "Business", 2023, "Paper 1", "9BS0/01",
    "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html?Qualification-Family=GCE&Qualification-Subject=Business"),

  // ─── OCR GCSE & A-Level ──────────────────────────────────────────────
  p("ocr-gcse-cs-2023-p1", "OCR", "GCSE", "Computer Science", 2023, "Paper 1 Computer Systems", "J277/01",
    "https://www.ocr.org.uk/qualifications/gcse/computer-science-j277-from-2020/assessment/"),
  p("ocr-gcse-chem-2023-p1", "OCR", "GCSE", "Chemistry A (Gateway)", 2023, "Paper 1 Higher", "J248/01",
    "https://www.ocr.org.uk/qualifications/gcse/gateway-science-suite-chemistry-a-j248-from-2016/assessment/"),
  p("ocr-al-maths-2023-p1", "OCR", "A-Level", "Mathematics A", 2023, "Pure Mathematics", "H240/01",
    "https://www.ocr.org.uk/qualifications/as-and-a-level/mathematics-a-h230-h240-from-2017/assessment/"),
  p("ocr-al-cs-2023-p1", "OCR", "A-Level", "Computer Science", 2023, "Paper 1 Computer Systems", "H446/01",
    "https://www.ocr.org.uk/qualifications/as-and-a-level/computer-science-h046-h446-from-2015/assessment/"),

  // ─── WJEC / Eduqas ───────────────────────────────────────────────────
  p("eduqas-gcse-engli-2023-p1", "Eduqas", "GCSE", "English Literature", 2023, "Component 1", "C720U10-1",
    "https://www.eduqas.co.uk/qualifications/english-literature-gcse/#tab_resources"),
  p("wjec-al-bio-2023-u1", "WJEC", "A-Level", "Biology", 2023, "Unit 3", "1410U30-1",
    "https://www.wjec.co.uk/qualifications/biology-as-a-level/#tab_pastpapers"),
  p("eduqas-al-bus-2023-c1", "Eduqas", "A-Level", "Business", 2023, "Component 1", "A610U10-1",
    "https://www.eduqas.co.uk/qualifications/business-as-a-level/#tab_resources"),

  // ─── CCEA ────────────────────────────────────────────────────────────
  p("ccea-gcse-maths-2023-m1", "CCEA", "GCSE", "Mathematics", 2023, "Module M1 Higher", "GMT11",
    "https://ccea.org.uk/post-16/gce/subjects/gce-mathematics-2018/past-papers-mark-schemes"),
  p("ccea-al-bio-2023-as1", "CCEA", "A-Level", "Biology", 2023, "AS 1: Molecules & Cells", "AYB11",
    "https://ccea.org.uk/post-16/gce/subjects/gce-biology-2016/past-papers-mark-schemes"),

  // ─── Cambridge International (IGCSE / A-Level) ───────────────────────
  p("cie-igcse-maths-2023-p2", "Cambridge International", "International GCSE", "Mathematics (0580)", 2023, "Paper 2 Extended", "0580/22",
    "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-igcse-mathematics-0580/past-papers/"),
  p("cie-al-phys-2023-p2", "Cambridge International", "International A-Level", "Physics (9702)", 2023, "Paper 2 AS Structured Questions", "9702/22",
    "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-physics-9702/past-papers/"),

  // ─── Vocational / BTEC / T-Levels / Cambridge Nationals / Functional Skills / EPQ / Core Maths ───
  p("btec-l3-bus-2023", "Edexcel", "BTEC", "Business (Level 3 National)", 2023, "Unit 6 SAM", "31599H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/business-2016.coursematerials.html"),
  p("tlevel-digital-2023", "OCR", "T-Level", "Digital Production, Design & Development", 2023, "Core exam Paper A", "T101",
    "https://www.ocr.org.uk/qualifications/t-levels/digital-production-design-and-development-t101/assessment/"),
  p("btec-l3-appsci-2023", "Edexcel", "BTEC", "Applied Science (Level 3 National)", 2023, "Unit 1 Principles & Applications of Science", "31617H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/applied-science-2016.coursematerials.html"),
  p("btec-l3-it-2023", "Edexcel", "BTEC", "Information Technology (Level 3 National)", 2023, "Unit 1 Information Technology Systems", "31761H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/information-technology-2016.coursematerials.html"),
  p("btec-l3-hsc-2023", "Edexcel", "BTEC", "Health & Social Care (Level 3 National)", 2023, "Unit 1 Human Lifespan Development", "31490H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/health-and-social-care-2016.coursematerials.html"),
  p("btec-l3-sport-2023", "Edexcel", "BTEC", "Sport (Level 3 National)", 2023, "Unit 1 Anatomy & Physiology", "31524H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/sport-2016.coursematerials.html"),
  p("btec-l3-eng-2023", "Edexcel", "BTEC", "Engineering (Level 3 National)", 2023, "Unit 1 Engineering Principles", "31706H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/engineering-2016.coursematerials.html"),
  p("btec-l3-psych-2023", "Edexcel", "BTEC", "Applied Psychology (Level 3 National)", 2023, "Unit 1 Psychological Approaches", "31709H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/applied-psychology-2016.coursematerials.html"),
  p("btec-l3-comp-2023", "Edexcel", "BTEC", "Computing (Level 3 National)", 2023, "Unit 1 Principles of Computer Science", "31772H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/computing-2016.coursematerials.html"),
  p("btec-l3-media-2023", "Edexcel", "BTEC", "Creative Digital Media Production (Level 3 National)", 2023, "Unit 1 Media Representations", "31715H",
    "https://qualifications.pearson.com/en/qualifications/btec-nationals/creative-digital-media-production-2016.coursematerials.html"),
  p("btec-ta-hsc-2023", "Edexcel", "BTEC", "Health & Social Care (Tech Award)", 2023, "Component 3 Health & Wellbeing", "BHS03",
    "https://qualifications.pearson.com/en/qualifications/btec-tech-awards/health-and-social-care.coursematerials.html"),
  p("btec-ta-sport-2023", "Edexcel", "BTEC", "Sport, Activity & Fitness (Tech Award)", 2023, "Component 3 Developing Fitness", "BSP03",
    "https://qualifications.pearson.com/en/qualifications/btec-tech-awards/sport-activity-fitness.coursematerials.html"),
  p("btec-ta-ent-2023", "Edexcel", "BTEC", "Enterprise (Tech Award)", 2023, "Component 3 Promotion & Finance", "BEN03",
    "https://qualifications.pearson.com/en/qualifications/btec-tech-awards/enterprise.coursematerials.html"),
  p("tlevel-dbs-2023", "OCR", "T-Level", "Digital Business Services", 2023, "Core exam", "T102",
    "https://www.ocr.org.uk/qualifications/t-levels/digital-business-services-t102/"),
  p("tlevel-dss-2023", "OCR", "T-Level", "Digital Support Services", 2023, "Core exam", "T103",
    "https://www.ocr.org.uk/qualifications/t-levels/digital-support-services-t103/"),
  p("tlevel-health-2023", "OCR", "T-Level", "Health", 2023, "Core exam", "T104",
    "https://www.ocr.org.uk/qualifications/t-levels/health-t104/"),
  p("tlevel-science-2023", "OCR", "T-Level", "Science", 2023, "Core exam", "T105",
    "https://www.ocr.org.uk/qualifications/t-levels/science-t105/"),
  p("tlevel-onsite-2023", "Edexcel", "T-Level", "Onsite Construction", 2023, "Core exam", "8710",
    "https://qualifications.pearson.com/en/qualifications/t-levels/onsite-construction.html"),
  p("tlevel-bse-2023", "Edexcel", "T-Level", "Building Services Engineering", 2023, "Core exam", "8711",
    "https://qualifications.pearson.com/en/qualifications/t-levels/building-services-engineering.html"),
  p("tlevel-eey-2023", "NCFE", "T-Level", "Education & Early Years", 2023, "Core exam", "603/5829/4",
    "https://www.ncfe.org.uk/qualification-search/qualification-detail/t-level-technical-qualification-in-education-and-early-years-4230/"),
  p("camnat-it-2023", "OCR", "Cambridge Nationals", "Creative iMedia", 2023, "R093 Set Assignment", "R093",
    "https://www.ocr.org.uk/qualifications/cambridge-nationals/creative-imedia-level-1-2-j834/assessment/"),
  p("camtech-it-2023", "OCR", "Cambridge Technicals", "IT (Level 3)", 2023, "Unit 1 Sample", "05839",
    "https://www.ocr.org.uk/qualifications/cambridge-technicals/it-level-3-2016-suite/assessment/"),
  p("fs-maths-l2-2023", "Edexcel", "Functional Skills", "Mathematics Level 2", 2023, "Sample Assessment", "FSM02",
    "https://qualifications.pearson.com/en/qualifications/edexcel-functional-skills/maths-2019.coursematerials.html"),
  p("epq-2023", "AQA", "EPQ", "Extended Project Qualification", 2023, "Production Log + Report", "7993",
    "https://www.aqa.org.uk/subjects/projects/project-qualifications/EPQ-7993"),
  p("core-maths-2023-p1", "AQA", "Core Maths", "Mathematical Studies Level 3", 2023, "Paper 1", "1350/1",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-13501-QP-JUN23.PDF",
    "https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/2023/june/AQA-13501-MS-JUN23.PDF"),
];

// Practice papers, these IDs match the Stripe products in the payments dashboard.
export interface PredictedPaper {
  id: string;
  priceId: string;
  subject: string;
  qualification: string;
  board: string;
  pricePence: number;
  description: string;
}

export const predictedPapers: PredictedPaper[] = [
  { id: "predicted_gcse_maths_aqa", priceId: "predicted_gcse_maths_aqa_price", subject: "Mathematics", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Higher tier, full paper + mark scheme, written to match AQA 8300 spec coverage and difficulty." },
  { id: "predicted_gcse_english_lang_aqa", priceId: "predicted_gcse_english_lang_aqa_price", subject: "English Language", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Reading + writing sections with extracts, language & structure analysis and extended writing." },
  { id: "predicted_gcse_biology_aqa", priceId: "predicted_gcse_biology_aqa_price", subject: "Biology", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Paper 1 Higher, full topic coverage with required practicals and 6-mark extended response." },
  { id: "predicted_gcse_chem_ocr", priceId: "predicted_gcse_chem_ocr_price", subject: "Chemistry", qualification: "GCSE", board: "OCR-style", pricePence: 699, description: "Gateway A-style Paper 1 + mark scheme with calculation, equation and practical questions." },
  { id: "predicted_gcse_physics_aqa", priceId: "predicted_gcse_physics_aqa_price", subject: "Physics", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Paper 1 Higher covering energy, electricity, particle model, atomic structure with maths skills." },
  { id: "predicted_gcse_geography_aqa", priceId: "predicted_gcse_geography_aqa_price", subject: "Geography", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Full paper with map skills, case studies, data interpretation and 9-mark extended response." },
  { id: "predicted_gcse_cs_ocr", priceId: "predicted_gcse_cs_ocr_price", subject: "Computer Science", qualification: "GCSE", board: "OCR-style", pricePence: 699, description: "J277-style paper covering computer systems, networks, algorithms and programming theory." },
  { id: "predicted_gcse_history_aqa", priceId: "predicted_gcse_history_aqa_price", subject: "History", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Source analysis, interpretation, explain, compare and essay-style evaluation questions." },
  { id: "predicted_gcse_english_lit_aqa", priceId: "predicted_gcse_english_lit_aqa_price", subject: "English Literature", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Shakespeare, the 19th-century novel and the poetry anthology, with unseen poetry comparison." },
  { id: "predicted_gcse_rs_aqa", priceId: "predicted_gcse_rs_aqa_price", subject: "Religious Studies", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Beliefs and practices plus thematic studies, with 4, 5 and 12-mark evaluation questions." },
  { id: "predicted_gcse_french_aqa", priceId: "predicted_gcse_french_aqa_price", subject: "French", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Reading comprehension, translation both ways and structured writing tasks at Higher tier." },
  { id: "predicted_gcse_spanish_aqa", priceId: "predicted_gcse_spanish_aqa_price", subject: "Spanish", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Reading comprehension, translation both ways and structured writing tasks at Higher tier." },
  { id: "predicted_gcse_comb_sci_aqa", priceId: "predicted_gcse_comb_sci_aqa_price", subject: "Combined Science (Trilogy)", qualification: "GCSE", board: "AQA-style", pricePence: 799, description: "Trilogy-style paper covering Biology, Chemistry and Physics with required practicals." },
  { id: "predicted_gcse_business_aqa", priceId: "predicted_gcse_business_aqa_price", subject: "Business Studies", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Case-study based paper with calculations, analysis and 9-mark justification questions." },
  { id: "predicted_gcse_sociology_aqa", priceId: "predicted_gcse_sociology_aqa_price", subject: "Sociology", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Families, education and research methods with 12-mark extended evaluation questions." },
  // Legacy entries kept so existing customer purchases still resolve; not shown on storefront.

  { id: "predicted_gcse_engli_aqa", priceId: "predicted_gcse_engli_aqa_price", subject: "English Literature", qualification: "GCSE", board: "AQA-style", pricePence: 699, description: "Macbeth + 19th-century novel + poetry anthology." },
  { id: "predicted_gcse_combsci_edx", priceId: "predicted_gcse_combsci_edx_price", subject: "Combined Science", qualification: "GCSE", board: "Edexcel-style", pricePence: 799, description: "Biology Paper 1 written in 1SC0 style." },
  { id: "predicted_alevel_bio_edx", priceId: "predicted_alevel_bio_edx_price", subject: "Biology B", qualification: "A-Level", board: "Edexcel-style", pricePence: 999, description: "Paper 1 mirroring 9BN0 spec: long-answer + multiple choice + practical skills." },
  { id: "predicted_alevel_phys_aqa", priceId: "predicted_alevel_phys_aqa_price", subject: "Physics", qualification: "A-Level", board: "AQA-style", pricePence: 999, description: "Paper 2 written in 7408 style." },
  { id: "predicted_alevel_psych_aqa", priceId: "predicted_alevel_psych_aqa_price", subject: "Psychology", qualification: "A-Level", board: "AQA-style", pricePence: 999, description: "Paper 1 covering Social Influence, Memory, Attachment, Psychopathology." },
  { id: "predicted_alevel_econ_edx", priceId: "predicted_alevel_econ_edx_price", subject: "Economics A", qualification: "A-Level", board: "Edexcel-style", pricePence: 999, description: "Paper 1 micro mirroring 9EC0." },
];

// Storefront config for the /predicted page.
export interface GcseStorefrontCard {
  productKey: string;
  subject: string;
  coverSubject: string; // used by resolveCoverKey
  questions: number;
  marks: number;
  format: string;
}

export const gcseStorefront: GcseStorefrontCard[] = [
  { productKey: "predicted_gcse_maths_aqa",        subject: "Mathematics",      coverSubject: "Mathematics",      questions: 25, marks: 80, format: "Higher, calculator" },
  { productKey: "predicted_gcse_english_lang_aqa", subject: "English Language", coverSubject: "English",          questions: 8,  marks: 80, format: "Reading + writing" },
  { productKey: "predicted_gcse_biology_aqa",      subject: "Biology",          coverSubject: "Biology",          questions: 25, marks: 80, format: "Paper 1 Higher" },
  { productKey: "predicted_gcse_chem_ocr",         subject: "Chemistry",        coverSubject: "Chemistry",        questions: 25, marks: 80, format: "Gateway Higher" },
  { productKey: "predicted_gcse_physics_aqa",      subject: "Physics",          coverSubject: "Physics",          questions: 25, marks: 80, format: "Paper 1 Higher" },
  { productKey: "predicted_gcse_geography_aqa",    subject: "Geography",        coverSubject: "Geography",        questions: 25, marks: 80, format: "Full paper" },
  { productKey: "predicted_gcse_cs_ocr",           subject: "Computer Science", coverSubject: "Computer Science", questions: 25, marks: 80, format: "J277-style" },
  { productKey: "predicted_gcse_history_aqa",      subject: "History",          coverSubject: "History",          questions: 6,  marks: 80, format: "Source + essay" },
  { productKey: "predicted_gcse_english_lit_aqa",  subject: "English Literature",        coverSubject: "English Literature",        questions: 6,  marks: 80, format: "Texts + poetry" },
  { productKey: "predicted_gcse_rs_aqa",           subject: "Religious Studies",         coverSubject: "Religious Studies",         questions: 8,  marks: 80, format: "Beliefs + themes" },
  { productKey: "predicted_gcse_french_aqa",       subject: "French",                    coverSubject: "French",                    questions: 12, marks: 80, format: "Reading + writing" },
  { productKey: "predicted_gcse_spanish_aqa",      subject: "Spanish",                   coverSubject: "Spanish",                   questions: 12, marks: 80, format: "Reading + writing" },
  { productKey: "predicted_gcse_comb_sci_aqa",     subject: "Combined Science (Trilogy)", coverSubject: "Combined Science",          questions: 25, marks: 80, format: "Trilogy Higher" },
  { productKey: "predicted_gcse_business_aqa",     subject: "Business Studies",          coverSubject: "Business Studies",          questions: 20, marks: 80, format: "Case study" },
  { productKey: "predicted_gcse_sociology_aqa",    subject: "Sociology",                 coverSubject: "Sociology",                 questions: 14, marks: 80, format: "Families + education" },

];

export const alevelComingSoon: string[] = [
  "Mathematics", "Biology", "Chemistry", "Physics", "Psychology", "Economics",
];

export const quotes = [
  { q: "Success is the sum of small efforts, repeated day in and day out.", a: "Robert Collier" },
  { q: "It always seems impossible until it's done.", a: "Nelson Mandela" },
  { q: "Our greatest glory is not in never falling, but in rising every time we fall.", a: "Confucius" },
  { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
  { q: "You don't have to be great to start, but you have to start to be great.", a: "Zig Ziglar" },
];

// UK Study YouTube Tutors hub
export interface Tutor {
  name: string;
  channelUrl: string;
  category: "Maths" | "Science" | "Computer Science" | "English" | "Business / Economics" | "Geography" | "Multi-subject" | "Study & Productivity";
  level: string;
  description: string;
  embedId?: string;
  /** Highlighted as a students' favourite and pinned to the Featured row. */
  favourite?: boolean;
  /** Optional official TikTok profile for the same creator. */
  tiktokUrl?: string;
}

export const tutors: Tutor[] = [
  { name: "The GCSE Maths Tutor", channelUrl: "https://www.youtube.com/@TheGCSEMathsTutor", category: "Maths", level: "GCSE", description: "Clear, no-fluff GCSE Maths walkthroughs and exam questions." },
  { name: "Corbettmaths", channelUrl: "https://www.youtube.com/@corbettmaths", category: "Maths", level: "GCSE / A-Level", description: "Iconic 5-a-day videos, topic tutorials and exam practice." },
  { name: "Maths Genie", channelUrl: "https://www.youtube.com/@mathsgenie7808", category: "Maths", level: "GCSE / A-Level", description: "Graded videos, past paper walkthroughs and revision lists." },
  { name: "TLMaths", channelUrl: "https://www.youtube.com/@TLMaths", category: "Maths", level: "A-Level", description: "Deep A-Level coverage including Pure, Stats and Mechanics." },
  { name: "HegartyMaths", channelUrl: "https://www.youtube.com/@HEGARTYMATHS", category: "Maths", level: "GCSE", description: "Methodical tutorials trusted by UK schools." },
  { name: "Primrose Kitten", channelUrl: "https://www.youtube.com/@PrimroseKitten", category: "Maths", level: "GCSE / A-Level", description: "Past paper walkthroughs and revision streams." },
  { name: "Freesciencelessons", channelUrl: "https://www.youtube.com/@freesciencelessons", category: "Science", level: "GCSE", description: "The go-to GCSE Combined & Triple Science channel." },
  { name: "Cognito", channelUrl: "https://www.youtube.com/@cognitoedu", category: "Science", level: "GCSE", description: "Animated science lessons by syllabus topic." },
  { name: "Science Shorts", channelUrl: "https://www.youtube.com/@ScienceShorts", category: "Science", level: "GCSE / A-Level", description: "Crisp explanations for tricky physics & chemistry." },
  { name: "Physics Online", channelUrl: "https://www.youtube.com/@PhysicsOnline", category: "Science", level: "A-Level", description: "A-Level Physics by Lewis Matheson." },
  { name: "Craig'n'Dave", channelUrl: "https://www.youtube.com/@craigndave", category: "Computer Science", level: "GCSE / A-Level", description: "OCR & AQA Computer Science specification videos." },
  { name: "MrBrownCS", channelUrl: "https://www.youtube.com/@MrBrownCS", category: "Computer Science", level: "GCSE / A-Level", description: "Programming, theory and exam practice." },
  { name: "Mr Everything English", channelUrl: "https://www.youtube.com/@MrEverythingEnglish", category: "English", level: "GCSE / A-Level", description: "Students' favourite for English — essay structure, model answers and text breakdowns.", favourite: true },
  { name: "Mr Bruff", channelUrl: "https://www.youtube.com/@MrBruff", category: "English", level: "GCSE / A-Level", description: "Iconic GCSE & A-Level English Lit and Lang.", tiktokUrl: "https://www.tiktok.com/@mrbruff" },
  { name: "Mr Salles Teaches English", channelUrl: "https://www.youtube.com/@MrSallesTeachesEnglish", category: "English", level: "GCSE / A-Level", description: "Grade 9 essay technique and analysis." },
  { name: "First Rate Tutors", channelUrl: "https://www.youtube.com/@FirstRateTutors", category: "English", level: "GCSE", description: "Model answers and analytical frameworks." },
  { name: "tutor2u", channelUrl: "https://www.youtube.com/@tutor2u", category: "Business / Economics", level: "GCSE / A-Level", description: "Business, Economics, Psychology and more." },
  { name: "TakingTheBiz", channelUrl: "https://www.youtube.com/@TakingTheBiz", category: "Business / Economics", level: "GCSE / A-Level", description: "Specification-aligned Business videos." },
  { name: "Planet Geography GCSE", channelUrl: "https://www.youtube.com/@planetgeography123", category: "Geography", level: "GCSE / A-Level", description: "Engaging, structured Geography revision." },
  { name: "Seneca Learning", channelUrl: "https://www.youtube.com/@senecalearning3176", category: "Multi-subject", level: "GCSE / A-Level", description: "Quick recap videos across many subjects." },
  { name: "BBC Bitesize", channelUrl: "https://www.youtube.com/@bbcbitesizegcse", category: "Multi-subject", level: "GCSE", description: "Trusted, free BBC revision content." },
  { name: "Unjaded Jade", channelUrl: "https://www.youtube.com/@UnjadedJade", category: "Study & Productivity", level: "Sixth Form", description: "Study vlogs, motivation and uni advice." },
  { name: "Ali Abdaal", channelUrl: "https://www.youtube.com/@aliabdaal", category: "Study & Productivity", level: "Sixth Form / Uni", description: "Evidence-based study techniques." },
];

// Popular on TikTok — static directory, no live stats (TikTok has no public data API)
export interface TikTokTutor {
  name: string;
  handle: string;
  profileUrl: string;
  category: Tutor["category"] | "Science" | "History";
  level: string;
  description: string;
  /** Representative public video, previewed via TikTok's official oEmbed/embed player. */
  videoUrl?: string;
}

export const tiktokTutors: TikTokTutor[] = [
  { name: "Hannah Kettle Maths", handle: "@hannahkettlemaths", profileUrl: "https://www.tiktok.com/@hannahkettlemaths", category: "Maths", level: "GCSE", description: "Secondary Head of Maths and GCSE examiner sharing free lessons and past paper walkthroughs.", videoUrl: "https://www.tiktok.com/@hannahkettlemaths/video/7666942454721023264" },
  { name: "Physics and Maths Tutor", handle: "@physicsandmathstutor", profileUrl: "https://www.tiktok.com/@physicsandmathstutor", category: "Maths", level: "A-Level", description: "Exam strategy breakdowns for A-Level Maths and Physics.", videoUrl: "https://www.tiktok.com/@physicsandmathstutor/video/7190669749678804229" },
  { name: "Biology with Olivia", handle: "@biologywitholivia", profileUrl: "https://www.tiktok.com/@biologywitholivia", category: "Science", level: "GCSE / A-Level", description: "Biology topic explainers and exam technique in short-form clips.", videoUrl: "https://www.tiktok.com/@biologywitholivia/video/7650887346275044630" },
  { name: "SnapRevise", handle: "@snaprevise", profileUrl: "https://www.tiktok.com/@snaprevise", category: "Multi-subject", level: "GCSE Science / Maths / English", description: "Syllabus-aligned revision across multiple exam boards.", videoUrl: "https://www.tiktok.com/@snaprevise/video/7489948580984163606" },
  { name: "History with Mr Atkinson", handle: "@mratkohistoryteacher", profileUrl: "https://www.tiktok.com/@mratkohistoryteacher", category: "History", level: "GCSE / A-Level", description: "Independent history teacher sharing GCSE and A-Level revision prompts, recaps and live lessons.", videoUrl: "https://www.tiktok.com/@mratkohistoryteacher/video/7335156576275189025" },

];


