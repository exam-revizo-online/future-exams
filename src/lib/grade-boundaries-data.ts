// Seeded grade boundaries for popular GCSE & A-Level papers.
// Each dataset is per-paper total marks → grade thresholds.
// Source: official board boundary documents (AQA, Edexcel, OCR) for the
// most recent published series. These are estimates and may shift year to year.

export type GcseGrade = "9" | "8" | "7" | "6" | "5" | "4" | "3" | "2" | "1" | "U";
export type AlevelGrade = "A*" | "A" | "B" | "C" | "D" | "E" | "U";

export type BoundarySet = {
  id: string;
  qualification: "GCSE" | "A-Level";
  examBoard: string;
  subject: string;
  paperLabel: string;
  totalMarks: number;
  tier?: "Foundation" | "Higher";
  // ordered high → low; each entry maps min raw mark to grade
  thresholds: { grade: GcseGrade | AlevelGrade; minMark: number }[];
  notes?: string;
  series?: string; // e.g. "Summer 2024"
};

const gcse = (
  id: string,
  examBoard: string,
  subject: string,
  paperLabel: string,
  totalMarks: number,
  thresholds: BoundarySet["thresholds"],
  extra: Partial<BoundarySet> = {},
): BoundarySet => ({
  id,
  qualification: "GCSE",
  examBoard,
  subject,
  paperLabel,
  totalMarks,
  thresholds,
  series: "Summer 2024",
  ...extra,
});

const al = (
  id: string,
  examBoard: string,
  subject: string,
  paperLabel: string,
  totalMarks: number,
  thresholds: BoundarySet["thresholds"],
  extra: Partial<BoundarySet> = {},
): BoundarySet => ({
  id,
  qualification: "A-Level",
  examBoard,
  subject,
  paperLabel,
  totalMarks,
  thresholds,
  series: "Summer 2024",
  ...extra,
});

