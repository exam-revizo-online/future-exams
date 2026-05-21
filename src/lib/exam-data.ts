// Demo exam data — clearly labelled. Replace with admin-managed timetable data in production.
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

export const upcomingExams: Exam[] = [
  { id: "1", board: "AQA", qualification: "GCSE", subject: "Mathematics", paperName: "Paper 1 (Non-Calculator)", paperCode: "8300/1H", date: "2026-05-15T09:00:00+01:00", durationMins: 90, source: "aqa.org.uk", lastUpdated: "2026-04-01", status: "demo" },
  { id: "2", board: "Edexcel", qualification: "A-Level", subject: "Biology", paperName: "Paper 1", paperCode: "9BI0/01", date: "2026-05-20T13:30:00+01:00", durationMins: 120, source: "pearson.com", lastUpdated: "2026-04-01", status: "demo" },
  { id: "3", board: "OCR", qualification: "GCSE", subject: "Chemistry", paperName: "Paper 1", paperCode: "J248/01", date: "2026-05-22T09:00:00+01:00", durationMins: 75, source: "ocr.org.uk", lastUpdated: "2026-04-01", status: "demo" },
  { id: "4", board: "AQA", qualification: "A-Level", subject: "Physics", paperName: "Paper 2", paperCode: "7408/2", date: "2026-06-02T09:00:00+01:00", durationMins: 120, source: "aqa.org.uk", lastUpdated: "2026-04-01", status: "demo" },
  { id: "5", board: "Edexcel", qualification: "GCSE", subject: "English Literature", paperName: "Paper 1", paperCode: "1ET0/01", date: "2026-05-18T09:00:00+01:00", durationMins: 105, source: "pearson.com", lastUpdated: "2026-04-01", status: "demo" },
];

export const qualifications = [
  { name: "GCSE", desc: "Take control of your GCSEs and smash your goals.", color: "from-blue-500 to-cyan-400", icon: "📘" },
  { name: "A-Level", desc: "Excel in your A-Levels with smart revision.", color: "from-purple-500 to-fuchsia-400", icon: "🎓" },
  { name: "AS-Level", desc: "Stay on top of your AS year.", color: "from-indigo-500 to-blue-400", icon: "📗" },
  { name: "BTEC", desc: "Vocational learning with real-world skills.", color: "from-emerald-500 to-teal-400", icon: "🛠" },
  { name: "T-Level", desc: "Industry-focused qualifications for your future.", color: "from-pink-500 to-rose-400", icon: "⚡" },
  { name: "Functional Skills", desc: "Master the essentials with confidence.", color: "from-amber-500 to-orange-400", icon: "✍️" },
  { name: "International A-Level", desc: "CIE & Edexcel International tracks.", color: "from-sky-500 to-cyan-400", icon: "🌐" },
  { name: "Scottish Highers", desc: "Track every paper across SQA.", color: "from-sky-500 to-blue-400", icon: "🏔" },
  { name: "Cambridge", desc: "IGCSE & Cambridge International.", color: "from-violet-500 to-indigo-400", icon: "🏛" },
  { name: "OCR Nationals", desc: "Career-ready technical study.", color: "from-fuchsia-500 to-pink-400", icon: "🧪" },
  { name: "NVQ", desc: "Practical, work-based progression.", color: "from-teal-500 to-emerald-400", icon: "📋" },
  { name: "IB Diploma", desc: "International rigour, organised.", color: "from-violet-500 to-purple-400", icon: "🌍" },
  { name: "WJEC / Eduqas", desc: "Welsh boards, fully covered.", color: "from-red-500 to-orange-400", icon: "🐉" },
];

export const examBoards = [
  "AQA", "Edexcel/Pearson", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "Cambridge", "IB", "City & Guilds", "VTCT", "NCFE",
];

// Map exam board → official past papers landing page
export const boardPapersUrl: Record<string, string> = {
  "AQA": "https://www.aqa.org.uk/find-past-papers-and-mark-schemes",
  "Edexcel": "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html",
  "Edexcel/Pearson": "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html",
  "Pearson": "https://qualifications.pearson.com/en/support/support-topics/exams/past-papers.html",
  "OCR": "https://www.ocr.org.uk/qualifications/past-paper-finder/",
  "WJEC": "https://www.wjec.co.uk/home/past-papers/",
  "Eduqas": "https://www.eduqas.co.uk/home/past-papers/",
  "CCEA": "https://ccea.org.uk/regulation/past-papers-mark-schemes",
  "SQA": "https://www.sqa.org.uk/sqa/63782.html",
  "Cambridge": "https://www.cambridgeinternational.org/support-and-training-for-schools/teaching-cambridge-at-your-school/past-papers/",
  "Cambridge International": "https://www.cambridgeinternational.org/support-and-training-for-schools/teaching-cambridge-at-your-school/past-papers/",
  "IB": "https://www.ibo.org/programmes/diploma-programme/assessment-and-exams/",
  "City & Guilds": "https://www.cityandguilds.com/delivering-our-qualifications/centre-development/centre-document-library/sample-assessments-and-past-papers",
  "VTCT": "https://www.vtct.org.uk/existing-centres/resources/",
  "NCFE": "https://www.ncfe.org.uk/learning-resources",
};

