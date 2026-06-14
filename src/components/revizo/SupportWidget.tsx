import { useEffect, useRef, useState, useCallback } from "react";
import { X, Send, Loader2, Volume2, VolumeX, Star } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { sendChat } from "@/lib/chat.functions";
import { createSupportTicket, submitSupportRating } from "@/lib/support-tickets.functions";
import { Logo } from "@/components/revizo/Logo";
import { playSendSound, playReceiveSound, playRejectSound, isMuted, setMuted } from "@/lib/sounds";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant" | "system"; content: string };

const SOLVED_RE = /\b(thanks|thank you|cheers|sorted|fixed|done|that worked|problem solved|all good|ok thanks|okay thanks)\b/i;
const INACTIVITY_MS = 5 * 60_000;
const SPAM_LIMIT = 3;
const SPAM_COOLDOWN_MS = 30_000;

function makeCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 2;
  return { a, b, answer: a + b };
}

function isLowQuality(text: string): boolean {
  const t = text.trim();
  if (t.length < 2) return true;
  if (/^(.)\1{3,}$/.test(t)) return true;
  if (/^[^a-zA-Z0-9]+$/.test(t)) return true;
  return false;
}

export function SupportWidget() {
  const { user } = useAuth();
  const isSignedIn = !!user;
  const [open, setOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [waiting, setWaiting] = useState(false); // typing delay window
  const [messages, setMessages] = useState<Msg[]>([]);
  const [verified, setVerified] = useState(false);
  const [captcha, setCaptcha] = useState(() => makeCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [closureReason, setClosureReason] = useState<"solved" | "inactive" | null>(null);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);

  const spamCount = useRef(0);
  const lastMsgRef = useRef("");
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chat = useServerFn(sendChat);
  const mkTicket = useServerFn(createSupportTicket);
  const rateTicket = useServerFn(submitSupportRating);

  useEffect(() => { setMutedState(isMuted()); }, []);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, waiting]);

  const greeting = (): Msg[] => {
    const warn = isSignedIn
      ? "Revizo Support is only for website, account, payment, download, and technical issues. For revision help, homework, equations, study questions, or timetable help, please use EduOwl instead."
      : "Revizo Support is only for website, account, payment, download, and technical issues. For revision help, homework, equations, study questions, or timetable help, please log in to use EduOwl.";
    return [
      { role: "system", content: warn },
      { role: "assistant", content: "Hello, welcome to Revizo Support. How can I help with your account, payment, download, login, or technical issue today?" },
    ];
  };

  const resetInactivity = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    if (!open || closed || !verified) return;
    inactivityTimer.current = setTimeout(() => {
      setMessages((m) => [...m, { role: "assistant", content: "I'll close this support chat for now because there hasn't been any activity. You can reopen Revizo Support anytime if you still need help." }]);
      setClosureReason("inactive");
      setClosed(true);
      if (ticketId) setShowRating(true);
    }, INACTIVITY_MS);
  }, [open, closed, verified, ticketId]);

  useEffect(() => { resetInactivity(); return () => { if (inactivityTimer.current) clearTimeout(inactivityTimer.current); }; }, [resetInactivity, messages.length]);

  // Greeting on open
  const openWidget = () => {
    setOpen(true);
    if (messages.length === 0 && verified) {
      setMessages(greeting());
      setTimeout(() => playReceiveSound(), 200);
    }
  };
  useEffect(() => {
    if (open && verified && messages.length === 0) {
      setMessages(greeting());
      setTimeout(() => playReceiveSound(), 200);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, verified]);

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
      setCaptchaError("That's not quite right — try again.");
      setCaptcha(makeCaptcha());
      setCaptchaInput("");
      playRejectSound();
    }
  };

  const submitRating = async () => {
    if (!ticketId || rating < 1) return;
    try {
      await rateTicket({ data: { ticketId, rating, feedback: feedback.trim() || null, closureReason: closureReason ?? undefined } });
      toast.success("Thanks for your feedback.");
      setShowRating(false);
      setTimeout(() => setOpen(false), 800);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save your rating.");
    }
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || waiting || closed) return;

    if (Date.now() < cooldownUntil) {
      toast.error("Please wait a moment before sending again.");
      playRejectSound();
      return;
    }

    // Spam detection
    const dupe = trimmed === lastMsgRef.current;
    if (isLowQuality(trimmed) || dupe) {
      spamCount.current += 1;
      if (spamCount.current >= SPAM_LIMIT) {
        setMessages((m) => [...m, { role: "user", content: trimmed }, { role: "assistant", content: "Please avoid sending repeated or spam messages. Revizo Support is only for genuine website, account, payment, download, and technical issues." }]);
        setCooldownUntil(Date.now() + SPAM_COOLDOWN_MS);
        spamCount.current = 0;
        playRejectSound();
        return;
      }
      playRejectSound();
      toast.error("Please write a proper question so we can help.");
      return;
    }
    spamCount.current = 0;
    lastMsgRef.current = trimmed;

    // Logged-out first message: require email
    const firstMessage = messages.filter((m) => m.role === "user").length === 0;
    if (!user && firstMessage) {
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

    // Create ticket on the very first user message
    if (firstMessage) {
      try {
        const pageUrl = typeof window !== "undefined" ? window.location.href : null;
        const userAgent = typeof navigator !== "undefined" ? navigator.userAgent : null;
        const res = await mkTicket({
          data: {
            message: trimmed,
            userEmail: user?.email || guestEmail.trim() || null,
            userId: user?.id || null,
            pageUrl,
            userAgent,
            quickCheckPassed: true,
          },
        });
        setTicketId(res.ticketId);
        setMessages((m) => [...m, { role: "assistant", content: `Thanks — Revizo Support has received your message. Your ticket ID is ${res.ticketId}.` }]);
        playReceiveSound();
      } catch (e) {
        playRejectSound();
        toast.error(e instanceof Error ? e.message : "Could not create your ticket.");
        return;
      }
    }

    // Typing delay + AI reply
    setWaiting(true);
    const delay = 2500 + Math.random() * 1000;
    await new Promise((r) => setTimeout(r, delay));
    setSending(true);
    try {
      const { reply } = await chat({ data: { content: trimmed } });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      playReceiveSound();

      // Solved detection
      if (SOLVED_RE.test(trimmed)) {
        setTimeout(() => {
          setMessages((m) => [...m, { role: "assistant", content: "Glad I could help. I'll close this support chat now, but you can reopen Revizo Support anytime if you need more help." }]);
          setClosureReason("solved");
          setClosed(true);
          if (ticketId) setShowRating(true);
        }, 800);
      }
    } catch (e) {
      playRejectSound();
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again in a moment.");
    } finally {
      setWaiting(false);
      setSending(false);
    }
  };

  return (
    <>
      <button
        onClick={openWidget}
        className={`fixed bottom-6 z-40 inline-flex items-center gap-2 h-12 pl-2 pr-4 rounded-full glass-strong border border-white/15 shadow-[0_8px_30px_oklch(0.6_0.27_295/0.35)] hover:scale-[1.03] transition-transform ${isSignedIn ? "left-6" : "right-6"}`}
        aria-label="Open Revizo Support"
      >
        <span className="h-9 w-9 rounded-full bg-white/[0.06] flex items-center justify-center">
          <Logo size={22} />
        </span>
        <span className="text-sm font-semibold text-foreground">Support</span>
      </button>

      {open && (
        <div className={`fixed inset-0 z-50 flex items-end md:items-center p-0 md:p-4 bg-background/40 backdrop-blur-sm ${isSignedIn ? "md:justify-start" : "md:justify-end"}`} onClick={closeWidget}>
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
                <button onClick={handleMute} className="h-8 w-8 rounded-lg glass flex items-center justify-center" aria-label={muted ? "Unmute sounds" : "Mute sounds"} title={muted ? "Unmute" : "Mute"}>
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

              {(waiting || sending) && (
                <div className="flex justify-start">
                  <div className="glass rounded-2xl px-4 py-2.5 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Revizo Support is typing…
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
                    className="flex-1 bg-secondary/40 border border-border/60 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/50"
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
                      className="w-full bg-secondary/40 border border-border/60 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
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
                    className="flex-1 bg-secondary/40 border border-border/60 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/50"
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
