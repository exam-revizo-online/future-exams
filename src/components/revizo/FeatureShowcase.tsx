import { Bot, FileText, Layers, Trophy, Sparkles, LayoutDashboard, ClipboardCheck } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Reveal } from "@/components/revizo/Reveal";
import { AtlasIcon } from "@/components/atlas/AtlasIcon";

type Row = {
  eyebrow: string;
  title: string;
  desc: string;
  cta?: { label: string; to: string };
  visual: React.ReactNode;
  icon: React.ElementType;
};

const AtlasPreview = () => (
  <div className="glass rounded-2xl p-5 space-y-3">
    <div className="flex items-center gap-2">
      <div className="h-9 w-9 rounded-2xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] flex items-center justify-center">
        <AtlasIcon size={20} />
      </div>
      <div>
        <div className="text-sm font-semibold">Atlas</div>
        <div className="text-[10px] text-muted-foreground">Your revision assistant</div>
      </div>
    </div>
    <div className="glass-strong rounded-xl p-3 text-sm">Can you explain osmosis in one paragraph?</div>
    <div className="glass rounded-xl p-3 text-sm text-muted-foreground">
      Osmosis is the movement of water molecules from a dilute solution to a more concentrated one across a partially permeable membrane…
    </div>
    <div className="flex gap-2 text-[11px]">
      <span className="rounded-full glass-strong px-2 py-1">Quiz me</span>
      <span className="rounded-full glass-strong px-2 py-1">Simpler</span>
      <span className="rounded-full glass-strong px-2 py-1">Exam-style</span>
    </div>
  </div>
);

const ExamPracticePreview = () => (
  <div className="glass rounded-2xl p-5 space-y-3">
    <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-widest">
      <span>AQA · GCSE · Biology</span>
      <span className="text-warning">[4 marks]</span>
    </div>
    <div className="text-sm font-medium leading-relaxed">
      Explain how the structure of the alveoli is adapted for efficient gas exchange.
    </div>
    <div className="glass-strong rounded-xl p-3 min-h-[80px] text-sm text-muted-foreground">
      Type your answer here…
    </div>
    <div className="flex justify-end">
      <span className="rounded-lg bg-brand-gradient px-3 py-1.5 text-xs font-medium text-primary-foreground">
        Submit for feedback
      </span>
    </div>
  </div>
);

const FlashcardsPreview = () => (
  <div className="relative h-[240px]">
    <div className="absolute inset-x-8 top-6 glass-strong rounded-2xl p-5 rotate-[-4deg] shadow-lg">
      <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Physics · Unit 2</div>
      <div className="mt-2 font-semibold">Newton's Second Law</div>
    </div>
    <div className="absolute inset-x-4 top-12 glass-strong rounded-2xl p-5 rotate-[2deg] shadow-lg">
      <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Physics · Unit 2</div>
      <div className="mt-2 font-semibold">Wave Equation</div>
    </div>
    <div className="absolute inset-x-0 top-20 glass rounded-2xl p-6 shadow-xl glow-soft">
      <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Physics · Unit 2</div>
      <div className="mt-2 text-lg font-semibold">Define kinetic energy</div>
      <div className="mt-3 text-sm text-muted-foreground">Tap to reveal answer</div>
      <div className="mt-4 flex justify-between text-xs text-muted-foreground">
        <span>3 / 24</span>
        <span>85% recall</span>
      </div>
    </div>
  </div>
);

const StreakRankPreview = () => (
  <div className="glass rounded-2xl p-5 space-y-4">
    <div className="flex items-center justify-between">
      <div>
        <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Current streak</div>
        <div className="text-3xl font-semibold text-gradient">142 days</div>
      </div>
      <div className="text-right">
        <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Rank</div>
        <div className="text-sm font-semibold">Elite Reviser</div>
      </div>
    </div>
    <div>
      <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
        <span>142 / 200 to Master Student</span>
        <span>71%</span>
      </div>
      <div className="h-2 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full w-[71%] bg-brand-gradient" />
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
      <div className="glass-strong rounded-lg p-2"><div className="font-semibold">3,240</div><div className="text-muted-foreground">XP</div></div>
      <div className="glass-strong rounded-lg p-2"><div className="font-semibold">#12</div><div className="text-muted-foreground">Weekly</div></div>
      <div className="glass-strong rounded-lg p-2"><div className="font-semibold">Gold</div><div className="text-muted-foreground">League</div></div>
    </div>
  </div>
);

