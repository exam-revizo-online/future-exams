// Curated UK subject catalogue used by the Subjects section and /subjects route.
// Kept static & display-only — real progress data hydrates from the dashboard.

export type Subject = {
  slug: string;
  name: string;
  emoji: string;
  boards: string[];
  qualifications: ("GCSE" | "A-Level" | "BTEC")[];
  gradient: string; // tailwind gradient utility fragment
};

export const SUBJECTS: Subject[] = [
  { slug: "maths",             name: "Maths",              emoji: "➗", boards: ["AQA", "Edexcel", "OCR", "WJEC"], qualifications: ["GCSE", "A-Level"], gradient: "from-blue-500/25 to-cyan-400/10" },
  { slug: "english-language",  name: "English Language",   emoji: "✍️", boards: ["AQA", "Edexcel", "OCR", "Eduqas"], qualifications: ["GCSE"],           gradient: "from-rose-500/25 to-pink-400/10" },
  { slug: "english-literature",name: "English Literature", emoji: "📖", boards: ["AQA", "Edexcel", "OCR", "Eduqas"], qualifications: ["GCSE", "A-Level"], gradient: "from-amber-500/25 to-orange-400/10" },
  { slug: "biology",           name: "Biology",            emoji: "🧬", boards: ["AQA", "Edexcel", "OCR"],           qualifications: ["GCSE", "A-Level"], gradient: "from-emerald-500/25 to-teal-400/10" },
  { slug: "chemistry",         name: "Chemistry",          emoji: "⚗️", boards: ["AQA", "Edexcel", "OCR"],           qualifications: ["GCSE", "A-Level"], gradient: "from-lime-500/25 to-emerald-400/10" },
  { slug: "physics",           name: "Physics",            emoji: "🔭", boards: ["AQA", "Edexcel", "OCR"],           qualifications: ["GCSE", "A-Level"], gradient: "from-indigo-500/25 to-blue-400/10" },
  { slug: "combined-science",  name: "Combined Science",   emoji: "🧪", boards: ["AQA", "Edexcel", "OCR"],           qualifications: ["GCSE"],           gradient: "from-teal-500/25 to-cyan-400/10" },
  { slug: "computer-science",  name: "Computer Science",   emoji: "💻", boards: ["AQA", "OCR", "Eduqas"],            qualifications: ["GCSE", "A-Level"], gradient: "from-violet-500/25 to-fuchsia-400/10" },
  { slug: "business",          name: "Business",           emoji: "📊", boards: ["AQA", "Edexcel", "OCR"],           qualifications: ["GCSE", "A-Level", "BTEC"], gradient: "from-yellow-500/25 to-amber-400/10" },
  { slug: "geography",         name: "Geography",          emoji: "🌍", boards: ["AQA", "Edexcel", "OCR", "Eduqas"], qualifications: ["GCSE", "A-Level"], gradient: "from-sky-500/25 to-teal-400/10" },
  { slug: "history",           name: "History",            emoji: "🏛️", boards: ["AQA", "Edexcel", "OCR", "Eduqas"], qualifications: ["GCSE", "A-Level"], gradient: "from-stone-500/25 to-amber-400/10" },
  { slug: "btec-it",           name: "BTEC IT",            emoji: "🖥️", boards: ["Pearson BTEC"],                    qualifications: ["BTEC"],           gradient: "from-fuchsia-500/25 to-purple-400/10" },
];

export function findSubject(slug: string): Subject | undefined {
  return SUBJECTS.find((s) => s.slug === slug);
}
