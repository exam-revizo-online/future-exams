import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useProfile } from "@/hooks/use-profile";
import { useServerFn } from "@tanstack/react-start";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MathText } from "@/components/revizo/MathText";
import { Sparkles, RotateCw, ChevronLeft, ChevronRight, Save, Trash2, Shuffle, Loader2, Lightbulb, Timer, Check } from "lucide-react";
import { generateFlashcards, type GeneratedCard } from "@/lib/flashcards.functions";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/flashcards")({
  head: () => ({
    meta: [
      { title: "AI Flashcard Generator, Revizo" },
      { name: "description", content: "Generate exam-ready flashcards for any GCSE, A-Level, BTEC or T-Level topic with Revizo's AI. Study, save and revise." },
      { property: "og:title", content: "AI Flashcard Generator, Revizo" },
      { property: "og:description", content: "Generate exam-ready flashcards for any UK exam topic with Revizo's AI." },
      { property: "og:url", content: "https://examrevizo.online/flashcards" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/flashcards" }],
  }),
  component: FlashcardsPage,
});

type SavedDeck = {
  id: string;
  title: string;
  qualification: string;
  examBoard?: string;
  difficulty: string;
  cards: GeneratedCard[];
  createdAt: number;
};

const STORAGE_KEY = "revizo:flashcard-decks:v1";