const PredictedPreview = () => (
  <div className="grid grid-cols-2 gap-3">
    {[
      { s: "Maths", b: "Edexcel", p: "£4.99" },
      { s: "Biology", b: "AQA", p: "£4.99" },
      { s: "Chemistry", b: "OCR", p: "£4.99" },
      { s: "Physics", b: "AQA", p: "£4.99" },
    ].map((c) => (
      <div key={c.s} className="glass rounded-xl p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-[10px] text-warning">
          <Sparkles className="h-3 w-3" /> PRACTICE PAPERS 2026
        </div>
        <div className="font-semibold text-sm">A-Level {c.s}</div>
        <div className="text-[10px] text-muted-foreground">{c.b} · Paper 1</div>
        <div className="flex items-center justify-between pt-2">
          <span className="text-sm font-semibold">{c.p}</span>
          <span className="rounded-full glass-strong px-2 py-0.5 text-[9px]">Unlock</span>
        </div>
      </div>
    ))}
  </div>
);

const PastPapersPreview = () => (
  <div className="glass rounded-2xl p-5 space-y-3">
    <div className="flex gap-2 text-[11px]">
      <span className="rounded-full bg-brand-gradient px-2.5 py-1 text-primary-foreground">AQA</span>
      <span className="rounded-full glass-strong px-2.5 py-1">Edexcel</span>
      <span className="rounded-full glass-strong px-2.5 py-1">OCR</span>
      <span className="rounded-full glass-strong px-2.5 py-1">WJEC</span>
    </div>
    {[
      { y: "June 2024", s: "GCSE Biology Paper 1" },
      { y: "November 2023", s: "GCSE Biology Paper 2" },
      { y: "June 2023", s: "GCSE Biology Paper 1" },
    ].map((p) => (
      <div key={p.y + p.s} className="glass-strong rounded-lg p-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium">{p.s}</div>
          <div className="text-[11px] text-muted-foreground">{p.y}</div>
        </div>
        <div className="flex gap-1.5 text-[10px]">
          <span className="rounded glass px-2 py-1">Paper</span>
          <span className="rounded glass px-2 py-1">MS</span>
        </div>
      </div>
    ))}
  </div>
);

const DashboardPreview = () => (
  <div className="glass rounded-2xl p-5 space-y-3">
    <div className="grid grid-cols-3 gap-2 text-center text-xs">
      <div className="glass-strong rounded-lg p-3"><div className="text-lg font-semibold text-gradient">68%</div><div className="text-[10px] text-muted-foreground">Progress</div></div>
      <div className="glass-strong rounded-lg p-3"><div className="text-lg font-semibold text-gradient">27</div><div className="text-[10px] text-muted-foreground">Streak</div></div>
      <div className="glass-strong rounded-lg p-3"><div className="text-lg font-semibold text-gradient">12</div><div className="text-[10px] text-muted-foreground">Days left</div></div>
    </div>
    <div className="glass-strong rounded-lg p-3">
      <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Next up</div>
      <div className="text-sm font-medium mt-1">Biology · Photosynthesis flashcards</div>
    </div>
    <div className="glass-strong rounded-lg p-3">
      <div className="text-[10px] text-muted-foreground uppercase tracking-widest">Purchased</div>
      <div className="text-sm font-medium mt-1">Practice Maths Paper 1 · 2026</div>
    </div>
  </div>
);