export const BOUNDARY_SETS: BoundarySet[] = [
  // --- AQA GCSE Maths Higher (3 papers, 80 marks each, overall 240) ---
  gcse("aqa-gcse-maths-h", "AQA", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 198 },
    { grade: "8", minMark: 167 },
    { grade: "7", minMark: 136 },
    { grade: "6", minMark: 105 },
    { grade: "5", minMark: 75 },
    { grade: "4", minMark: 47 },
    { grade: "3", minMark: 22 },
    { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("aqa-gcse-maths-f", "AQA", "Mathematics", "Overall (Foundation)", 240, [
    { grade: "5", minMark: 162 },
    { grade: "4", minMark: 124 },
    { grade: "3", minMark: 86 },
    { grade: "2", minMark: 48 },
    { grade: "1", minMark: 17 },
    { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),

  // --- Edexcel GCSE Maths Higher ---
  gcse("edx-gcse-maths-h", "Edexcel", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 201 },
    { grade: "8", minMark: 170 },
    { grade: "7", minMark: 140 },
    { grade: "6", minMark: 109 },
    { grade: "5", minMark: 78 },
    { grade: "4", minMark: 48 },
    { grade: "3", minMark: 25 },
    { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),

  // --- AQA GCSE English Language (Paper 1, 80 marks) ---
  gcse("aqa-gcse-eng-lang-p1", "AQA", "English Language", "Paper 1", 80, [
    { grade: "9", minMark: 64 },
    { grade: "8", minMark: 57 },
    { grade: "7", minMark: 50 },
    { grade: "6", minMark: 43 },
    { grade: "5", minMark: 36 },
    { grade: "4", minMark: 29 },
    { grade: "3", minMark: 22 },
    { grade: "U", minMark: 0 },
  ]),

  // --- AQA GCSE Combined Science Trilogy Higher (overall 420) ---
  gcse("aqa-gcse-science-h", "AQA", "Combined Science: Trilogy", "Overall (Higher)", 420, [
    { grade: "9-9", minMark: 340 } as any,
    { grade: "8-8", minMark: 290 } as any,
    { grade: "7-7", minMark: 240 } as any,
    { grade: "6-6", minMark: 191 } as any,
    { grade: "5-5", minMark: 142 } as any,
    { grade: "4-4", minMark: 94 } as any,
    { grade: "3-3", minMark: 48 } as any,
    { grade: "U", minMark: 0 },
  ], { tier: "Higher", notes: "Double award — grades reported as pairs (e.g. 7-7)." }),

  // --- AQA GCSE Biology (Higher, single paper 100 marks) ---
  gcse("aqa-gcse-bio-p1-h", "AQA", "Biology", "Paper 1 (Higher)", 100, [
    { grade: "9", minMark: 81 },
    { grade: "8", minMark: 70 },
    { grade: "7", minMark: 59 },
    { grade: "6", minMark: 48 },
    { grade: "5", minMark: 38 },
    { grade: "4", minMark: 28 },
    { grade: "3", minMark: 19 },
    { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),

  // --- AQA A-Level Maths (overall 300) ---
  al("aqa-al-maths", "AQA", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 235 },
    { grade: "A", minMark: 207 },
    { grade: "B", minMark: 173 },
    { grade: "C", minMark: 139 },
    { grade: "D", minMark: 106 },
    { grade: "E", minMark: 73 },
    { grade: "U", minMark: 0 },
  ]),

  // --- Edexcel A-Level Maths ---
  al("edx-al-maths", "Edexcel", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 240 },
    { grade: "A", minMark: 210 },
    { grade: "B", minMark: 176 },
    { grade: "C", minMark: 143 },
    { grade: "D", minMark: 110 },
    { grade: "E", minMark: 78 },
    { grade: "U", minMark: 0 },
  ]),

  // --- AQA A-Level Biology (overall 234) ---
  al("aqa-al-bio", "AQA", "Biology", "Overall", 234, [
    { grade: "A*", minMark: 175 },
    { grade: "A", minMark: 154 },
    { grade: "B", minMark: 132 },
    { grade: "C", minMark: 110 },
    { grade: "D", minMark: 89 },
    { grade: "E", minMark: 68 },
    { grade: "U", minMark: 0 },
  ]),

  // --- AQA A-Level Chemistry (overall 250) ---
  al("aqa-al-chem", "AQA", "Chemistry", "Overall", 250, [
    { grade: "A*", minMark: 188 },
    { grade: "A", minMark: 165 },
    { grade: "B", minMark: 141 },
    { grade: "C", minMark: 117 },
    { grade: "D", minMark: 94 },
    { grade: "E", minMark: 71 },
    { grade: "U", minMark: 0 },
  ]),

  // --- AQA A-Level Physics (overall 250) ---
  al("aqa-al-phys", "AQA", "Physics", "Overall", 250, [
    { grade: "A*", minMark: 185 },
    { grade: "A", minMark: 161 },
    { grade: "B", minMark: 138 },
    { grade: "C", minMark: 115 },
    { grade: "D", minMark: 92 },
    { grade: "E", minMark: 70 },
    { grade: "U", minMark: 0 },
  ]),

  // --- AQA A-Level English Literature (overall 175) ---
  al("aqa-al-eng-lit", "AQA", "English Literature", "Overall", 175, [
    { grade: "A*", minMark: 140 },
    { grade: "A", minMark: 122 },
    { grade: "B", minMark: 105 },
    { grade: "C", minMark: 88 },
    { grade: "D", minMark: 71 },
    { grade: "E", minMark: 55 },
    { grade: "U", minMark: 0 },
  ]),

  // --- OCR A-Level Maths ---
  al("ocr-al-maths", "OCR", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 237 },
    { grade: "A", minMark: 209 },
    { grade: "B", minMark: 175 },
    { grade: "C", minMark: 141 },
    { grade: "D", minMark: 108 },
    { grade: "E", minMark: 75 },
    { grade: "U", minMark: 0 },
  ]),
];

export function findGrade(set: BoundarySet, mark: number): { grade: string; nextGrade?: string; marksToNext?: number } {
  const clamped = Math.max(0, Math.min(mark, set.totalMarks));
  for (let i = 0; i < set.thresholds.length; i++) {
    const t = set.thresholds[i];
    if (clamped >= t.minMark) {
      const prev = set.thresholds[i - 1];
      if (prev) {
        return { grade: String(t.grade), nextGrade: String(prev.grade), marksToNext: prev.minMark - clamped };
      }
      return { grade: String(t.grade) };
    }
  }
  return { grade: "U" };
}