export function papersUrlFor(board: string, subject: string, qualification: string) {
  const base = boardPapersUrl[board] ?? `https://www.google.com/search?q=${encodeURIComponent(`${board} ${qualification} ${subject} past papers`)}`;
  return base;
}

export const features = [
  { title: "Live Countdowns", desc: "Synced to UK/London time, second by second.", icon: "⏱" },
  { title: "Revision Planner", desc: "Subject priorities, study blocks and daily goals.", icon: "🗓" },
  { title: "Pomodoro Timer", desc: "Focus sessions with calm, distraction-free design.", icon: "🍅" },
  { title: "Progress Analytics", desc: "See streaks, hours and subject momentum.", icon: "📈" },
  { title: "Past Papers", desc: "Search by board, year, qualification and paper.", icon: "📄" },
  { title: "Predicted Papers", desc: "Premium content from official & approved providers.", icon: "🔮" },
];

const subjects = [
  "Mathematics", "Further Mathematics", "English Language", "English Literature",
  "Biology", "Chemistry", "Physics", "Combined Science",
  "Computer Science", "Business", "Economics", "Psychology",
  "Sociology", "Media Studies", "Geography", "History",
  "Law", "Engineering", "Health & Social Care", "Religious Studies",
  "French", "Spanish", "German", "Art & Design",
];

const boardsForList = ["AQA", "Edexcel", "OCR", "WJEC", "Eduqas", "CCEA", "SQA", "Cambridge"] as const;
const qualsForList = ["GCSE", "A-Level", "AS-Level", "BTEC", "IB", "Scottish Higher"] as const;

export interface PastPaper {
  id: string;
  board: string;
  qualification: string;
  subject: string;
  year: number;
  paper: string;
  topic?: string;
  difficulty?: "Foundation" | "Higher" | "Standard";
  downloads: number;
  url: string;
}

// Generate a wide catalogue of past papers (links to official board search pages)
function generatePapers(): PastPaper[] {
  const out: PastPaper[] = [];
  let i = 0;
  for (const subject of subjects) {
    for (const board of boardsForList) {
      for (const qualification of qualsForList.slice(0, 3)) {
        for (const year of [2024, 2023, 2022]) {
          for (const paperNum of [1, 2]) {
            i++;
            out.push({
              id: `p${i}`,
              board,
              qualification,
              subject,
              year,
              paper: `Paper ${paperNum}`,
              difficulty: paperNum === 1 ? "Higher" : "Standard",
              downloads: Math.floor(500 + Math.random() * 9500),
              url: papersUrlFor(board, subject, qualification),
            });
          }
        }
      }
    }
  }
  return out;
}

export const pastPapers: PastPaper[] = generatePapers();

export const predictedPapers = [
  { subject: "GCSE Maths", board: "AQA", provider: "Approved Partner", price: "£6.99" },
  { subject: "A-Level Biology", board: "Edexcel", provider: "Approved Partner", price: "£9.99" },
  { subject: "GCSE Chemistry", board: "OCR", provider: "Approved Partner", price: "£6.99" },
  { subject: "A-Level Physics", board: "AQA", provider: "Approved Partner", price: "£9.99" },
  { subject: "GCSE English Lit", board: "AQA", provider: "Approved Partner", price: "£6.99" },
  { subject: "A-Level Psychology", board: "AQA", provider: "Approved Partner", price: "£9.99" },
  { subject: "GCSE Combined Science", board: "Edexcel", provider: "Approved Partner", price: "£7.99" },
  { subject: "A-Level Economics", board: "Edexcel", provider: "Approved Partner", price: "£9.99" },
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
}

