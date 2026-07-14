import { useEffect, useRef, useState, useCallback } from "react";
import { X, Send, Loader2, Volume2, VolumeX, Star, LifeBuoy, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { sendChat } from "@/lib/chat.functions";
import { submitSupportRating, escalateSupportTicket, getSupportTicketStatus } from "@/lib/support-tickets.functions";
import { Logo } from "@/components/revizo/Logo";
import { playSendSound, playReceiveSound, playRejectSound, isMuted, setMuted } from "@/lib/sounds";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant" | "system"; content: string };
type SupportCategory = "account" | "payment" | "technical";
type EscalationCategory = "account" | "payment" | "technical" | "purchase_access" | "other";

const SOLVED_RE = /\b(thanks|thank you|cheers|sorted|fixed|done|that worked|problem solved|all good|ok thanks|okay thanks)\b/i;
const INACTIVITY_MS = 5 * 60_000;
const SPAM_LIMIT = 3;
const SPAM_COOLDOWN_MS = 30_000;
const REVIZO_TEAM_EMAIL = "kadominique11@gmail.com";

const QUICK_OPTIONS: { id: SupportCategory; label: string; followUp: string }[] = [
  {
    id: "account",
    label: "Account / Login",
    followUp: "Got it, what happens when you try to access your account?",
  },
  {
    id: "payment",
    label: "Payment / Download",
    followUp:
      "Okay, is this about a failed payment, being charged, Stripe checkout not opening, or a purchased paper not downloading?",
  },
  {
    id: "technical",
    label: "Technical Issue",
    followUp: "Understood, what page did this happen on, and what device or browser are you using?",
  },
];

function makeCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 2;
  return { a, b, answer: a + b };
}

function isLowQuality(text: string): boolean {
  const t = text.trim();
  if (t.length < 1) return true;
  // Only treat clear gibberish as low-quality (e.g. "aaaaaa", "!!!!!").
  if (/^(.)\1{5,}$/.test(t)) return true;
  return false;
}

const STORAGE_VERSION = 1;
type PersistedSupportState = {
  v: number;
  messages: Msg[];
  ticketId: string | null;
  verified: boolean;
  closed: boolean;
  closureReason: "solved" | "inactive" | null;
  hasGreeted: boolean;
  showQuickOptions: boolean;
  currentSupportCategory: SupportCategory | null;
  guestEmail: string;
};

function storageKey(userId: string | null | undefined) {
  return `revizo.support.chat.${userId ?? "guest"}`;
}

function loadPersisted(userId: string | null | undefined): PersistedSupportState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSupportState;
    if (parsed.v !== STORAGE_VERSION) return null;
    parsed.messages = parsed.messages.map((message) => ({
      ...message,
      content: message.content.replace(/kdnkdn200@gmail\.com/gi, REVIZO_TEAM_EMAIL),
    }));
    return parsed;
  } catch {
    return null;
  }
}

