// Curated UK educational YouTube channels per subject/qualification.
export interface Channel {
  name: string;
  url: string;
  description: string;
}

type ChannelMap = Record<string, Channel[]>;

const COMMON_MATHS: Channel[] = [
  { name: "Corbettmaths", url: "https://www.youtube.com/@corbettmaths", description: "5-a-day & topic videos for GCSE." },
  { name: "Maths Genie", url: "https://www.youtube.com/@MathsGenie", description: "Walkthroughs of every GCSE & A-Level topic." },
  { name: "The GCSE Maths Tutor", url: "https://www.youtube.com/@TheGCSEMathsTutor", description: "Exam-focused worked solutions." },
];

const A_LEVEL_MATHS: Channel[] = [
  { name: "TLMaths", url: "https://www.youtube.com/@TLMaths", description: "A-Level Maths & Further Maths full courses." },
  { name: "Bicen Maths", url: "https://www.youtube.com/@BicenMaths", description: "A-Level Maths exam technique." },
];

const SCIENCE: Channel[] = [
  { name: "Freesciencelessons", url: "https://www.youtube.com/@Freesciencelessons", description: "GCSE Biology / Chemistry / Physics." },
  { name: "Cognito", url: "https://www.youtube.com/@CognitoEdu", description: "Concise science revision videos." },
  { name: "Science Shorts", url: "https://www.youtube.com/@ScienceShorts", description: "A-Level Physics deep dives." },
];

const COMPSCI: Channel[] = [
  { name: "Craig'n'Dave", url: "https://www.youtube.com/@craigndave", description: "GCSE & A-Level Computer Science." },
  { name: "MrBrownCS", url: "https://www.youtube.com/@MrBrownCS", description: "OCR-aligned computer science." },
];

const ENGLISH: Channel[] = [
  { name: "Mr Bruff", url: "https://www.youtube.com/@mrbruff", description: "GCSE & A-Level English Lit/Lang." },
  { name: "Mr Salles Teaches English", url: "https://www.youtube.com/@MrSallesTeachesEnglish", description: "Grade 9 essay techniques." },
];

const HISTORY: Channel[] = [
  { name: "History Hub", url: "https://www.youtube.com/@HistoryHubYT", description: "GCSE & A-Level history topic videos." },
];

const GEOGRAPHY: Channel[] = [
  { name: "Time For Geography", url: "https://www.youtube.com/@TimeforGeography", description: "Fieldwork-style GCSE & A-Level geography." },
];

const BUSINESS_ECON: Channel[] = [
  { name: "tutor2u", url: "https://www.youtube.com/@tutor2u", description: "Business, Economics, Politics, Psychology." },
  { name: "EconplusDal", url: "https://www.youtube.com/@EconplusDal", description: "A-Level Economics essay technique." },
];

const PSYCHOLOGY: Channel[] = [
  { name: "Psych Boost", url: "https://www.youtube.com/@PsychBoost", description: "A-Level psychology revision." },
];

const LANGUAGES: Channel[] = [
  { name: "MrBruff Languages", url: "https://www.youtube.com/@mrbruff", description: "MFL exam-style support." },
];

const CHANNELS_BY_SUBJECT: ChannelMap = {
  "Mathematics": COMMON_MATHS,
  "Maths": COMMON_MATHS,
  "Further Mathematics": A_LEVEL_MATHS,
  "Biology": SCIENCE,
  "Chemistry": SCIENCE,
  "Physics": SCIENCE,
  "Combined Science": SCIENCE,
  "Computer Science": COMPSCI,
  "English Language": ENGLISH,
  "English Literature": ENGLISH,
  "History": HISTORY,
  "Geography": GEOGRAPHY,
  "Business": BUSINESS_ECON,
  "Economics": BUSINESS_ECON,
  "Psychology": PSYCHOLOGY,
  "Sociology": PSYCHOLOGY,
  "French": LANGUAGES,
  "Spanish": LANGUAGES,
  "German": LANGUAGES,
};

export function channelsForSubjects(subjects: string[], qualification?: string | null): Channel[] {
  const out: Channel[] = [];
  const seen = new Set<string>();
  for (const s of subjects) {
    let list = CHANNELS_BY_SUBJECT[s] ?? [];
    if ((s === "Mathematics" || s === "Maths") && qualification && qualification.startsWith("A")) {
      list = [...A_LEVEL_MATHS, ...list];
    }
    for (const c of list) {
      if (seen.has(c.url)) continue;
      seen.add(c.url);
      out.push(c);
    }
  }
  return out.slice(0, 9);
}

export const ALL_SUBJECTS = [
  "Mathematics","Further Mathematics","English Language","English Literature","Biology","Chemistry","Physics",
  "Combined Science","Computer Science","Business","Economics","Geography","History","Psychology","Sociology",
  "Media Studies","Religious Studies","Art & Design","Design & Technology","Drama","Music","Physical Education",
  "French","Spanish","German","Latin",
];
