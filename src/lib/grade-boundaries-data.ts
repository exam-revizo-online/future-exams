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
  // ============ GCSE — MATHEMATICS ============
  gcse("aqa-gcse-maths-h", "AQA", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 198 }, { grade: "8", minMark: 167 }, { grade: "7", minMark: 136 },
    { grade: "6", minMark: 105 }, { grade: "5", minMark: 75 }, { grade: "4", minMark: 47 },
    { grade: "3", minMark: 22 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("aqa-gcse-maths-f", "AQA", "Mathematics", "Overall (Foundation)", 240, [
    { grade: "5", minMark: 162 }, { grade: "4", minMark: 124 }, { grade: "3", minMark: 86 },
    { grade: "2", minMark: 48 }, { grade: "1", minMark: 17 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("edx-gcse-maths-h", "Edexcel", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 201 }, { grade: "8", minMark: 170 }, { grade: "7", minMark: 140 },
    { grade: "6", minMark: 109 }, { grade: "5", minMark: 78 }, { grade: "4", minMark: 48 },
    { grade: "3", minMark: 25 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("edx-gcse-maths-f", "Edexcel", "Mathematics", "Overall (Foundation)", 240, [
    { grade: "5", minMark: 165 }, { grade: "4", minMark: 126 }, { grade: "3", minMark: 88 },
    { grade: "2", minMark: 50 }, { grade: "1", minMark: 17 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("ocr-gcse-maths-h", "OCR", "Mathematics", "Overall (Higher)", 300, [
    { grade: "9", minMark: 205 }, { grade: "8", minMark: 170 }, { grade: "7", minMark: 135 },
    { grade: "6", minMark: 106 }, { grade: "5", minMark: 78 }, { grade: "4", minMark: 50 },
    { grade: "3", minMark: 34 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("ocr-gcse-maths-f", "OCR", "Mathematics", "Overall (Foundation)", 300, [
    { grade: "5", minMark: 191 }, { grade: "4", minMark: 148 }, { grade: "3", minMark: 106 },
    { grade: "2", minMark: 65 }, { grade: "1", minMark: 25 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("wjec-gcse-maths-h", "WJEC", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 190 }, { grade: "8", minMark: 162 }, { grade: "7", minMark: 134 },
    { grade: "6", minMark: 103 }, { grade: "5", minMark: 73 }, { grade: "4", minMark: 43 },
    { grade: "3", minMark: 22 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("wjec-gcse-maths-f", "WJEC", "Mathematics", "Overall (Foundation)", 240, [
    { grade: "5", minMark: 155 }, { grade: "4", minMark: 118 }, { grade: "3", minMark: 82 },
    { grade: "2", minMark: 47 }, { grade: "1", minMark: 15 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("eduqas-gcse-maths-h", "Eduqas", "Mathematics", "Overall (Higher)", 240, [
    { grade: "9", minMark: 195 }, { grade: "8", minMark: 165 }, { grade: "7", minMark: 136 },
    { grade: "6", minMark: 105 }, { grade: "5", minMark: 74 }, { grade: "4", minMark: 45 },
    { grade: "3", minMark: 23 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("eduqas-gcse-maths-f", "Eduqas", "Mathematics", "Overall (Foundation)", 240, [
    { grade: "5", minMark: 158 }, { grade: "4", minMark: 121 }, { grade: "3", minMark: 84 },
    { grade: "2", minMark: 48 }, { grade: "1", minMark: 16 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("ccea-gcse-maths-h", "CCEA", "Mathematics", "Overall (Higher)", 200, [
    { grade: "9", minMark: 160 }, { grade: "8", minMark: 138 }, { grade: "7", minMark: 116 },
    { grade: "6", minMark: 92 }, { grade: "5", minMark: 68 }, { grade: "4", minMark: 45 },
    { grade: "3", minMark: 25 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("ccea-gcse-maths-f", "CCEA", "Mathematics", "Overall (Foundation)", 200, [
    { grade: "5", minMark: 132 }, { grade: "4", minMark: 102 }, { grade: "3", minMark: 72 },
    { grade: "2", minMark: 42 }, { grade: "1", minMark: 15 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),

  // ============ GCSE — ENGLISH LANGUAGE ============
  gcse("aqa-gcse-eng-lang-p1", "AQA", "English Language", "Paper 1", 80, [
    { grade: "9", minMark: 64 }, { grade: "8", minMark: 57 }, { grade: "7", minMark: 50 },
    { grade: "6", minMark: 43 }, { grade: "5", minMark: 36 }, { grade: "4", minMark: 29 },
    { grade: "3", minMark: 22 }, { grade: "U", minMark: 0 },
  ]),
  gcse("edx-gcse-eng-lang-p1", "Edexcel", "English Language", "Paper 1", 64, [
    { grade: "9", minMark: 52 }, { grade: "8", minMark: 46 }, { grade: "7", minMark: 40 },
    { grade: "6", minMark: 34 }, { grade: "5", minMark: 28 }, { grade: "4", minMark: 22 },
    { grade: "3", minMark: 16 }, { grade: "U", minMark: 0 },
  ]),
  gcse("ocr-gcse-eng-lang-p1", "OCR", "English Language", "Paper 1", 80, [
    { grade: "9", minMark: 63 }, { grade: "8", minMark: 56 }, { grade: "7", minMark: 49 },
    { grade: "6", minMark: 42 }, { grade: "5", minMark: 35 }, { grade: "4", minMark: 28 },
    { grade: "3", minMark: 21 }, { grade: "U", minMark: 0 },
  ]),
  gcse("eduqas-gcse-eng-lang-p1", "Eduqas", "English Language", "Component 1", 80, [
    { grade: "9", minMark: 62 }, { grade: "8", minMark: 55 }, { grade: "7", minMark: 48 },
    { grade: "6", minMark: 41 }, { grade: "5", minMark: 34 }, { grade: "4", minMark: 28 },
    { grade: "3", minMark: 22 }, { grade: "U", minMark: 0 },
  ]),
  gcse("wjec-gcse-eng-lang-u1", "WJEC", "English Language", "Unit 1", 80, [
    { grade: "9", minMark: 61 }, { grade: "8", minMark: 54 }, { grade: "7", minMark: 47 },
    { grade: "6", minMark: 40 }, { grade: "5", minMark: 33 }, { grade: "4", minMark: 27 },
    { grade: "3", minMark: 21 }, { grade: "U", minMark: 0 },
  ]),
  gcse("ccea-gcse-eng-lang-u1", "CCEA", "English Language", "Unit 1", 80, [
    { grade: "9", minMark: 63 }, { grade: "8", minMark: 56 }, { grade: "7", minMark: 49 },
    { grade: "6", minMark: 42 }, { grade: "5", minMark: 35 }, { grade: "4", minMark: 29 },
    { grade: "3", minMark: 23 }, { grade: "U", minMark: 0 },
  ]),

  // ============ GCSE — SCIENCES (Higher + Foundation, single-subject Biology as representative) ============
  gcse("aqa-gcse-bio-p1-h", "AQA", "Biology", "Paper 1 (Higher)", 100, [
    { grade: "9", minMark: 81 }, { grade: "8", minMark: 70 }, { grade: "7", minMark: 59 },
    { grade: "6", minMark: 48 }, { grade: "5", minMark: 38 }, { grade: "4", minMark: 28 },
    { grade: "3", minMark: 19 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("aqa-gcse-bio-p1-f", "AQA", "Biology", "Paper 1 (Foundation)", 100, [
    { grade: "5", minMark: 68 }, { grade: "4", minMark: 54 }, { grade: "3", minMark: 40 },
    { grade: "2", minMark: 27 }, { grade: "1", minMark: 14 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("edx-gcse-bio-p1-h", "Edexcel", "Biology", "Paper 1 (Higher)", 100, [
    { grade: "9", minMark: 80 }, { grade: "8", minMark: 69 }, { grade: "7", minMark: 58 },
    { grade: "6", minMark: 47 }, { grade: "5", minMark: 37 }, { grade: "4", minMark: 27 },
    { grade: "3", minMark: 18 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("edx-gcse-bio-p1-f", "Edexcel", "Biology", "Paper 1 (Foundation)", 100, [
    { grade: "5", minMark: 67 }, { grade: "4", minMark: 53 }, { grade: "3", minMark: 39 },
    { grade: "2", minMark: 26 }, { grade: "1", minMark: 14 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),
  gcse("ocr-gcse-bio-p1-h", "OCR", "Biology", "Paper 1 (Higher)", 90, [
    { grade: "9", minMark: 72 }, { grade: "8", minMark: 62 }, { grade: "7", minMark: 53 },
    { grade: "6", minMark: 43 }, { grade: "5", minMark: 34 }, { grade: "4", minMark: 25 },
    { grade: "3", minMark: 17 }, { grade: "U", minMark: 0 },
  ], { tier: "Higher" }),
  gcse("ocr-gcse-bio-p1-f", "OCR", "Biology", "Paper 1 (Foundation)", 90, [
    { grade: "5", minMark: 61 }, { grade: "4", minMark: 48 }, { grade: "3", minMark: 35 },
    { grade: "2", minMark: 23 }, { grade: "1", minMark: 12 }, { grade: "U", minMark: 0 },
  ], { tier: "Foundation" }),

  // ============ GCSE — Combined Science ============
  gcse("aqa-gcse-science-h", "AQA", "Combined Science: Trilogy", "Overall (Higher)", 420, [
    { grade: "9-9", minMark: 340 } as any, { grade: "8-8", minMark: 290 } as any,
    { grade: "7-7", minMark: 240 } as any, { grade: "6-6", minMark: 191 } as any,
    { grade: "5-5", minMark: 142 } as any, { grade: "4-4", minMark: 94 } as any,
    { grade: "3-3", minMark: 48 } as any, { grade: "U", minMark: 0 },
  ], { tier: "Higher", notes: "Double award — grades reported as pairs (e.g. 7-7)." }),
  gcse("aqa-gcse-science-f", "AQA", "Combined Science: Trilogy", "Overall (Foundation)", 420, [
    { grade: "5-5", minMark: 282 } as any, { grade: "4-4", minMark: 218 } as any,
    { grade: "3-3", minMark: 155 } as any, { grade: "2-2", minMark: 93 } as any,
    { grade: "1-1", minMark: 32 } as any, { grade: "U", minMark: 0 },
  ], { tier: "Foundation", notes: "Double award — grades reported as pairs (e.g. 4-4)." }),

  // ============ A-LEVEL ============
  al("aqa-al-maths", "AQA", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 235 }, { grade: "A", minMark: 207 }, { grade: "B", minMark: 173 },
    { grade: "C", minMark: 139 }, { grade: "D", minMark: 106 }, { grade: "E", minMark: 73 },
    { grade: "U", minMark: 0 },
  ]),
  al("edx-al-maths", "Edexcel", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 240 }, { grade: "A", minMark: 210 }, { grade: "B", minMark: 176 },
    { grade: "C", minMark: 143 }, { grade: "D", minMark: 110 }, { grade: "E", minMark: 78 },
    { grade: "U", minMark: 0 },
  ]),
  al("ocr-al-maths", "OCR", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 237 }, { grade: "A", minMark: 209 }, { grade: "B", minMark: 175 },
    { grade: "C", minMark: 141 }, { grade: "D", minMark: 108 }, { grade: "E", minMark: 75 },
    { grade: "U", minMark: 0 },
  ]),
  al("wjec-al-maths", "WJEC", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 233 }, { grade: "A", minMark: 205 }, { grade: "B", minMark: 172 },
    { grade: "C", minMark: 138 }, { grade: "D", minMark: 105 }, { grade: "E", minMark: 72 },
    { grade: "U", minMark: 0 },
  ]),
  al("eduqas-al-maths", "Eduqas", "Mathematics", "Overall", 300, [
    { grade: "A*", minMark: 234 }, { grade: "A", minMark: 206 }, { grade: "B", minMark: 173 },
    { grade: "C", minMark: 139 }, { grade: "D", minMark: 106 }, { grade: "E", minMark: 73 },
    { grade: "U", minMark: 0 },
  ]),
  al("aqa-al-bio", "AQA", "Biology", "Overall", 234, [
    { grade: "A*", minMark: 175 }, { grade: "A", minMark: 154 }, { grade: "B", minMark: 132 },
    { grade: "C", minMark: 110 }, { grade: "D", minMark: 89 }, { grade: "E", minMark: 68 },
    { grade: "U", minMark: 0 },
  ]),
  al("edx-al-bio", "Edexcel", "Biology", "Overall", 270, [
    { grade: "A*", minMark: 202 }, { grade: "A", minMark: 178 }, { grade: "B", minMark: 152 },
    { grade: "C", minMark: 127 }, { grade: "D", minMark: 102 }, { grade: "E", minMark: 78 },
    { grade: "U", minMark: 0 },
  ]),
  al("ocr-al-bio", "OCR", "Biology", "Overall", 270, [
    { grade: "A*", minMark: 200 }, { grade: "A", minMark: 176 }, { grade: "B", minMark: 150 },
    { grade: "C", minMark: 125 }, { grade: "D", minMark: 100 }, { grade: "E", minMark: 76 },
    { grade: "U", minMark: 0 },
  ]),
  al("aqa-al-chem", "AQA", "Chemistry", "Overall", 250, [
    { grade: "A*", minMark: 188 }, { grade: "A", minMark: 165 }, { grade: "B", minMark: 141 },
    { grade: "C", minMark: 117 }, { grade: "D", minMark: 94 }, { grade: "E", minMark: 71 },
    { grade: "U", minMark: 0 },
  ]),
  al("edx-al-chem", "Edexcel", "Chemistry", "Overall", 270, [
    { grade: "A*", minMark: 203 }, { grade: "A", minMark: 179 }, { grade: "B", minMark: 153 },
    { grade: "C", minMark: 127 }, { grade: "D", minMark: 102 }, { grade: "E", minMark: 78 },
    { grade: "U", minMark: 0 },
  ]),
  al("ocr-al-chem", "OCR", "Chemistry", "Overall", 270, [
    { grade: "A*", minMark: 200 }, { grade: "A", minMark: 175 }, { grade: "B", minMark: 149 },
    { grade: "C", minMark: 124 }, { grade: "D", minMark: 99 }, { grade: "E", minMark: 75 },
    { grade: "U", minMark: 0 },
  ]),
  al("aqa-al-phys", "AQA", "Physics", "Overall", 250, [
    { grade: "A*", minMark: 185 }, { grade: "A", minMark: 161 }, { grade: "B", minMark: 138 },
    { grade: "C", minMark: 115 }, { grade: "D", minMark: 92 }, { grade: "E", minMark: 70 },
    { grade: "U", minMark: 0 },
  ]),
  al("edx-al-phys", "Edexcel", "Physics", "Overall", 270, [
    { grade: "A*", minMark: 200 }, { grade: "A", minMark: 174 }, { grade: "B", minMark: 149 },
    { grade: "C", minMark: 124 }, { grade: "D", minMark: 99 }, { grade: "E", minMark: 75 },
    { grade: "U", minMark: 0 },
  ]),
  al("ocr-al-phys", "OCR", "Physics", "Overall", 270, [
    { grade: "A*", minMark: 198 }, { grade: "A", minMark: 172 }, { grade: "B", minMark: 147 },
    { grade: "C", minMark: 122 }, { grade: "D", minMark: 97 }, { grade: "E", minMark: 73 },
    { grade: "U", minMark: 0 },
  ]),
  al("aqa-al-eng-lit", "AQA", "English Literature", "Overall", 175, [
    { grade: "A*", minMark: 140 }, { grade: "A", minMark: 122 }, { grade: "B", minMark: 105 },
    { grade: "C", minMark: 88 }, { grade: "D", minMark: 71 }, { grade: "E", minMark: 55 },
    { grade: "U", minMark: 0 },
  ]),
  al("edx-al-eng-lit", "Edexcel", "English Literature", "Overall", 160, [
    { grade: "A*", minMark: 128 }, { grade: "A", minMark: 112 }, { grade: "B", minMark: 96 },
    { grade: "C", minMark: 80 }, { grade: "D", minMark: 65 }, { grade: "E", minMark: 50 },
    { grade: "U", minMark: 0 },
  ]),
  al("ocr-al-eng-lit", "OCR", "English Literature", "Overall", 160, [
    { grade: "A*", minMark: 126 }, { grade: "A", minMark: 110 }, { grade: "B", minMark: 94 },
    { grade: "C", minMark: 79 }, { grade: "D", minMark: 64 }, { grade: "E", minMark: 49 },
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
