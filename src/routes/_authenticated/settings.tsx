import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useClerk } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { Camera, CheckCircle2, Loader2, Moon, ShieldAlert, Trash2 } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";

import { EmailPreferencesCard } from "@/components/revizo/EmailPreferences";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import { qualifications, examBoards } from "@/lib/exam-data";
import { ALL_SUBJECTS } from "@/lib/channels";
import { updateProfile, setUsername, deleteMyAccount, getAvatarUploadUrl, getAvatarReadUrl } from "@/lib/profile.functions";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings, Revizo" }] }),
  component: SettingsPage,
});

const YEAR_GROUPS = ["Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "University", "Other"];

async function resizeImage(file: File, max = 512): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * ratio);
  const h = Math.round(bitmap.height * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/webp", 0.85)
  );
}

type SaveState = "idle" | "saving" | "saved";

function SectionSaveButton({ state, onClick, disabled, label = "Save" }: { state: SaveState; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <Button size="sm" onClick={onClick} disabled={disabled || state === "saving"} className="bg-brand-gradient text-primary-foreground border-0">
      {state === "saving" && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
      {state === "saved" && <CheckCircle2 className="h-3.5 w-3.5 mr-1" />}
      {state === "saved" ? "Saved" : label}
    </Button>
  );
}

function SettingsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const clerk = useClerk();
  const { profile, refresh } = useProfile();
  const save = useServerFn(updateProfile);
  const saveUsername = useServerFn(setUsername);
  const deleteFn = useServerFn(deleteMyAccount);
  const getAvatarUpload = useServerFn(getAvatarUploadUrl);
  const getAvatarRead = useServerFn(getAvatarReadUrl);


  // Field state
  const [username, setUsernameInput] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [qualification, setQualification] = useState("GCSE");
  const [examBoard, setExamBoard] = useState("AQA");
  const [yearGroup, setYearGroup] = useState("Year 11");
  const [examYear, setExamYear] = useState(new Date().getFullYear() + 1);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [reminders, setReminders] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Per-section save state
  const [usernameState, setUsernameState] = useState<SaveState>("idle");
  const [profileState, setProfileState] = useState<SaveState>("idle");
  const [studyState, setStudyState] = useState<SaveState>("idle");
  const [subjectsState, setSubjectsState] = useState<SaveState>("idle");
  const [remindersState, setRemindersState] = useState<SaveState>("idle");

  useEffect(() => {
    if (!profile) return;
    setUsernameInput(profile.username ?? "");
    setDisplayName(profile.display_name ?? "");
    setBio(profile.bio ?? "");
    setQualification(profile.qualification ?? "GCSE");
    setExamBoard(profile.exam_board ?? "AQA");
    setYearGroup(profile.year_group ?? "Year 11");
    setExamYear(profile.exam_year ?? new Date().getFullYear() + 1);
    setSubjects(profile.subjects ?? []);
    setReminders(profile.reminders_opt_in ?? true);
  }, [profile]);

  const toggleSubject = (s: string) => setSubjects((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const runSave = async (
    setter: (s: SaveState) => void,
    fn: () => Promise<unknown>,
  ) => {
    setter("saving");
    try {
      await ensureClerkSupabaseToken({ action: "settings save", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await fn();
      await refresh();
      setter("saved");
      setTimeout(() => setter("idle"), 1800);
    } catch (e) {
      logProtectedActionError("settings save", e);
      setter("idle");
      toast.error(e instanceof Error ? e.message : "Could not save");
    }
  };

  const handleSaveUsername = () => {
    const clean = username.trim();
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(clean)) {
      toast.error("Username must be 3, 20 chars (letters, numbers, underscore).");
      return;
    }
    void runSave(setUsernameState, () => saveUsername({ data: { username: clean } }));
  };

  const handleSaveProfile = () =>
    runSave(setProfileState, () =>
      save({ data: { displayName: displayName.trim() || undefined, bio: bio.trim() } }),
    );

  const handleSaveStudy = () =>
    runSave(setStudyState, () =>
      save({ data: { qualification, examBoard, yearGroup, examYear } }),
    );

  const handleSaveSubjects = () =>
    runSave(setSubjectsState, () => save({ data: { subjects } }));

  const handleSaveReminders = () =>
    runSave(setRemindersState, () => save({ data: { remindersOptIn: reminders } }));

  const handleAvatar = async (file: File) => {
    if (!user) return;
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) { toast.error("JPG, PNG, or WEBP only."); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Max 5MB."); return; }
    setUploadingAvatar(true);
    try {
      await ensureClerkSupabaseToken({ action: "settings avatar", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const blob = await resizeImage(file);
      const { path, signedUrl } = await getAvatarUpload();
      const up = await fetch(signedUrl, { method: "PUT", body: blob, headers: { "Content-Type": "image/webp" } });
      if (!up.ok) throw new Error("Upload failed");
      const { url } = await getAvatarRead({ data: { path } });
      const cacheBusted = `${url}${url.includes("?") ? "&" : "?"}v=${Date.now()}`;
      await save({ data: { avatarUrl: cacheBusted } });

      await refresh();
      toast.success("Profile picture updated.");
    } catch (e) { logProtectedActionError("settings avatar", e); toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setUploadingAvatar(false); }
  };

  // Delete flow, 2 steps: leaving reason -> final 30-day warning + typed confirm
  type DeleteStep = "reason" | "confirm";
  type LeaveReason = "no_longer_needed" | "not_using_enough" | "found_alternative" | "technical_issues" | "other";
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<DeleteStep>("reason");
  const [leaveReason, setLeaveReason] = useState<LeaveReason | null>(null);
  const [leaveDetails, setLeaveDetails] = useState("");
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [countdown, setCountdown] = useState(5);
  const [deleting, setDeleting] = useState(false);
  const requiredPhrase = "I want to permanently delete my Revizo account";

  const REASONS: { value: LeaveReason; label: string }[] = [
    { value: "no_longer_needed", label: "I don't need Revizo anymore" },
    { value: "not_using_enough", label: "I'm not using it enough" },
    { value: "found_alternative", label: "I found another revision tool" },
    { value: "technical_issues", label: "I'm having account or technical issues" },
    { value: "other", label: "Other / I'm not sure" },
  ];

  useEffect(() => {
    if (!deleteOpen) {
      setDeleteStep("reason");
      setLeaveReason(null);
      setLeaveDetails("");
      setCountdown(5);
      setConfirmPhrase("");
      return;
    }
    if (deleteStep !== "confirm") return;
    if (confirmPhrase.trim() !== requiredPhrase) return;
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [deleteOpen, deleteStep, confirmPhrase, countdown]);

  const canDelete = confirmPhrase.trim() === requiredPhrase && countdown === 0 && !deleting;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await ensureClerkSupabaseToken({ action: "settings delete account", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await deleteFn({ data: {
        confirmPhrase,
        reason: leaveReason ?? undefined,
        reasonDetails: leaveReason === "other" ? leaveDetails.trim() || undefined : undefined,
      } });
      try { await clerk.signOut(); } catch (e) { console.warn("clerk signOut after delete", e); }
      try { await supabase.auth.signOut(); } catch (e) { console.warn("supabase signOut after delete", e); }
      try { sessionStorage.removeItem("revizo:auth-guard:ready"); } catch { /* ignore */ }
      toast.success("Your Revizo account has been deactivated.");
      window.location.replace("/");
    } catch (e) {
      logProtectedActionError("settings delete account", e);
      const message = e instanceof Error ? e.message : "";
      // Never surface raw database errors, UUIDs, or SQL codes to the user.
      const looksInternal = /uuid|supabase|postgres|sql|constraint|policy|jwt|pgrst|\b[0-9a-f]{8}-[0-9a-f]{4}/i.test(message);
      toast.error(
        !message || looksInternal
          ? "Something went wrong while deactivating your account. Please try again."
          : message,
      );
      setDeleting(false);
    }
  };

  const avatarUrl = profile?.avatar_url;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="pt-28 pb-20 mx-auto max-w-3xl px-4 md:px-6 space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Save each section individually, your changes apply right away.</p>

        {/* Data & privacy quick access, so deletion is always one click away */}
        <div className="glass rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="text-foreground font-medium">Data & privacy:</span> export or delete your Revizo account at any time.
          </p>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/privacy-policy">Privacy policy</Link>
            </Button>
            <Button variant="outline" size="sm" className="border-destructive/40 text-destructive hover:bg-destructive/10" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete my account
            </Button>
          </div>
        </div>


        {/* Avatar */}
        <div className="glass rounded-3xl p-6 flex items-center gap-4">
          <div className="relative">
            <div className="h-20 w-20 rounded-full overflow-hidden glass-strong flex items-center justify-center">
              {avatarUrl
                ? <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
                : <span className="text-2xl">{(profile?.username ?? user?.email ?? "?")[0]?.toUpperCase()}</span>}
            </div>
            {uploadingAvatar && <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-white" /></div>}
          </div>
          <div className="flex-1">
            <div className="font-semibold">{profile?.username ? `@${profile.username}` : "Set a username below"}</div>
            <div className="text-xs text-muted-foreground">{user?.email}</div>
            <Button size="sm" variant="outline" className="mt-2 glass border-border/60" onClick={() => fileRef.current?.click()}>
              <Camera className="h-4 w-4 mr-1.5" /> Change photo
            </Button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleAvatar(e.target.files[0])} />
            <p className="text-[10px] text-muted-foreground mt-1">JPG, PNG or WEBP. Auto-resized to 512×512.</p>
          </div>
        </div>

        {/* Username */}
        <div className="glass rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Username</h2>
            <SectionSaveButton state={usernameState} onClick={handleSaveUsername} />
          </div>
          <Input value={username} onChange={(e) => setUsernameInput(e.target.value)} maxLength={20} placeholder="alex_p" className="glass border-border/60" />
          <p className="text-[11px] text-muted-foreground">3, 20 characters. Letters, numbers and underscores only.</p>
        </div>

        {/* Profile */}
        <div className="glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Display name & bio</h2>
            <SectionSaveButton state={profileState} onClick={handleSaveProfile} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Display name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={60} className="mt-1.5 glass border-border/60" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Bio</Label>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} className="mt-1.5 glass border-border/60" />
          </div>
        </div>

        {/* Study */}
        <div className="glass rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Qualification & year</h2>
            <SectionSaveButton state={studyState} onClick={handleSaveStudy} />
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Qualification</Label>
              <Select value={qualification} onValueChange={setQualification}>
                <SelectTrigger className="mt-1.5 h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {qualifications.map((q) => <SelectItem key={q.name} value={q.name}>{q.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Exam board</Label>
              <Select value={examBoard} onValueChange={setExamBoard}>
                <SelectTrigger className="mt-1.5 h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {examBoards.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Year group</Label>
              <Select value={yearGroup} onValueChange={setYearGroup}>
                <SelectTrigger className="mt-1.5 h-10"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {YEAR_GROUPS.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Exam year</Label>
              <Input type="number" min={2025} max={2035} value={examYear} onChange={(e) => setExamYear(Number(e.target.value))} className="mt-1.5 glass border-border/60" />
            </div>
          </div>
        </div>

        {/* Subjects */}
        <div className="glass rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Subjects ({subjects.length})</h2>
            <SectionSaveButton state={subjectsState} onClick={handleSaveSubjects} />
          </div>
          <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto p-1">
            {ALL_SUBJECTS.map((s) => (
              <button key={s} type="button" onClick={() => toggleSubject(s)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${subjects.includes(s) ? "bg-brand-gradient text-primary-foreground border-transparent" : "glass border-border/60 hover:bg-secondary/60"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Theme */}
        <ThemeSection />

        {/* Email preferences */}
        <EmailPreferencesCard />

        {/* Legacy exam reminder toggle (sync of profile flag) */}
        <div className="glass rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Pre-exam reminders</h2>
            <SectionSaveButton state={remindersState} onClick={handleSaveReminders} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={reminders} onCheckedChange={(v) => setReminders(!!v)} />
            <span className="text-muted-foreground">Send me revision reminders before exams.</span>
          </label>
        </div>


        {/* Danger */}
        <div id="danger-zone" className="glass rounded-3xl p-6 border border-destructive/30 scroll-mt-28">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="font-semibold">Delete account</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Deactivates your account today and schedules permanent deletion in 30 days. You can sign back in before then to reactivate. Digital purchases are non-refundable once accessed or delivered, except where required by law.
              </p>
              <Button variant="destructive" className="mt-3" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4 mr-1.5" /> Delete my account
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          {deleteStep === "reason" ? (
            <>
              <DialogHeader>
                <DialogTitle>Why are you leaving Revizo?</DialogTitle>
                <DialogDescription>
                  Your feedback helps us improve. This is optional, you can pick "Other / I'm not sure" or skip details.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                {REASONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setLeaveReason(r.value)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm transition-colors ${
                      leaveReason === r.value
                        ? "bg-brand-gradient text-primary-foreground border-transparent"
                        : "glass border-border/60 hover:bg-secondary/60"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
                {leaveReason === "other" && (
                  <Textarea
                    value={leaveDetails}
                    onChange={(e) => setLeaveDetails(e.target.value)}
                    maxLength={500}
                    placeholder="Tell us more if you want to."
                    className="mt-2 glass border-border/60"
                  />
                )}
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDeleteOpen(false)}>Cancel</Button>
                <Button
                  onClick={() => setDeleteStep("confirm")}
                  className="bg-brand-gradient text-primary-foreground border-0"
                >
                  Continue
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="text-destructive">Confirm account deletion</DialogTitle>
                <DialogDescription>
                  Your account will be deactivated today and scheduled for permanent deletion in 30 days.
                  You can sign back in before then to reactivate it.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <Label className="text-xs text-muted-foreground">Type to confirm:</Label>
                <p className="text-xs text-muted-foreground font-mono">{requiredPhrase}</p>
                <Input value={confirmPhrase} onChange={(e) => setConfirmPhrase(e.target.value)} className="glass border-border/60" />
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setDeleteStep("reason")}>Back</Button>
                <Button variant="destructive" disabled={!canDelete} onClick={handleDelete}>
                  {deleting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
                  {countdown > 0 && confirmPhrase.trim() === requiredPhrase
                    ? `Continue with deletion (${countdown})`
                    : "Continue with deletion"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ThemeSection() {
  return (
    <div className="glass rounded-3xl p-6 space-y-3">
      <div>
        <h2 className="font-semibold">Appearance</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Revizo is built around a premium dark theme, a bright light mode
          doesn't suit the brand, so we keep the whole app in dark mode.
        </p>
      </div>
      <div className="rounded-2xl p-4 border border-primary/40 bg-primary/10 flex items-center gap-2 text-sm">
        <Moon className="h-4 w-4" /> Dark theme
        <span className="ml-auto text-[11px] text-muted-foreground">Always on</span>
      </div>
    </div>
  );
}

