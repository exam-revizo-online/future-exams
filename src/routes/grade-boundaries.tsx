import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { BOUNDARY_SETS, findGrade, type BoundarySet } from "@/lib/grade-boundaries-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles, Target, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/grade-boundaries")({
  head: () => ({
    meta: [
      { title: "Grade Boundaries Estimator — Revizo" },
      { name: "description", content: "Estimate your GCSE & A-Level grade from your raw mark using recent UK exam board boundaries — AQA, Edexcel, OCR, WJEC, Eduqas & CCEA — Foundation and Higher tiers." },
      { property: "og:title", content: "Grade Boundaries Estimator — Revizo" },
      { property: "og:description", content: "Estimate your UK exam grade from your raw mark using recent grade boundaries." },
      { property: "og:url", content: "https://examrevizo.online/grade-boundaries" },
    ],
    links: [{ rel: "canonical", href: "https://examrevizo.online/grade-boundaries" }],
  }),
  component: GradeBoundariesPage,
});

function GradeBoundariesPage() {
  const qualifications = ["GCSE", "A-Level"] as const;
  const [qualification, setQualification] = useState<(typeof qualifications)[number]>("GCSE");

  const boards = useMemo(
    () => Array.from(new Set(BOUNDARY_SETS.filter((s) => s.qualification === qualification).map((s) => s.examBoard))),
    [qualification],
  );
  const [board, setBoard] = useState<string>(boards[0] ?? "AQA");

  const subjects = useMemo(
    () =>
      Array.from(
        new Set(
          BOUNDARY_SETS.filter((s) => s.qualification === qualification && s.examBoard === board).map((s) => s.subject),
        ),
      ),
    [qualification, board],
  );
  const [subject, setSubject] = useState<string>(subjects[0] ?? "");

  const availableTiers = useMemo(() => {
    const tiers = Array.from(
      new Set(
        BOUNDARY_SETS.filter(
          (s) => s.qualification === qualification && s.examBoard === board && s.subject === subject,
        ).map((s) => s.tier ?? "None"),
      ),
    );
    return tiers;
  }, [qualification, board, subject]);
  const [tier, setTier] = useState<"Foundation" | "Higher" | "None">(availableTiers[0] as any ?? "None");

  const papers = useMemo(
    () =>
      BOUNDARY_SETS.filter(
        (s) =>
          s.qualification === qualification &&
          s.examBoard === board &&
          s.subject === subject &&
          ((s.tier ?? "None") === tier),
      ),
    [qualification, board, subject, tier],
  );
  const [paperId, setPaperId] = useState<string>(papers[0]?.id ?? "");
  const set: BoundarySet | undefined = papers.find((p) => p.id === paperId) ?? papers[0];

  const [mark, setMark] = useState<string>("");
  const numericMark = Number(mark);
  const result = set && mark !== "" && !Number.isNaN(numericMark) ? findGrade(set, numericMark) : null;
  const pct = set && mark !== "" && !Number.isNaN(numericMark) ? Math.round((numericMark / set.totalMarks) * 100) : null;

  // Cascade selections when parent changes
  const onQualChange = (q: typeof qualification) => {
    setQualification(q);
    const nextBoards = Array.from(new Set(BOUNDARY_SETS.filter((s) => s.qualification === q).map((s) => s.examBoard)));
    const nextBoard = nextBoards[0] ?? "AQA";
    setBoard(nextBoard);
    const nextSubjects = Array.from(
      new Set(BOUNDARY_SETS.filter((s) => s.qualification === q && s.examBoard === nextBoard).map((s) => s.subject)),
    );
    const nextSubject = nextSubjects[0] ?? "";
    setSubject(nextSubject);
    const nextTiers = Array.from(new Set(
      BOUNDARY_SETS.filter((s) => s.qualification === q && s.examBoard === nextBoard && s.subject === nextSubject).map((s) => s.tier ?? "None"),
    ));
    const nextTier = (nextTiers[0] as any) ?? "None";
    setTier(nextTier);
    const nextPaper = BOUNDARY_SETS.find(
      (s) => s.qualification === q && s.examBoard === nextBoard && s.subject === nextSubject && (s.tier ?? "None") === nextTier,
    );
    setPaperId(nextPaper?.id ?? "");
  };

  const onBoardChange = (b: string) => {
    setBoard(b);
    const nextSubjects = Array.from(
      new Set(BOUNDARY_SETS.filter((s) => s.qualification === qualification && s.examBoard === b).map((s) => s.subject)),
    );
    const nextSubject = nextSubjects[0] ?? "";
    setSubject(nextSubject);
    const nextTiers = Array.from(new Set(
      BOUNDARY_SETS.filter((s) => s.qualification === qualification && s.examBoard === b && s.subject === nextSubject).map((s) => s.tier ?? "None"),
    ));
    const nextTier = (nextTiers[0] as any) ?? "None";
    setTier(nextTier);
    const nextPaper = BOUNDARY_SETS.find(
      (s) => s.qualification === qualification && s.examBoard === b && s.subject === nextSubject && (s.tier ?? "None") === nextTier,
    );
    setPaperId(nextPaper?.id ?? "");
  };

  const onSubjectChange = (s: string) => {
    setSubject(s);
    const nextTiers = Array.from(new Set(
      BOUNDARY_SETS.filter((p) => p.qualification === qualification && p.examBoard === board && p.subject === s).map((p) => p.tier ?? "None"),
    ));
    const nextTier = (nextTiers[0] as any) ?? "None";
    setTier(nextTier);
    const nextPaper = BOUNDARY_SETS.find(
      (p) => p.qualification === qualification && p.examBoard === board && p.subject === s && (p.tier ?? "None") === nextTier,
    );
    setPaperId(nextPaper?.id ?? "");
  };

  const onTierChange = (t: "Foundation" | "Higher" | "None") => {
    setTier(t);
    const nextPaper = BOUNDARY_SETS.find(
      (p) => p.qualification === qualification && p.examBoard === board && p.subject === subject && (p.tier ?? "None") === t,
    );
    setPaperId(nextPaper?.id ?? "");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 pt-28 pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground mb-4">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Powered by recent published boundaries
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Grade Boundaries Estimator</h1>
            <p className="mt-3 text-muted-foreground max-w-2xl mx-auto">
              Pick your exam, type the raw mark, see your estimated grade and how far you are from the next one.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Selectors */}
            <Card className="p-6 glass">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" /> Your paper
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Qualification</label>
                  <div className="flex gap-2">
                    {qualifications.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onQualChange(q)}
                        className={`flex-1 px-3 py-2 text-sm rounded-lg border transition-all ${
                          qualification === q
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Exam board</label>
                  <Select value={board} onValueChange={onBoardChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {boards.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Subject</label>
                  <Select value={subject} onValueChange={onSubjectChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {availableTiers.length > 1 && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Tier</label>
                    <div className="flex gap-2">
                      {availableTiers.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => onTierChange(t as any)}
                          className={`flex-1 px-3 py-2 text-sm rounded-lg border transition-all ${
                            tier === t
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border hover:border-primary/50"
                          }`}
                        >
                          {t === "None" ? "Untiered" : t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}



                <div>
                  <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">Paper</label>
                  <Select value={paperId} onValueChange={setPaperId}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {papers.map((p) => <SelectItem key={p.id} value={p.id}>{p.paperLabel}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {set && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-muted-foreground mb-1.5 block">
                      Your raw mark / {set.totalMarks}
                    </label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={set.totalMarks}
                      value={mark}
                      onChange={(e) => setMark(e.target.value)}
                      placeholder={`0 – ${set.totalMarks}`}
                      className="text-lg"
                    />
                  </div>
                )}

                <Button variant="outline" className="w-full" onClick={() => setMark("")}>Reset</Button>
              </div>
            </Card>

            {/* Result */}
            <Card className="p-6 glass relative overflow-hidden">
              <h2 className="font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Estimated grade
              </h2>

              {result && set ? (
                <div className="animate-in fade-in zoom-in-95 duration-500">
                  <div className="text-center py-6">
                    <div className="text-7xl font-bold bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent">
                      {result.grade}
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {numericMark} / {set.totalMarks} ({pct}%)
                    </p>
                  </div>

                  {result.nextGrade && result.marksToNext !== undefined && result.marksToNext > 0 && (
                    <div className="rounded-lg border border-border p-3 text-sm text-center">
                      <span className="font-medium">{result.marksToNext}</span> more marks for grade{" "}
                      <span className="font-medium">{result.nextGrade}</span>
                    </div>
                  )}

                  <div className="mt-6">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">All thresholds</p>
                    <div className="space-y-1">
                      {set.thresholds.map((t) => {
                        const hit = numericMark >= t.minMark;
                        return (
                          <div
                            key={String(t.grade)}
                            className={`flex justify-between text-sm px-3 py-1.5 rounded-md ${
                              String(t.grade) === result.grade
                                ? "bg-primary/10 border border-primary/40"
                                : hit
                                ? "bg-muted/50"
                                : "opacity-60"
                            }`}
                          >
                            <span className="font-medium">{t.grade}</span>
                            <span className="text-muted-foreground">{t.minMark} marks</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {set.notes && <p className="mt-4 text-xs text-muted-foreground">{set.notes}</p>}
                  {set.series && (
                    <p className="mt-2 text-xs text-muted-foreground">Based on {set.series} boundaries.</p>
                  )}
                </div>
              ) : (
                <div className="text-center py-16 text-muted-foreground text-sm">
                  Enter your raw mark to see your estimated grade.
                </div>
              )}
            </Card>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-8 max-w-2xl mx-auto">
            Estimates only. Grade boundaries shift each series — for confirmed results always check your exam board's
            official boundary document.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