export function SupportWidget() {
  const { user } = useAuth();
  const isSignedIn = !!user;
  const persisted = loadPersisted(user?.id);

  const [open, setOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(persisted?.messages ?? []);
  const [verified, setVerified] = useState(persisted?.verified ?? false);
  const [captcha, setCaptcha] = useState(() => makeCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState(persisted?.guestEmail ?? "");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(persisted?.ticketId ?? null);
  const [closed, setClosed] = useState(persisted?.closed ?? false);
  const [closureReason, setClosureReason] = useState<"solved" | "inactive" | null>(persisted?.closureReason ?? null);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);

  // Greeting / quick-options state
  const [hasGreeted, setHasGreeted] = useState(persisted?.hasGreeted ?? false);
  const [showQuickOptions, setShowQuickOptions] = useState(persisted?.showQuickOptions ?? false);
  const [currentSupportCategory, setCurrentSupportCategory] = useState<SupportCategory | null>(persisted?.currentSupportCategory ?? null);

  // Unread badge
  const [unreadCount, setUnreadCount] = useState(0);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);

  const spamCount = useRef(0);
  const lastMsgRef = useRef("");
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chat = useServerFn(sendChat);
  const rateTicket = useServerFn(submitSupportRating);
  const escalate = useServerFn(escalateSupportTicket);
  const pollStatus = useServerFn(getSupportTicketStatus);
  const [showEscalate, setShowEscalate] = useState(false);
  const [escalateCategory, setEscalateCategory] = useState<EscalationCategory>("other");
  const [escalateSummary, setEscalateSummary] = useState("");
  const [escalating, setEscalating] = useState(false);
  const [escalated, setEscalated] = useState(false);

  useEffect(() => { setMutedState(isMuted()); }, []);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, waiting]);

  // Poll the ticket status while it's open with a live ticket. When the
  // admin marks it resolved/closed we show a confirmation and open feedback.
  useEffect(() => {
    if (!ticketId || !escalated) return;
    if (closed) return;
    let cancelled = false;
    const check = async () => {
      try {
        const res = await pollStatus({
          data: {
            ticketId,
            userEmail: user?.email || guestEmail.trim() || null,
          },
        });
        if (cancelled || !res.found) return;
        if ((res.status === "closed" || res.status === "resolved") && !closed) {
          setClosed(true);
          setClosureReason("solved");
          appendAssistant(
            "Your support request has been resolved. If you still need help, please start a new support request.",
          );
          if (!res.hasRating) setShowRating(true);
        }
      } catch {
        // silent, we'll try again on next tick
      }
    };
    void check();
    const id = setInterval(check, 20_000);
    return () => { cancelled = true; clearInterval(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId, escalated, closed, user?.email, guestEmail]);

  // Persist chat state per user/guest
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const snapshot: PersistedSupportState = {
        v: STORAGE_VERSION,
        messages,
        ticketId,
        verified,
        closed,
        closureReason,
        hasGreeted,
        showQuickOptions,
        currentSupportCategory,
        guestEmail,
      };
      window.localStorage.setItem(storageKey(user?.id), JSON.stringify(snapshot));
    } catch {
      // ignore quota errors
    }
  }, [user?.id, messages, ticketId, verified, closed, closureReason, hasGreeted, showQuickOptions, currentSupportCategory, guestEmail]);

  // Helper: append an assistant message and track unread when closed
  const appendAssistant = useCallback((content: string, opts: { sound?: boolean } = { sound: true }) => {
    setMessages((m) => [...m, { role: "assistant", content }]);
    if (opts.sound !== false) playReceiveSound();
    if (!openRef.current) setUnreadCount((c) => c + 1);
  }, []);

  const greetOnce = useCallback(() => {
    if (hasGreeted) return;
    const hint = isSignedIn
      ? "Tip: for revision help, equations, or study questions, EduOwl is usually a better fit."
      : "Tip: for revision help, equations, or study questions, log in to use EduOwl.";
    setMessages([
      {
        role: "assistant",
        content:
          "Hello, welcome to Revizo Support. Tell me what's going on in your own words, anything to do with the site, your account, payments, downloads, logins, or something not working, and I'll do my best to help.",
      },
      { role: "system", content: hint },
    ]);
    setHasGreeted(true);
    setShowQuickOptions(true);
    setTimeout(() => playReceiveSound(), 200);
  }, [hasGreeted, isSignedIn]);

  const resetInactivity = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    if (!open || closed || !verified) return;
    inactivityTimer.current = setTimeout(() => {
      appendAssistant(
        "I'll close this support chat for now because there hasn't been any activity. You can reopen Revizo Support anytime if you still need help.",
      );
      setClosureReason("inactive");
      setClosed(true);
      if (ticketId) setShowRating(true);
    }, INACTIVITY_MS);
  }, [open, closed, verified, ticketId, appendAssistant]);

  useEffect(() => {
    resetInactivity();
    return () => { if (inactivityTimer.current) clearTimeout(inactivityTimer.current); };
  }, [resetInactivity, messages.length]);

  // Greet only once when the widget is first opened AND verified
  useEffect(() => {
    if (open && verified && !hasGreeted) {
      greetOnce();
    }
  }, [open, verified, hasGreeted, greetOnce]);

  const openWidget = () => {
    setOpen(true);
    setUnreadCount(0);
  };
  const closeWidget = () => setOpen(false);

  const handleMute = () => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
  };

  const verifyCaptcha = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(captchaInput.trim()) === captcha.answer) {
      setVerified(true);
      setCaptchaError(null);
      setCaptchaInput("");
    } else {
      setCaptchaError("That's not quite right, try again.");
      setCaptcha(makeCaptcha());
      setCaptchaInput("");
      playRejectSound();
    }
  };

  const submitRating = async () => {
    if (!ticketId || rating < 1) return;
    try {
      await rateTicket({
        data: {
          ticketId,
          rating,
          feedback: feedback.trim() || null,
          userEmail: user?.email || guestEmail.trim() || null,
          userName: user?.user_metadata?.display_name || null,
        },
      });
      toast.success("Thanks for your feedback.");
      setShowRating(false);
      setTimeout(() => setOpen(false), 800);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your rating.");
    }
  };

  const handleQuickOption = (opt: typeof QUICK_OPTIONS[number]) => {
    if (sending || waiting || closed) return;
    setShowQuickOptions(false);
    setCurrentSupportCategory(opt.id);
    setMessages((m) => [
      ...m,
      { role: "user", content: opt.label },
      { role: "assistant", content: opt.followUp },
    ]);
    playSendSound();
    setTimeout(() => playReceiveSound(), 250);
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || waiting || closed) return;

    if (Date.now() < cooldownUntil) {
      toast.error("Please wait a moment before sending again.");
      playRejectSound();
      return;
    }

    const dupe = trimmed === lastMsgRef.current;
    if (isLowQuality(trimmed) || dupe) {
      spamCount.current += 1;
      if (spamCount.current >= SPAM_LIMIT) {
        setMessages((m) => [
          ...m,
          { role: "user", content: trimmed },
          {
            role: "assistant",
            content:
              "Looks like a few repeat or empty messages came through, just send one clear message describing what's happening and I'll take a look.",
          },
        ]);
        setCooldownUntil(Date.now() + SPAM_COOLDOWN_MS);
        spamCount.current = 0;
        playRejectSound();
        return;
      }
      playRejectSound();
      toast.error("Add a bit more detail so we can help.");
      return;
    }
    spamCount.current = 0;
    lastMsgRef.current = trimmed;

    // Hide quick options once the user types
    setShowQuickOptions(false);

    // Count only "real issue" user messages (exclude the quick-option label echoes)
    const realIssueCount = messages.filter(
      (m) => m.role === "user" && !QUICK_OPTIONS.some((q) => q.label === m.content),
    ).length;
    const firstRealMessage = realIssueCount === 0;

    if (!user && firstRealMessage) {
      const email = guestEmail.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setEmailError("Please enter a valid email so we can follow up.");
        playRejectSound();
        return;
      }
      setEmailError(null);
    }

    setMessages((m) => [...m, { role: "user", content: trimmed }]);
    setInput("");
    playSendSound();

    setWaiting(true);
    const delay = 2500 + Math.random() * 1000;
    await new Promise((r) => setTimeout(r, delay));
    setSending(true);
    try {
      // Send the last ~12 turns so the model remembers context and never repeats itself.
      const historyForModel = [...messages, { role: "user" as const, content: trimmed }]
        .filter((m): m is { role: "user" | "assistant"; content: string } => m.role === "user" || m.role === "assistant")
        .slice(-12);
      const { reply } = await chat({ data: { messages: historyForModel } });
      appendAssistant(reply);
      // Note: tickets are only created when the user escalates to a human,
      // and feedback is only requested after the admin marks the ticket resolved.
    } catch (e) {
      playRejectSound();
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again in a moment.");
    } finally {
      setWaiting(false);
      setSending(false);
    }
  };

  const assistantReplyCount = messages.filter((m) => m.role === "assistant").length;
  const canEscalate = verified && !closed && !escalated && assistantReplyCount >= 2;

  const submitEscalation = async () => {
    if (escalating) return;
    const summary = escalateSummary.trim();
    if (summary.length < 3) {
      toast.error("Please describe the issue in a sentence or two.");
      return;
    }
    if (!user) {
      const email = guestEmail.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setEmailError("Please enter a valid email so the team can reply.");
        return;
      }
    }
    setEscalating(true);
    try {
      const transcript = messages
        .filter((m): m is { role: "user" | "assistant"; content: string } => m.role === "user" || m.role === "assistant")
        .slice(-20);
      const res = await escalate({
        data: {
          // Only pass ticketId for signed-in users; anonymous escalations create a fresh ticket server-side.
          ticketId: user ? ticketId : null,
          category: escalateCategory,
          summary,
          userEmail: user?.email || guestEmail.trim() || null,
          transcript,
          pageUrl: typeof window !== "undefined" ? window.location.href : null,
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        },
      });
      if (res.ticketId) setTicketId(res.ticketId);
      setEscalated(true);
      setShowEscalate(false);
      appendAssistant(
        `Your request has been passed to the Revizo team (ticket ${res.ticketId}). As Revizo is currently managed by one person, responses typically take between 1, 5 hours. We'll reply to ${user?.email || guestEmail.trim() || "your email"} as soon as possible.`,
      );
      toast.success("Your issue has been escalated.");
    } catch (e) {
      console.error("[SupportWidget] escalate failed", e);
      toast.error("We couldn't escalate your ticket. Please try again in a few moments.");
    } finally {
      setEscalating(false);
    }
  };

  return (
    <>
      <button
        onClick={openWidget}
        className={`fixed bottom-6 z-40 inline-flex items-center gap-2 h-12 pl-2 pr-4 rounded-full glass-strong border border-white/15 shadow-[0_8px_30px_oklch(0.6_0.27_295/0.35)] hover:scale-[1.03] transition-transform ${isSignedIn ? "left-6" : "right-6"}`}
        aria-label="Open Revizo Support"
      >
        <span className="relative h-9 w-9 rounded-full bg-white/[0.06] flex items-center justify-center">
          <Logo size={22} />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold flex items-center justify-center border-2 border-background shadow"
              aria-label={`${unreadCount} unread support ${unreadCount === 1 ? "message" : "messages"}`}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </span>
        <span className="text-sm font-semibold text-foreground">Support</span>
      </button>

      {open && (
        <div
          className={`fixed inset-0 z-50 flex items-end md:items-center p-0 md:p-4 bg-background/40 backdrop-blur-sm ${isSignedIn ? "md:justify-start" : "md:justify-end"}`}
          onClick={closeWidget}
        >
          <div
            className={`glass-strong rounded-t-3xl md:rounded-3xl w-full md:w-[440px] md:max-h-[80vh] h-[88vh] md:h-[640px] flex flex-col animate-fade-up overflow-hidden ${isSignedIn ? "md:ml-6" : "md:mr-6"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Logo size={28} />
                <div>
                  <div className="font-semibold leading-tight">Revizo Support</div>
                  <div className="text-xs text-success flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" /> Usually replies in seconds
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleMute}
                  className="h-8 w-8 rounded-lg glass flex items-center justify-center"
                  aria-label={muted ? "Unmute sounds" : "Mute sounds"}
                  title={muted ? "Unmute" : "Mute"}
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button onClick={closeWidget} className="h-8 w-8 rounded-lg glass flex items-center justify-center" aria-label="Close">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => {
                if (m.role === "system") {
                  return (
                    <div key={i} className="text-[12px] leading-relaxed rounded-xl border border-amber-400/30 bg-amber-400/[0.06] text-amber-200/90 px-3 py-2">
                      {m.content}
                    </div>
                  );
                }
                return (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${m.role === "user" ? "bg-brand-gradient text-primary-foreground" : "glass"}`}>
                      {m.content}
                    </div>
                  </div>
                );
              })}

              {showQuickOptions && verified && !closed && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {QUICK_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleQuickOption(opt)}
                      className="px-3.5 py-2 rounded-full glass border border-white/10 text-xs sm:text-sm font-medium text-foreground hover:bg-white/[0.08] hover:border-white/20 transition-colors active:scale-[0.98]"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {(waiting || sending) && (
                <div className="flex justify-start">
                  <div className="glass rounded-2xl px-4 py-2.5 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Revizo Support is typing…
                  </div>
                </div>
              )}

              {canEscalate && !showEscalate && (
                <div className="flex justify-start pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEscalate(true);
                      const lastUser = [...messages].reverse().find((m) => m.role === "user");
                      if (lastUser && !escalateSummary) setEscalateSummary(lastUser.content);
                      if (currentSupportCategory) {
                        setEscalateCategory(currentSupportCategory as EscalationCategory);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass border border-white/10 text-xs font-medium text-foreground/90 hover:bg-white/[0.08] hover:border-white/20 transition"
                  >
                    <LifeBuoy className="h-3.5 w-3.5" /> Escalate to our team
                  </button>
                </div>
              )}

              {showEscalate && !escalated && (
                <div className="glass rounded-2xl p-4 space-y-3 border border-white/10">
                  <div className="text-sm font-semibold">Send this to the Revizo team</div>
                  <p className="text-xs text-muted-foreground">
                    This goes to the Revizo team at {REVIZO_TEAM_EMAIL}. They'll use your account or guest email to reply.
                  </p>
                  <div>
                    <label className="text-[11px] uppercase tracking-wide text-muted-foreground">Issue category</label>
                    <select
                      value={escalateCategory}
                      onChange={(e) => setEscalateCategory(e.target.value as EscalationCategory)}
                      className="mt-1 w-full bg-secondary/40 border border-border/60 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="account">Account / sign-in</option>
                      <option value="payment">Payment</option>
                      <option value="purchase_access">Purchased paper access</option>
                      <option value="technical">Technical / bug</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  {!user && (
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="Your email"
                      style={{ fontSize: 16 }}
                      className="w-full bg-secondary/40 border border-border/60 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  )}
                  <textarea
                    value={escalateSummary}
                    onChange={(e) => setEscalateSummary(e.target.value)}
                    placeholder="Briefly describe what's going wrong…"
                    rows={3}
                    className="w-full bg-secondary/40 border border-border/60 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEscalate(false)}
                      className="h-9 px-3 rounded-xl glass border border-white/10 text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={submitEscalation}
                      disabled={escalating || escalateSummary.trim().length < 3}
                      className="h-9 px-4 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-50 inline-flex items-center gap-2"
                    >
                      {escalating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Send to team
                    </button>
                  </div>
                </div>
              )}

              {escalated && ticketId && !closed && !showRating && (
                <div className="glass rounded-2xl p-4 border border-emerald-500/30 bg-emerald-500/[0.06] flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-emerald-100">Thank you, your support request has been received</div>
                    <div className="text-xs text-emerald-100/80">
                      Ticket number: <span className="font-mono">{ticketId}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Our support team will review it shortly and reply to your email.
                    </div>
                  </div>
                </div>
              )}

              {showRating && (
                <div className="glass rounded-2xl p-4 space-y-3 border border-white/10">
                  <div className="text-sm font-medium">Before you go, how was your Revizo Support experience?</div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setRating(n)} className="p-1" aria-label={`${n} star${n > 1 ? "s" : ""}`}>
                        <Star className={`h-6 w-6 ${n <= rating ? "fill-amber-300 text-amber-300" : "text-muted-foreground"}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Anything we could improve?"
                    rows={2}
                    className="w-full bg-secondary/40 border border-border/60 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button
                    onClick={submitRating}
                    disabled={rating < 1}
                    className="h-9 px-4 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-50"
                  >
                    Submit
                  </button>
                </div>
              )}
            </div>

            {!verified ? (
              <form onSubmit={verifyCaptcha} className="p-3 border-t border-border/60 space-y-2">
                <label className="text-xs text-muted-foreground">
                  Quick check to keep things spam-free: what is <span className="font-semibold text-foreground">{captcha.a} + {captcha.b}</span>?
                </label>
                <div className="flex gap-2">
                  <input
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    inputMode="numeric"
                    placeholder="Your answer"
                    style={{ fontSize: 16 }}
                    className="flex-1 bg-secondary/40 border border-border/60 rounded-xl px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button type="submit" disabled={!captchaInput.trim()} className="h-10 px-4 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-50">
                    Verify
                  </button>
                </div>
                {captchaError && <p className="text-xs text-destructive">{captchaError}</p>}
              </form>
            ) : closed ? (
              <div className="p-3 border-t border-border/60 text-center text-xs text-muted-foreground">
                Chat closed. Reopen Revizo Support anytime if you need more help.
              </div>
            ) : (
              <form
                onSubmit={(e) => { e.preventDefault(); send(input); }}
                className="p-3 border-t border-border/60 space-y-2"
              >
                {!user && messages.filter((m) => m.role === "user").length === 0 && (
                  <div>
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="Your email (so we can follow up)"
                      style={{ fontSize: 16 }}
                      className="w-full bg-secondary/40 border border-border/60 rounded-xl px-4 py-2 text-base outline-none focus:ring-2 focus:ring-primary/50"
                      disabled={sending || waiting}
                    />
                    {emailError && <p className="text-xs text-destructive mt-1">{emailError}</p>}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Account, payment, download, login or technical issue…"
                    style={{ fontSize: 16 }}
                    className="flex-1 bg-secondary/40 border border-border/60 rounded-xl px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={sending || waiting}
                  />
                  <button
                    type="submit"
                    disabled={sending || waiting || !input.trim()}
                    className="h-10 w-10 rounded-xl bg-brand-gradient flex items-center justify-center text-primary-foreground disabled:opacity-50"
                    aria-label="Send"
                  >
                    {sending || waiting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </form>
            )}

            <p className="px-4 pb-3 text-[10px] text-muted-foreground leading-relaxed">
              Revizo is not a crisis or medical service. If you feel unsafe, please call Samaritans on 116 123.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
