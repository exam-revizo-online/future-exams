export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  kicker: string;
  intro: string;
  updated: string;
  sections: GuideSection[];
}

export const GUIDES: Guide[] = [
  {
    slug: "a-level-results-day",
    title: "A-Level Results Day: what actually happens",
    metaTitle: "A-Level Results Day guide | Revizo",
    metaDescription:
      "A calm, practical guide to A-Level, AS and T-Level results day: timings, what you receive, UCAS Track, Clearing and your options.",
    kicker: "Results Day",
    intro:
      "A-Level, AS and T-Level results are released from 8:00am UK time on the third Thursday of August. Here is exactly how the day runs, so nothing catches you off guard.",
    updated: "2026",
    sections: [
      {
        heading: "The timeline of the day",
        bullets: [
          "From 8:00am, your school or college opens for results collection.",
          "UCAS Track updates your place status earlier in the morning, but it will not show your grades.",
          "If your firm choice is confirmed, you are done, your place is secured.",
          "If you have missed your firm and insurance offers, Clearing opens the same day.",
        ],
      },
      {
        heading: "What you will actually receive",
        paragraphs: [
          "You get a statement of results listing every qualification, the grade awarded and your unique candidate number. Keep it safe, universities and employers may ask for it later.",
          "Component or paper-level marks are usually available from your exams officer on request, which is useful if you are considering a review of marking.",
        ],
      },
      {
        heading: "If your grades are lower than you hoped",
        bullets: [
          "Speak to your subject teacher before you leave, they can see your paper-level marks.",
          "Ask about a review of marking if you are close to a grade boundary.",
          "Explore Clearing, thousands of courses have places every year, including at strong universities.",
          "Consider an autumn resit or a gap year with a stronger application.",
        ],
      },
      {
        heading: "Practical things to bring",
        bullets: [
          "Photo ID and your candidate number.",
          "A charged phone, plus your UCAS ID and Clearing number.",
          "A written shortlist of back-up courses and their phone numbers.",
          "Someone you trust, results day is easier with company.",
        ],
      },
    ],
  },
  {
    slug: "gcse-results-day",
    title: "GCSE Results Day: your complete walkthrough",
    metaTitle: "GCSE Results Day guide | Revizo",
    metaDescription:
      "GCSE results day explained: timings, what the 9-1 grades mean, sixth form and college entry requirements, resits and next steps.",
    kicker: "Results Day",
    intro:
      "GCSE results are released from 8:00am UK time one week after A-Level results. This guide covers what the grades mean, what your college needs and what to do next.",
    updated: "2026",
    sections: [
      {
        heading: "How the 9-1 grades work",
        bullets: [
          "Grade 9 is the very top grade, awarded to fewer students than the old A*.",
          "Grade 4 is a standard pass, grade 5 is a strong pass.",
          "Most sixth forms ask for a mix of grade 4s to 6s, with 6s or 7s for A-Level subjects like Maths and the sciences.",
          "English and Maths at grade 4 or above matter most for post-16 options.",
        ],
      },
      {
        heading: "On the day",
        paragraphs: [
          "Collect your results in person if you can, your teachers are there to help you read them and to sort out any problems immediately.",
          "Confirm your sixth form or college place straight away. If you have narrowly missed a subject requirement, ask whether they will still accept you, departments often have flexibility.",
        ],
      },
      {
        heading: "If you did not get what you needed",
        bullets: [
          "Ask about a review of marking if you are within a mark or two of a boundary.",
          "November resits are available for English Language and Maths.",
          "Look at alternative pathways: BTEC, T-Levels and apprenticeships are real, respected routes.",
          "Talk to a careers adviser before making a final decision, do not decide in the first hour.",
        ],
      },
      {
        heading: "Starting your next step well",
        paragraphs: [
          "Whatever the results, the students who settle fastest are the ones who set a routine early. Pick your subjects, set target grades and log one short revision session a week from the first term.",
        ],
      },
    ],
  },
  {
    slug: "results-day-no-grades",
    title: "Didn't get the grades? Every option explained",
    metaTitle: "Missed your grades? Options after results day | Revizo",
    metaDescription:
      "Missed your target grades? Reviews of marking, Clearing, resits, appeals, apprenticeships and gap years, explained calmly and clearly.",
    kicker: "Results Day",
    intro:
      "Missing your grades is not the end of anything. There are more routes forward than most students realise, and several of them are open on the same day.",
    updated: "2026",
    sections: [
      {
        heading: "Step 1, do not decide anything in the first hour",
        paragraphs: [
          "Results mornings are emotional. Read your statement, take a breath, and only then start making calls. Nothing important expires in sixty minutes.",
        ],
      },
      {
        heading: "Step 2, check how close you were",
        bullets: [
          "Ask your exams officer for paper-level marks.",
          "Compare them to published grade boundaries for your board.",
          "If you are within a couple of marks, request a review of marking, your school submits it for you.",
          "Deadlines are tight, usually within a few weeks, so ask on the day.",
        ],
      },
      {
        heading: "Step 3, your realistic options",
        bullets: [
          "Clearing, for university applicants, with thousands of courses available.",
          "Autumn or November resits, especially for English and Maths.",
          "A different but related course with lower entry requirements.",
          "An apprenticeship, T-Level or BTEC route.",
          "A planned gap year with a stronger application next cycle.",
        ],
      },
      {
        heading: "Step 4, build a better plan than last time",
        paragraphs: [
          "Most missed grades come down to unfamiliar exam-style questions rather than a lack of knowledge. Practice papers under timed conditions are the fastest way to close that gap, plus honest weekly logging of what you actually understand.",
        ],
      },
    ],
  },
  {
    slug: "after-results-day",
    title: "After results day: the first two weeks",
    metaTitle: "What to do after results day | Revizo",
    metaDescription:
      "A two-week action plan for after results day: confirming places, enrolment, resit registration, reading lists and starting the year strong.",
    kicker: "Results Day",
    intro:
      "The fortnight after results day sets up your whole year. Here is a simple checklist so nothing important slips.",
    updated: "2026",
    sections: [
      {
        heading: "Week one",
        bullets: [
          "Confirm and accept your place in writing.",
          "Complete enrolment forms and bursary or free-transport applications.",
          "Register for any resits with your exams officer.",
          "Order your statement of results copies if you need them.",
        ],
      },
      {
        heading: "Week two",
        bullets: [
          "Get the specification for every subject you are taking.",
          "Set a target grade per subject and write it down.",
          "Block two fixed revision slots into your week, small and repeatable beats heroic.",
          "Do one past or practice paper per subject to see where you actually stand.",
        ],
      },
      {
        heading: "Why an early baseline helps",
        paragraphs: [
          "Sitting one paper in the first fortnight, before you have revised anything, gives you an honest starting point. Everything after that is measurable progress instead of guesswork.",
        ],
      },
    ],
  },
  {
    slug: "back-to-school",
    title: "Back to school: build a revision routine that lasts",
    metaTitle: "Back to school revision plan | Revizo",
    metaDescription:
      "A back to school guide for GCSE and A-Level students: set targets, build a weekly routine, use past and practice papers, and track real progress.",
    kicker: "Back to School",
    intro:
      "The start of term is the cheapest time to get organised. Twenty minutes of setup now saves weeks of panic in May.",
    updated: "2026",
    sections: [
      {
        heading: "1, set your subjects and targets",
        paragraphs: [
          "Write down every subject, your exam board and a realistic target grade. Targets you can say out loud are the ones you revise for.",
        ],
      },
      {
        heading: "2, build a small weekly routine",
        bullets: [
          "Two fixed 30-minute sessions beat one heroic Sunday.",
          "Rotate subjects so nothing is left untouched for more than two weeks.",
          "Always finish a session by writing down one thing you still do not understand.",
        ],
      },
      {
        heading: "3, use exam-style questions early",
        paragraphs: [
          "Reading notes feels productive but rarely moves grades. Answering exam-style questions under time pressure does. Start with one paper per subject this term, not in the final month.",
        ],
      },
      {
        heading: "4, track progress honestly",
        paragraphs: [
          "Log each session with a confidence score and your score on any questions you attempted. Over a term this becomes a clear map of which topics are safe and which need work, which is exactly what a good revision plan is built on.",
        ],
      },
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
