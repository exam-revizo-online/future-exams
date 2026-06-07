import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { qualifications, examBoards } from "@/lib/exam-data";
import { ALL_SUBJECTS } from "@/lib/channels";
import { completeOnboarding } from "@/lib/profile.functions";

const CLERK_TEMPLATE = "supabase";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Set up your account — Revizo" }] }),
  component: OnboardingPage,
});

const YEAR_GROUPS = ["Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "University", "Other"];
const PRIMARY_USE = ["Past papers", "Predicted papers", "Countdowns", "Revision help"];
const FREQUENCY = ["Every day", "A few times a week", "Once a week", "Closer to exams"];
const REASONS = ["Recommendation from a friend", "Social media", "Search engine", "School / college", "Other"];

function Section({ step, total, title, subtitle, children }: { step: number; total: number; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="glass-strong rounded-3xl p-6 md:p-8">
      <div className="text-xs text-muted-foreground">Step {step} of {total}</div>
      <h2 className="text-xl md:text-2xl font-semibold mt-1">{title}</h2>
      <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
      <div className="mt-6 space-y-4">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
        active ? "bg-brand-gradient text-primary-foreground border-transparent" : "glass border-border/60 hover:bg-secondary/60"
      }`}
    >{children}</button>
  );
}

function OnboardingPage() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const submit = useServerFn(completeOnboarding);

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [tokenReady, setTokenReady] = useState(false);

  const logTokenDiagnostics = (label: string, token: string | null | undefined) => {
    let issuer: string | undefined;
    try {
      if (token) {
        issuer = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).iss;
      }
    } catch {
      issuer = undefined;
    }
    console.debug(label, {
      isLoaded,
      isSignedIn,
      template: CLERK_TEMPLATE,
      tokenExists: token ? "yes" : "no",
      issuer,
    });
  };

  // Wait for Clerk; if not signed in, send to sign-in with redirect back.
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      navigate({ to: "/sign-in", search: { redirect_url: "/onboarding" } as never });
    }
  }, [isLoaded, isSignedIn, navigate]);

  // Pre-fetch Clerk's Supabase JWT and bridge it into the supabase client so
  // RLS-scoped reads (e.g. is_username_available) and the serverFn save both work.
  useEffect(() => {
    let cancelled = false;
    async function prep() {
      if (!isLoaded || !isSignedIn) return;
      try {
        const token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
        logTokenDiagnostics("[onboarding] prep token", token);
        if (!token || cancelled) {
          console.warn("[onboarding] No Clerk token returned for template=supabase. " +
            "Check the Clerk dashboard JWT template named 'supabase' is configured and signed with the Supabase JWT secret.");
          await supabase.auth.signOut().catch(() => undefined);
          return;
        }
        await supabase.auth.setSession({ access_token: token, refresh_token: token });
        if (!cancelled) setTokenReady(true);
      } catch (err) {
        console.error("[onboarding] failed to get Clerk supabase token", (err as Error)?.message);
      }
    }
    void prep();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, getToken]);

  // Account
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState((user?.fullName ?? user?.firstName ?? "") as string);
  const [bio, setBio] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "ok" | "bad">("idle");
  const [usernameError, setUsernameError] = useState<string | null>(null);

  // Study
  const [qualification, setQualification] = useState("GCSE");
  const [examBoard, setExamBoard] = useState("AQA");
  const [yearGroup, setYearGroup] = useState("Year 11");
  const [examYear, setExamYear] = useState(new Date().getFullYear() + 1);
  const [subjects, setSubjects] = useState<string[]>([]);

  // Survey
  const [reason, setReason] = useState("");
  const [source, setSource] = useState("");
  const [biggestProblem, setBiggestProblem] = useState("");
  const [primaryUse, setPrimaryUse] = useState<string[]>([]);
  const [revisionFrequency, setRevisionFrequency] = useState("");
  const [remindersOptIn, setRemindersOptIn] = useState(true);

  const total = 4;

  const toggleSubject = (s: string) => {
    setSubjects((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : prev.length >= 15 ? prev : [...prev, s]));
  };
  const toggleUse = (s: string) => {
    setPrimaryUse((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const checkUsername = async (val: string) => {
    setUsername(val);
    setUsernameError(null);
    const clean = val.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(clean)) {
      setUsernameStatus("bad");
      setUsernameError("3-20 chars, letters/numbers/underscore only.");
      return;
    }
    setUsernameStatus("checking");
    const { data, error } = await supabase.rpc("is_username_available", { _username: clean });
    if (error) { setUsernameStatus("bad"); setUsernameError(error.message); return; }
    if (!data) { setUsernameStatus("bad"); setUsernameError("That username isn't available."); return; }
    setUsernameStatus("ok");
  };

  const canNext = () => {
    if (step === 1) return usernameStatus === "ok";
    if (step === 2) return subjects.length > 0 && qualification && examBoard && yearGroup;
    if (step === 3) return reason.length > 0 && source.length > 0;
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    console.debug("[onboarding] finish gate", {
      isLoaded,
      isSignedIn,
      tokenExists: tokenReady ? "yes" : "no",
      template: CLERK_TEMPLATE,
    });
    if (!isLoaded || !isSignedIn) {
      toast.error("You need to be signed in to finish setup.");
      return;
    }
    if (!tokenReady) {
      toast.error("Still loading your account — try again in a second.");
      return;
    }
    setSaving(true);
    try {
      // Refresh token (skip cache) right before save to guarantee a fresh,
      // valid bearer is attached by the auth attacher.
      const token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
      logTokenDiagnostics("[onboarding] submit token", token);
      if (!token) throw new Error("Could not get a fresh auth token from Clerk. Please sign out and back in.");
      await supabase.auth.setSession({ access_token: token, refresh_token: token });

      await submit({ data: {
        username: username.trim(),
        displayName: displayName.trim() || undefined,
        bio: bio.trim() || undefined,
        qualification, examBoard, yearGroup, examYear,
        subjects,
        remindersOptIn,
        survey: { reason, source, biggestProblem: biggestProblem || undefined, primaryUse, revisionFrequency },
      } });
      toast.success("All set — welcome to Revizo!");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  if (!isLoaded || !isSignedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading your account…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-2xl px-4 md:px-6">
        {!tokenReady && (
          <div className="mb-3 text-xs text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" /> Connecting your account…
          </div>
        )}
        <div className="mb-6">
          <div className="h-1 rounded-full bg-secondary/60 overflow-hidden">
            <div className="h-full bg-brand-gradient transition-all" style={{ width: `${(step / total) * 100}%` }} />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <Section step={1} total={total} title="Create your profile" subtitle="Pick a unique username — this is how you'll appear on Revizo.">
              <div>
                <Label htmlFor="username" className="text-xs text-muted-foreground">Username</Label>
                <div className="relative mt-1.5">
                  <Input id="username" value={username} onChange={(e) => checkUsername(e.target.value)} className="glass border-border/60" placeholder="alex_p" autoComplete="off" />
                  {usernameStatus === "checking" && <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />}
                  {usernameStatus === "ok" && <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-success" />}
                </div>
                {usernameError && <p className="text-xs text-destructive mt-1">{usernameError}</p>}
                {usernameStatus === "ok" && <p className="text-xs text-success mt-1">Available ✓</p>}
              </div>
              <div>
                <Label htmlFor="display" className="text-xs text-muted-foreground">Display name (optional)</Label>
                <Input id="display" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} className="mt-1.5 glass border-border/60" placeholder="Alex Patel" />
              </div>
              <div>
                <Label htmlFor="bio" className="text-xs text-muted-foreground">Short bio (optional)</Label>
                <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} className="mt-1.5 glass border-border/60" placeholder="Year 11 grinding for GCSEs 📚" />
              </div>
            </Section>
          )}

          {step === 2 && (
            <Section step={2} total={total} title="Your studies" subtitle="We'll personalise your dashboard, papers, and countdowns to match.">
              <div>
                <div className="text-xs text-muted-foreground mb-2">Qualification</div>
                <div className="flex flex-wrap gap-2">
                  {qualifications.slice(0, 10).map((q) => (
                    <Chip key={q.name} active={qualification === q.name} onClick={() => setQualification(q.name)}>{q.name}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">Exam board</div>
                <div className="flex flex-wrap gap-2">
                  {examBoards.map((b) => <Chip key={b} active={examBoard === b} onClick={() => setExamBoard(b)}>{b}</Chip>)}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Year group</Label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {YEAR_GROUPS.map((y) => <Chip key={y} active={yearGroup === y} onClick={() => setYearGroup(y)}>{y}</Chip>)}
                  </div>
                </div>
                <div>
                  <Label htmlFor="examYear" className="text-xs text-muted-foreground">Exam year</Label>
                  <Input id="examYear" type="number" min={2025} max={2035} value={examYear} onChange={(e) => setExamYear(Number(e.target.value))} className="mt-1.5 glass border-border/60" />
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">Subjects ({subjects.length}/15)</div>
                <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto p-1">
                  {ALL_SUBJECTS.map((s) => <Chip key={s} active={subjects.includes(s)} onClick={() => toggleSubject(s)}>{s}</Chip>)}
                </div>
              </div>
            </Section>
          )}

          {step === 3 && (
            <Section step={3} total={total} title="A few quick questions" subtitle="This helps us recommend the right resources for you.">
              <div>
                <div className="text-xs text-muted-foreground mb-2">Why did you choose Revizo?</div>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} className="glass border-border/60" placeholder="I want clearer countdowns and predicted papers…" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">Where did you find Revizo?</div>
                <div className="flex flex-wrap gap-2">
                  {REASONS.map((r) => <Chip key={r} active={source === r} onClick={() => setSource(r)}>{r}</Chip>)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">Biggest revision problem (optional)</div>
                <Input value={biggestProblem} onChange={(e) => setBiggestProblem(e.target.value)} maxLength={200} className="glass border-border/60" placeholder="I struggle to stay consistent…" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">What are you mainly here for? (pick any)</div>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_USE.map((u) => <Chip key={u} active={primaryUse.includes(u)} onClick={() => toggleUse(u)}>{u}</Chip>)}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-2">How often do you revise?</div>
                <div className="flex flex-wrap gap-2">
                  {FREQUENCY.map((f) => <Chip key={f} active={revisionFrequency === f} onClick={() => setRevisionFrequency(f)}>{f}</Chip>)}
                </div>
              </div>
              <label className="flex items-start gap-2 text-sm mt-2 cursor-pointer">
                <Checkbox checked={remindersOptIn} onCheckedChange={(v) => setRemindersOptIn(!!v)} />
                <span className="text-muted-foreground">Send me revision reminders before my exams.</span>
              </label>
            </Section>
          )}

          {step === 4 && (
            <Section step={4} total={total} title="You're all set" subtitle="Review your details and finish — you can change anything later in Settings.">
              <div className="glass rounded-xl p-4 text-sm space-y-1">
                <div><span className="text-muted-foreground">Username:</span> @{username}</div>
                <div><span className="text-muted-foreground">Qualification:</span> {qualification} · {examBoard} · {yearGroup} · {examYear}</div>
                <div><span className="text-muted-foreground">Subjects:</span> {subjects.join(", ") || "—"}</div>
                <div><span className="text-muted-foreground">Reminders:</span> {remindersOptIn ? "On" : "Off"}</div>
              </div>
            </Section>
          )}

          <div className="flex items-center justify-between pt-2">
            <Button type="button" variant="ghost" disabled={step === 1 || saving} onClick={() => setStep((s) => Math.max(1, s - 1))}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            {step < total ? (
              <Button type="button" disabled={!canNext()} onClick={() => setStep((s) => s + 1)} className="bg-brand-gradient text-primary-foreground border-0">
                Continue <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button type="submit" disabled={saving || !tokenReady || subjects.length === 0 || usernameStatus !== "ok"} className="bg-brand-gradient text-primary-foreground border-0 glow-blue">
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null} Finish
              </Button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}