export const tutors: Tutor[] = [
  // Maths
  { name: "The GCSE Maths Tutor", channelUrl: "https://www.youtube.com/@TheGCSEMathsTutor", category: "Maths", level: "GCSE", description: "Clear, no-fluff GCSE Maths walkthroughs and exam questions." },
  { name: "Corbettmaths", channelUrl: "https://www.youtube.com/@corbettmaths", category: "Maths", level: "GCSE / A-Level", description: "Iconic 5-a-day videos, topic tutorials and exam practice." },
  { name: "Maths Genie", channelUrl: "https://www.youtube.com/@MathsGenie", category: "Maths", level: "GCSE / A-Level", description: "Graded videos, past paper walkthroughs and revision lists." },
  { name: "TLMaths", channelUrl: "https://www.youtube.com/@TLMaths", category: "Maths", level: "A-Level", description: "Deep A-Level coverage including Pure, Stats and Mechanics." },
  { name: "HegartyMaths", channelUrl: "https://www.youtube.com/@HEGARTYMATHS", category: "Maths", level: "GCSE", description: "Methodical tutorials trusted by UK schools." },
  { name: "Primrose Kitten", channelUrl: "https://www.youtube.com/@PrimroseKitten", category: "Maths", level: "GCSE / A-Level", description: "Past paper walkthroughs and revision streams." },
  // Science
  { name: "Freesciencelessons", channelUrl: "https://www.youtube.com/@freesciencelessons", category: "Science", level: "GCSE", description: "The go-to GCSE Combined & Triple Science channel." },
  { name: "Cognito", channelUrl: "https://www.youtube.com/@cogni-to", category: "Science", level: "GCSE", description: "Animated science lessons by syllabus topic." },
  { name: "Science Shorts", channelUrl: "https://www.youtube.com/@ScienceShorts", category: "Science", level: "GCSE / A-Level", description: "Crisp explanations for tricky physics & chemistry." },
  { name: "Physics Online", channelUrl: "https://www.youtube.com/@PhysicsOnline", category: "Science", level: "A-Level", description: "A-Level Physics by Lewis Matheson." },
  { name: "Shaun Donnelly Science", channelUrl: "https://www.youtube.com/@ShaunDonnellyScience", category: "Science", level: "GCSE", description: "Practical, exam-tuned GCSE Science." },
  // CS
  { name: "Craig'n'Dave", channelUrl: "https://www.youtube.com/@craigndave", category: "Computer Science", level: "GCSE / A-Level", description: "OCR & AQA Computer Science specification videos." },
  { name: "MrBrownCS", channelUrl: "https://www.youtube.com/@MrBrownCS", category: "Computer Science", level: "GCSE / A-Level", description: "Programming, theory and exam practice." },
  { name: "ICT Lounge", channelUrl: "https://www.youtube.com/@ICTLounge", category: "Computer Science", level: "IGCSE", description: "Cambridge ICT and CS support." },
  // English
  { name: "Mr Bruff", channelUrl: "https://www.youtube.com/@MrBruff", category: "English", level: "GCSE / A-Level", description: "Iconic GCSE & A-Level English Lit and Lang." },
  { name: "Mr Salles Teaches English", channelUrl: "https://www.youtube.com/@MrSallesTeachesEnglish", category: "English", level: "GCSE / A-Level", description: "Grade 9 essay technique and analysis." },
  { name: "Mr Everything English", channelUrl: "https://www.youtube.com/@MrEverythingEnglish", category: "English", level: "GCSE", description: "Walkthroughs of set texts and exam questions." },
  { name: "First Rate Tutors", channelUrl: "https://www.youtube.com/@FirstRateTutors", category: "English", level: "GCSE", description: "Model answers and analytical frameworks." },
  // Business
  { name: "tutor2u", channelUrl: "https://www.youtube.com/@tutor2u", category: "Business / Economics", level: "GCSE / A-Level", description: "Business, Economics, Psychology and more." },
  { name: "TakingTheBiz", channelUrl: "https://www.youtube.com/@TakingTheBiz", category: "Business / Economics", level: "GCSE / A-Level", description: "Specification-aligned Business videos." },
  { name: "Two Teachers Business", channelUrl: "https://www.youtube.com/@TwoTeachers", category: "Business / Economics", level: "GCSE / A-Level", description: "Business Studies revision." },
  // Geography
  { name: "Planet Lacey", channelUrl: "https://www.youtube.com/@PlanetLacey", category: "Geography", level: "GCSE / A-Level", description: "Engaging, structured Geography revision." },
  { name: "JC Geogsupport", channelUrl: "https://www.youtube.com/@JCgeogsupport", category: "Geography", level: "GCSE / A-Level", description: "Geography case studies and exam technique." },
  // Multi
  { name: "Seneca Learning", channelUrl: "https://www.youtube.com/@SenecaLearning", category: "Multi-subject", level: "GCSE / A-Level", description: "Quick recap videos across many subjects." },
  { name: "SnapRevise", channelUrl: "https://www.youtube.com/@SnapRevise", category: "Multi-subject", level: "A-Level", description: "A-Level revision across the sciences and humanities." },
  { name: "BBC Bitesize", channelUrl: "https://www.youtube.com/@bbcbitesize", category: "Multi-subject", level: "GCSE", description: "Trusted, free BBC revision content." },
  // Productivity
  { name: "Unjaded Jade", channelUrl: "https://www.youtube.com/@UnjadedJade", category: "Study & Productivity", level: "Sixth Form", description: "Study vlogs, motivation and uni advice." },
  { name: "Ruby Granger", channelUrl: "https://www.youtube.com/@RubyGranger", category: "Study & Productivity", level: "Sixth Form", description: "Gentle, calm study inspiration." },
  { name: "Ali Abdaal", channelUrl: "https://www.youtube.com/@aliabdaal", category: "Study & Productivity", level: "Sixth Form / Uni", description: "Evidence-based study techniques." },
  { name: "Jack Edwards", channelUrl: "https://www.youtube.com/@jackedwards", category: "Study & Productivity", level: "Sixth Form / Uni", description: "Uni life and reading challenges." },
];
