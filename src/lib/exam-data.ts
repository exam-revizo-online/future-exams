// Demo exam data — clearly labelled. Replace with admin-managed timetable data in production.
export type ExamStatus = "live" | "awaiting" | "demo" | "admin";

export interface Exam {
  id: string;
  board: string;
  qualification: string;
  subject: string;
  paperName: string;
  paperCode: string;
  date: string; // ISO, UK time
  durationMins: number;
  source: string;
  lastUpdated: string;
  status: ExamStatus;
}

// Mock 2026 dates — clearly marked as demo
export const upcomingExams: Exam[] = [
  {
    id: "1",
    board: "AQA",
    qualification: "GCSE",
    subject: "Mathematics",
    paperName: "Paper 1 (Non-Calculator)",
    paperCode: "8300/1H",
    date: "2026-05-15T09:00:00+01:00",
    durationMins: 90,
    source: "aqa.org.uk",
    lastUpdated: "2026-04-01",
    status: "demo",
  },
  {
    id: "2",
    board: "Edexcel",
    qualification: "A-Level",
    subject: "Biology",
    paperName: "Paper 1",
    paperCode: "9BI0/01",
    date: "2026-05-20T13:30:00+01:00",
    durationMins: 120,
    source: "pearson.com",
    lastUpdated: "2026-04-01",
    status: "demo",
  },
  {
    id: "3",
    board: "OCR",
    qualification: "GCSE",
    subject: "Chemistry",
    paperName: "Paper 1",
    paperCode: "J248/01",
    date: "2026-05-22T09:00:00+01:00",
    durationMins: 75,
    source: "ocr.org.uk",
    lastUpdated: "2026-04-01",
    status: "demo",
  },
];

export const qualifications = [
  { name: "GCSE", desc: "Take control of your GCSEs and smash your goals.", color: "from-blue-500 to-cyan-400", icon: "📘" },
  { name: "A-Level", desc: "Excel in your A-Levels with smart revision.", color: "from-purple-500 to-fuchsia-400", icon: "🎓" },
  { name: "BTEC", desc: "Vocational learning with real-world skills.", color: "from-emerald-500 to-teal-400", icon: "🛠" },
  { name: "T-Level", desc: "Industry-focused qualifications for your future.", color: "from-pink-500 to-rose-400", icon: "⚡" },
  { name: "Cambridge Technicals", desc: "Career-ready technical study.", color: "from-indigo-500 to-blue-400", icon: "🏛" },
  { name: "Scottish Highers", desc: "Track every paper across SQA.", color: "from-sky-500 to-blue-400", icon: "🏔" },
  { name: "Functional Skills", desc: "Master the essentials with confidence.", color: "from-amber-500 to-orange-400", icon: "✍️" },
  { name: "IB Diploma", desc: "International rigour, organised.", color: "from-violet-500 to-purple-400", icon: "🌍" },
  { name: "Access to HE", desc: "Your route to university, mapped.", color: "from-cyan-500 to-blue-400", icon: "🚀" },
  { name: "Apprenticeships", desc: "Earn, learn and stay on track.", color: "from-rose-500 to-pink-400", icon: "🧰" },
  { name: "NVQs", desc: "Practical, work-based progression.", color: "from-teal-500 to-emerald-400", icon: "📋" },
  { name: "V-Levels", desc: "Coming soon to Revizo.", color: "from-slate-500 to-slate-400", icon: "🔒" },
];

export const examBoards = [
  "AQA", "Edexcel", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "Pearson", "City & Guilds", "NCFE", "UAL", "Cambridge International",
];

export const features = [
  { title: "Live Countdowns", desc: "Synced to UK/London time, second by second.", icon: "⏱" },
  { title: "Revision Planner", desc: "Subject priorities, study blocks and daily goals.", icon: "🗓" },
  { title: "Pomodoro Timer", desc: "Focus sessions with calm, distraction-free design.", icon: "🍅" },
  { title: "Progress Analytics", desc: "See streaks, hours and subject momentum.", icon: "📈" },
  { title: "Past Papers", desc: "Search by board, year, qualification and paper.", icon: "📄" },
  { title: "Predicted Papers", desc: "Premium content from official & approved providers.", icon: "🔮" },
];

export const pastPapers = [
  { board: "AQA", qualification: "GCSE", subject: "Mathematics", year: 2024, paper: "Paper 1H" },
  { board: "Edexcel", qualification: "A-Level", subject: "Chemistry", year: 2024, paper: "Paper 2" },
  { board: "OCR", qualification: "GCSE", subject: "Physics", year: 2023, paper: "Paper 1" },
  { board: "WJEC", qualification: "A-Level", subject: "Biology", year: 2024, paper: "Component 1" },
  { board: "AQA", qualification: "GCSE", subject: "English Literature", year: 2023, paper: "Paper 2" },
  { board: "SQA", qualification: "Higher", subject: "Mathematics", year: 2024, paper: "Paper 1" },
];

export const predictedPapers = [
  { subject: "GCSE Maths", board: "AQA", provider: "Approved Partner", price: "£6.99" },
  { subject: "A-Level Biology", board: "Edexcel", provider: "Approved Partner", price: "£9.99" },
  { subject: "GCSE Chemistry", board: "OCR", provider: "Approved Partner", price: "£6.99" },
  { subject: "A-Level Physics", board: "AQA", provider: "Approved Partner", price: "£9.99" },
];

export const quotes = [
  { q: "Success is the sum of small efforts, repeated day in and day out.", a: "Robert Collier" },
  { q: "It always seems impossible until it's done.", a: "Nelson Mandela" },
  { q: "Our greatest glory is not in never falling, but in rising every time we fall.", a: "Confucius" },
  { q: "The secret of getting ahead is getting started.", a: "Mark Twain" },
  { q: "You don't have to be great to start, but you have to start to be great.", a: "Zig Ziglar" },
];
