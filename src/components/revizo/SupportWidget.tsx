import { useEffect, useRef, useState } from "react";
import { Heart, X, Send, Sparkles, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useServerFn } from "@tanstack/react-start";
import { sendChat } from "@/lib/chat.functions";
import { quotes } from "@/lib/exam-data";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

const quickPrompts = [
  "I'm scared I'm going to fail",
  "Help me make a revision plan",
  "I feel behind — where do I start?",
  "Motivate me for 10 minutes",
  "Panic mode: exam is tomorrow",
];

const STORAGE_KEY = "revizo-chat-history";

function makeCaptcha() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 2;
  return { a, b, answer: a + b };
}

export function SupportWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [verified, setVerified] = useState(false);
  const [captcha, setCaptcha] = useState(() => makeCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaError, setCaptchaError] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const lastSentAt = useRef(0);
  const lastSentText = useRef("");
  const chat = useServerFn(sendChat);
  const scrollRef = useRef<HTMLDivElement>(null);
  const quote = quotes[new Date().getDate() % quotes.length];

  useEffect(() => {
    try {
      const raw = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) setMessages(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    } catch { /* ignore */ }
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    if (!verified) {
      setCaptchaError("Please complete the verification before sending your message.");
      return;
    }
    if (trimmed.length < 2) {
      toast.error("Please write a real message.");
      return;
    }
    // Block messages that are only repeated characters / random gibberish (e.g. "ffff", "....").
    if (/^(.)\1{3,}$/.test(trimmed) || /^[^a-zA-Z0-9]+$/.test(trimmed)) {
      toast.error("Please write a proper question so we can help.");
      return;
    }
    const now = Date.now();
    if (trimmed === lastSentText.current && now - lastSentAt.current < 30_000) {
      toast.error("Looks like a duplicate — please wait a moment before resending.");
      return;
    }
    if (now - lastSentAt.current < 1500) {
      toast.error("Slow down a touch — try again in a second.");
      return;
    }
    // For first message from a logged-out user, require a valid email so we can follow up.
    const firstMessage = messages.length === 0;
    if (!user && firstMessage) {
      const email = guestEmail.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setEmailError("Please enter a valid email so we can follow up.");
        return;
      }
      setEmailError(null);
    }

    // Prepend a small context block on the first message so the model (and the
    // operator reading the chat in console) has page URL, auth state and contact.
    let payload = trimmed;
    if (firstMessage && typeof window !== "undefined") {
      const ctx = [
        `Page: ${window.location.href}`,
        `Signed in: ${user ? "yes" : "no"}`,
        user ? `User ID: ${user.id}` : `Contact email: ${guestEmail.trim()}`,
        user?.email ? `User email: ${user.email}` : null,
        `When: ${new Date().toISOString()}`,
      ].filter(Boolean).join("\n");
      payload = `[Context]\n${ctx}\n\n[Message]\n${trimmed}`;
    }

    const next: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(next);
    setInput("");
    setSending(true);
    lastSentText.current = trimmed;
    lastSentAt.current = now;
    try {
      const { reply } = await chat({ data: { content: payload } });
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      console.error("[support chat]", e);
      const msg = e instanceof Error ? e.message : "Something went wrong. Please try again in a moment.";
      toast.error(msg);
    } finally {
      setSending(false);
    }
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
    }
  };

  const isSignedIn = !!user;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`fixed bottom-6 z-40 h-14 w-14 rounded-full bg-brand-gradient text-primary-foreground shadow-[0_8px_40px_oklch(0.6_0.27_295/0.5)] animate-pulse-glow flex items-center justify-center hover:scale-105 transition-transform ${isSignedIn ? "left-6" : "right-6"}`}
        aria-label="Open Revizo Support"
      >
        <Heart className="h-6 w-6" />
      </button>

      {open && (
        <div className={`fixed inset-0 z-50 flex items-end md:items-center p-0 md:p-4 bg-background/40 backdrop-blur-sm ${isSignedIn ? "md:justify-start" : "md:justify-end"}`} onClick={() => setOpen(false)}>
          <div
            className={`glass-strong rounded-t-3xl md:rounded-3xl w-full md:w-[440px] md:max-h-[80vh] h-[88vh] md:h-[640px] flex flex-col animate-fade-up overflow-hidden ${isSignedIn ? "md:ml-6" : "md:mr-6"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-border/60">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-brand-gradient flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-primary-foreground" />
                </div>
                <div>
                  <div className="font-semibold leading-tight">Revizo Support</div>
                  <div className="text-xs text-success flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" /> Usually replies in seconds
                  </div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="h-8 w-8 rounded-lg glass flex items-center justify-center" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <>
                  <div className="glass rounded-2xl p-4">
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Quote of the day</div>
                    <p className="mt-2 text-sm italic">"{quote.q}"</p>
                    <p className="mt-1 text-xs text-muted-foreground">— {quote.a}</p>
                  </div>
                  <div className="glass rounded-2xl p-4 text-sm">
                    Hey 👋 I'm Revizo Support. Ask me about revision, login problems, payments, missing downloads or anything Revizo. Heads up: Revizo digital products are <span className="font-semibold text-foreground">non-refundable</span> once purchased — but if a payment went wrong or your download didn't arrive, tell me and we'll sort it.
                  </div>
                </>
              )}

              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-brand-gradient text-primary-foreground"
                      : "glass"
                  }`}>
                    {m.content}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="glass rounded-2xl px-4 py-2.5 text-sm flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
                  </div>
                </div>
              )}
            </div>

            {messages.length === 0 && verified && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {quickPrompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => send(p)}
                    className="text-xs px-3 py-1.5 rounded-full glass hover:bg-secondary/70 transition-colors"
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}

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
                  <button
                    type="submit"
                    disabled={!captchaInput.trim()}
                    className="h-10 px-4 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-50"
                  >
                    Verify
                  </button>
                </div>
                {captchaError && <p className="text-xs text-destructive">{captchaError}</p>}
              </form>
            ) : (
              <form
                onSubmit={(e) => { e.preventDefault(); send(input); }}
                className="p-3 border-t border-border/60 space-y-2"
              >
                {!user && messages.length === 0 && (
                  <div>
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="Your email (so we can follow up)"
                      className="w-full bg-secondary/40 border border-border/60 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                      disabled={sending}
                    />
                    {emailError && <p className="text-xs text-destructive mt-1">{emailError}</p>}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about revision, login, payments, downloads…"
                    className="flex-1 bg-secondary/40 border border-border/60 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={sending}
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    className="h-10 w-10 rounded-xl bg-brand-gradient flex items-center justify-center text-primary-foreground disabled:opacity-50"
                    aria-label="Send"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </div>
              </form>
            )}

            <p className="px-4 pb-3 text-[10px] text-muted-foreground leading-relaxed">
              Revizo is not a crisis or medical service. If you feel unsafe, please speak to a trusted adult or call Samaritans on 116 123.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