function loadDecks(): SavedDeck[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function saveDecks(decks: SavedDeck[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
}

function FlashcardsPage() {
  const generate = useServerFn(generateFlashcards);
  const { user, loading: authLoading } = useAuth();
  const { profile } = useProfile();
  useRecordActivity("flashcards");


  const [topic, setTopic] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [qualification, setQualification] = useState<"GCSE" | "A-Level" | "BTEC" | "T-Level" | "Other">("GCSE");
  const [examBoard, setExamBoard] = useState("AQA");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [loading, setLoading] = useState(false);

  const [cards, setCards] = useState<GeneratedCard[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [timerSec, setTimerSec] = useState(10);
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showKnown, setShowKnown] = useState(false);


  const [decks, setDecks] = useState<SavedDeck[]>([]);

  useEffect(() => { setDecks(loadDecks()); }, []);

  useEffect(() => {
    const firstSubject = profile?.subjects?.[0];
    if (!firstSubject || selectedSubject) return;
    setSelectedSubject(firstSubject);
    setTopic((current) => current.trim() ? current : `${firstSubject} key topics`);
  }, [profile?.subjects, selectedSubject]);

  useEffect(() => {
    if (profile?.qualification && ["GCSE", "A-Level", "BTEC", "T-Level"].includes(profile.qualification)) {
      setQualification(profile.qualification as "GCSE" | "A-Level" | "BTEC" | "T-Level");
    }
    if (profile?.exam_board) setExamBoard(profile.exam_board);
  }, [profile?.qualification, profile?.exam_board]);

  const chooseSubject = (subject: string) => {
    setSelectedSubject(subject);
    setTopic(`${subject} key topics`);
  };

  // Auto-flip when the timer hits zero
  useEffect(() => {
    if (!timerActive) return;
    if (timeLeft <= 0) {
      setTimerActive(false);
      setFlipped((f) => !f);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timerActive, timeLeft]);

  const startTimer = () => { setTimeLeft(timerSec); setTimerActive(true); };
  const stopTimer = () => { setTimerActive(false); setTimeLeft(0); };

  const onGenerate = async () => {
    if (!user) { toast.error("Please sign in to generate flashcards"); return; }
    if (!topic.trim()) { toast.error("Enter a topic first"); return; }
    setLoading(true);
    try {
      const res = await generate({ data: { topic: topic.trim(), subject: selectedSubject || undefined, qualification, examBoard, count, difficulty } });
      setCards(res.cards);
      setIndex(0); setFlipped(false); setShowHint(false);
      toast.success(`Generated ${res.cards.length} flashcards`);
    } catch (e: any) {
      toast.error(e?.message || "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const next = () => { stopTimer(); setFlipped(false); setShowHint(false); setIndex((i) => (i + 1) % cards.length); };
  const prev = () => { stopTimer(); setFlipped(false); setShowHint(false); setIndex((i) => (i - 1 + cards.length) % cards.length); };

  const markKnown = () => {
    stopTimer();
    setShowKnown(true);
    window.setTimeout(() => setShowKnown(false), 1200);
    if (cards.length > 1) window.setTimeout(next, 500);
  };

  const shuffle = () => {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled); setIndex(0); setFlipped(false); setShowHint(false);
  };

  const onSave = () => {
    if (cards.length === 0) return;
    const deck: SavedDeck = {
      id: crypto.randomUUID(),
      title: topic.trim() || "Untitled deck",
      qualification, examBoard, difficulty,
      cards, createdAt: Date.now(),
    };
    const next = [deck, ...decks].slice(0, 50);
    setDecks(next); saveDecks(next);
    toast.success("Deck saved to your device");
  };

  const onLoad = (d: SavedDeck) => {
    setCards(d.cards); setIndex(0); setFlipped(false); setShowHint(false);
    setTopic(d.title); setQualification(d.qualification as any); setExamBoard(d.examBoard || "");
    setDifficulty(d.difficulty as any);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const onDelete = (id: string) => {
    const next = decks.filter((d) => d.id !== id);
    setDecks(next); saveDecks(next);
  };

  const card = cards[index];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 pt-28 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground mb-4">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Powered by Revizo AI
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Flashcard Generator</h1>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Generate exam-style questions and answers from your own subjects, or type any topic. Flip, shuffle, save and revise.
            </p>
          </div>

          <div className="grid lg:grid-cols-[1fr,1.3fr] gap-6">
            {/* Generator panel */}
            <Card className="p-6 glass h-fit">
              <h2 className="font-semibold mb-4">Create a deck</h2>
              <div className="space-y-4">
                {user && (profile?.subjects?.length ?? 0) > 0 && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">My subjects</label>
                    <div className="flex flex-wrap gap-2">
                      {profile?.subjects?.map((subject) => (
                        <Button
                          key={subject}
                          type="button"
                          size="sm"
                          variant={selectedSubject === subject ? "default" : "outline"}
                          onClick={() => chooseSubject(subject)}
                          aria-pressed={selectedSubject === subject}
                        >
                          {subject}
                        </Button>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Pick a subject, then narrow the topic if you want to focus on one unit.</p>
                  </div>
                )}
                <div>
                  <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Topic</label>
                  <Input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Photosynthesis, Macbeth Act 1, Trigonometry"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Qualification</label>
                    <Select value={qualification} onValueChange={(v) => setQualification(v as any)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["GCSE", "A-Level", "BTEC", "T-Level", "Other"].map((q) => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Exam board</label>
                    <Select value={examBoard} onValueChange={setExamBoard}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["AQA", "Edexcel", "OCR", "WJEC", "CCEA", "Other"].map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Cards: {count}</label>
                    <input type="range" min={3} max={20} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full" />
                  </div>
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Difficulty</label>
                    <Select value={difficulty} onValueChange={(v) => setDifficulty(v as any)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["Easy", "Medium", "Hard"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {!authLoading && !user ? (
                  <Button asChild className="w-full">
                    <Link to="/sign-in/$" params={{ _splat: "" }}>Sign in to generate flashcards</Link>
                  </Button>
                ) : (
                  <Button onClick={onGenerate} disabled={loading} className="w-full">
                    {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating…</> : <><Sparkles className="w-4 h-4 mr-2" /> Generate flashcards</>}
                  </Button>
                )}
              </div>
            </Card>

            {/* Study panel */}
            <Card className="p-6 glass min-h-[420px] flex flex-col">
              {cards.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center text-muted-foreground text-sm">
                  Your flashcards will appear here. Enter a topic and hit generate.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs text-muted-foreground">Card {index + 1} of {cards.length}</p>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={shuffle} aria-label="Shuffle cards"><Shuffle className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={onSave} aria-label="Save deck"><Save className="w-4 h-4" /></Button>
                    </div>
                  </div>

                  <div
                    onClick={() => { stopTimer(); setFlipped((f) => !f); }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); stopTimer(); setFlipped((f) => !f); } }}
                    className="flip-card relative flex-1 cursor-pointer select-none min-h-[240px] sm:min-h-[260px] transition-transform duration-300 hover:-translate-y-1.5 hover:drop-shadow-[0_28px_60px_oklch(0.6_0.24_272/0.35)]"
                  >
                    <div className={`flip-card-inner ${flipped ? "is-flipped" : ""} min-h-[240px] sm:min-h-[260px]`}>
                      <div className="flip-card-face rounded-2xl border border-border bg-gradient-to-br from-card to-card/60 p-5 sm:p-8 shadow-md">
                        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-[10px] sm:text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                          <RotateCw className="w-3 h-3" /> Tap to flip
                        </div>
                        <div className="text-center max-w-prose">
                          <p className="text-xl sm:text-2xl font-semibold leading-snug"><MathText>{card.front}</MathText></p>
                          {card?.hint && showHint && (
                            <p className="mt-4 text-sm text-muted-foreground italic">💡 <MathText>{card.hint}</MathText></p>
                          )}
                        </div>
                      </div>
                      <div className="flip-card-face flip-card-back rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-card p-5 sm:p-8 shadow-md">
                        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-[10px] sm:text-xs uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                          <RotateCw className="w-3 h-3" /> Tap to flip
                        </div>
                        <div className="text-center max-w-prose">
                          <p className="text-base sm:text-lg leading-snug"><MathText>{card.back}</MathText></p>
                        </div>
                      </div>
                    </div>

                    {showKnown && (
                      <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
                        <span className="animate-check-pop grid h-20 w-20 place-items-center rounded-full bg-success/20 border border-success/40 text-success backdrop-blur-sm">
                          <Check className="h-10 w-10" strokeWidth={3} />
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 justify-between">
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="min-h-10" onClick={prev} disabled={cards.length < 2}>
                        <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                      </Button>
                      <Button variant="outline" size="sm" className="min-h-10" onClick={next} disabled={cards.length < 2}>
                        Next <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-h-10 text-success hover:text-success"
                        onClick={markKnown}
                      >
                        <Check className="w-4 h-4 mr-1" /> Known
                      </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!flipped && card?.hint && (
                        <Button variant="ghost" size="sm" className="min-h-10" onClick={() => setShowHint((s) => !s)}>
                          <Lightbulb className="w-4 h-4 mr-1" /> {showHint ? "Hide hint" : "Hint"}
                        </Button>
                      )}
                      <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 backdrop-blur-xl px-2.5 py-1 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.4)]">
                        <Timer className="w-3.5 h-3.5 text-muted-foreground" />
                        <Select value={String(timerSec)} onValueChange={(v) => setTimerSec(Number(v))} disabled={timerActive}>
                          <SelectTrigger className="h-6 w-auto border-0 bg-transparent shadow-none px-1 py-0 text-xs hover:bg-transparent hover:border-0 hover:shadow-none data-[state=open]:bg-transparent data-[state=open]:border-0 data-[state=open]:shadow-none focus:ring-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[5, 10, 15, 20, 30, 45, 60].map((s) => <SelectItem key={s} value={String(s)}>{s}s</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      {timerActive ? (
                        <Button variant="outline" size="sm" className="min-h-10" onClick={stopTimer}>
                          Stop ({timeLeft}s)
                        </Button>
                      ) : (
                        <Button size="sm" className="min-h-10" onClick={startTimer}>
                          Start timer
                        </Button>
                      )}
                    </div>
                  </div>

                </>
              )}
            </Card>
          </div>

          {/* Saved decks */}
          {decks.length > 0 && (
            <div className="mt-12">
              <h2 className="text-xl font-semibold mb-4">Your saved decks</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {decks.map((d) => (
                  <Card key={d.id} className="p-4 glass flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium line-clamp-1">{d.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {d.qualification}{d.examBoard ? ` • ${d.examBoard}` : ""} • {d.cards.length} cards • {d.difficulty}
                        </p>
                      </div>
                      <button onClick={() => onDelete(d.id)} className="text-muted-foreground hover:text-destructive transition">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => onLoad(d)}>Study deck</Button>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