const ROWS: Row[] = [
  { eyebrow: "AI STUDY ASSISTANT", title: "Meet Atlas, your revision assistant.", desc: "Ask any topic in plain English. Atlas explains it, quizzes you, and helps you write proper exam-style answers.", icon: Bot, visual: <AtlasPreview /> },
  { eyebrow: "EXAM PRACTICE", title: "Practise real exam-style questions.", desc: "Every question is tagged with subject, exam board and marks. Submit an answer and get structured feedback.", icon: ClipboardCheck, visual: <ExamPracticePreview /> },
  { eyebrow: "FLASHCARDS", title: "Flashcards that actually stick.", desc: "Tap to reveal, mark what you know, and let Revizo bring back weak topics until they're locked in.", icon: Layers, visual: <FlashcardsPreview /> },
  { eyebrow: "STREAKS & RANKS", title: "Show up daily. Watch it stack up.", desc: "Build a streak up to 365 days, earn XP, climb ranks from Starter to Revizo Legend, and see your weekly league position.", icon: Trophy, visual: <StreakRankPreview />, cta: { label: "See streak system", to: "/dashboard" } },
  { eyebrow: "PRACTICE PAPERS", title: "AI-practice papers for 2026.", desc: "Revizo-written practice papers in official exam board style. Secure unlock after purchase. Non-refundable.", icon: Sparkles, visual: <PredictedPreview />, cta: { label: "View practice papers", to: "/predicted" } },
  { eyebrow: "PAST PAPERS", title: "Every official past paper, one search.", desc: "Filter by qualification, subject and exam board. Question papers, mark schemes and examiner reports where available.", icon: FileText, visual: <PastPapersPreview />, cta: { label: "Browse past papers", to: "/past-papers" } },
  { eyebrow: "DASHBOARD", title: "Your revision, at a glance.", desc: "Progress by subject, upcoming exams, streaks, recommended tutors and every practice paper you've unlocked.", icon: LayoutDashboard, visual: <DashboardPreview />, cta: { label: "Open dashboard", to: "/dashboard" } },
];

type ShowcaseKind = "all" | "ai-tools" | "progress";

const AI_TOOL_TITLES = new Set([
  "Meet Atlas, your revision assistant.",
  "Practise real exam-style questions.",
  "Flashcards that actually stick.",
]);
const PROGRESS_TITLES = new Set([
  "Show up daily. Watch it stack up.",
  "Your revision, at a glance.",
]);

const SECTION_META: Record<ShowcaseKind, { eyebrow: string; title: string; blurb: string }> = {
  all: {
    eyebrow: "The toolkit",
    title: "One app. Every revision tool you actually need.",
    blurb: "Built around the real UK exam calendar, from first flashcard to results day.",
  },
  "ai-tools": {
    eyebrow: "AI revision tools",
    title: "Study help that meets you where you are.",
    blurb: "Explain a topic, generate exam-style questions, drill flashcards until they stick. Free to use.",
  },
  progress: {
    eyebrow: "Progress features",
    title: "See the effort. Feel the momentum.",
    blurb: "Streaks, ranks and a dashboard built to keep you coming back to the work that matters.",
  },
};

export function FeatureShowcase({ kind = "all" }: { kind?: ShowcaseKind } = {}) {
  const rows =
    kind === "ai-tools"
      ? ROWS.filter((r) => AI_TOOL_TITLES.has(r.title))
      : kind === "progress"
      ? ROWS.filter((r) => PROGRESS_TITLES.has(r.title))
      : ROWS;
  const meta = SECTION_META[kind];

  return (
    <section className="relative container-x section-y space-y-16 md:space-y-24">
      <div className="max-w-2xl">
        <div className="text-label">{meta.eyebrow}</div>
        <h2 className="mt-3 text-h1 font-semibold">
          {meta.title.split(" ").slice(0, -2).join(" ")}{" "}
          <span className="font-serif italic text-gradient">
            {meta.title.split(" ").slice(-2).join(" ")}
          </span>
        </h2>
        <p className="mt-4 text-body-lg text-muted-foreground max-w-xl">{meta.blurb}</p>
      </div>

      {rows.map((row, i) => {
        const Icon = row.icon;
        const reverse = i % 2 === 1;
        return (
          <Reveal key={row.title} delay={80}><div className={`grid lg:grid-cols-2 gap-8 lg:gap-16 items-center ${reverse ? "lg:[&>div:first-child]:order-2" : ""}`}>
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/50 px-3 py-1 text-[11px] tracking-widest text-muted-foreground uppercase">
                <Icon className="h-3.5 w-3.5 text-primary" /> {row.eyebrow}
              </div>
              <h3 className="mt-4 text-h2 font-semibold">{row.title}</h3>
              <p className="mt-3 text-body-lg text-muted-foreground max-w-lg">{row.desc}</p>
              {row.cta && (
                <Link to={row.cta.to} className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary story-link">
                  {row.cta.label} →
                </Link>
              )}
            </div>
            <div className="relative">
              <div className="absolute -inset-6 rounded-[2rem] bg-brand-gradient opacity-10 blur-3xl -z-10" />
              {row.visual}
            </div>
          </div></Reveal>
        );
      })}
    </section>
  );
}

