import { useEffect, useRef, useState } from "react";
import { Send, X, Loader2, Volume2, VolumeX, Square } from "lucide-react";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { EduOwl3D } from "@/components/revizo/EduOwl3D";
import { useAuth } from "@/hooks/use-auth";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { playSendSound, playReceiveSound, playRejectSound, isMuted, setMuted } from "@/lib/sounds";
import { useSpeech } from "@/hooks/useSpeech";
import { toast } from "sonner";

const VOICE_MUTED_KEY = "revizo.eduowl.voiceMuted";



type Msg = { role: "user" | "assistant"; content: string };

/** Time-aware greeting so EduOwl feels alive, not scripted. */
function buildGreeting(name?: string | null): Msg {
  const hour = new Date().getHours();
  const salutation =
    hour < 5 ? "You're up late" :
    hour < 12 ? "Good morning" :
    hour < 17 ? "Good afternoon" :
    hour < 22 ? "Good evening" :
    "You're up late";
  const who = name ? `, ${name}` : "";
  return {
    role: "assistant",
    content:
      `${salutation}${who} 👋 I'm EduOwl, your Revizo study buddy. ` +
      `I can help with revision, homework, equations, study plans, timetables, motivation, or subject explanations. ` +
      `What would you like to work on?`,
  };
}

const STORAGE_VERSION = 2;
const INACTIVITY_MS = 10 * 60_000; // 10 minutes
const EXPIRED_MSG: Msg = {
  role: "assistant",
  content:
    "This chat session has expired due to inactivity. Start a new conversation below.",
};
type PersistedEduOwlState = {
  v: number;
  messages: Msg[];
  conversationId: string | null;
  hasGreeted: boolean;
  lastActivityAt: number;
};

function storageKey(userId: string | null | undefined) {
  return `revizo.eduowl.chat.${userId ?? "guest"}`;
}

function loadPersisted(userId: string | null | undefined): PersistedEduOwlState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedEduOwlState;
    if (parsed.v !== STORAGE_VERSION) return null;
    // Discard any conversation older than the inactivity window.
    if (!parsed.lastActivityAt || Date.now() - parsed.lastActivityAt > INACTIVITY_MS) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function EduOwlBubble() {
  const { user } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const persisted = loadPersisted(user?.id);
  const [open, setOpen] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [messages, setMessages] = useState<Msg[]>(persisted?.messages ?? []);
  const [conversationId, setConversationId] = useState<string | null>(persisted?.conversationId ?? null);
  const [hasGreeted, setHasGreeted] = useState(persisted?.hasGreeted ?? false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [voiceMuted, setVoiceMutedState] = useState(false);
  const speech = useSpeech();
  useEffect(() => {
    if (typeof window === "undefined") return;
    setVoiceMutedState(window.localStorage.getItem(VOICE_MUTED_KEY) === "1");
  }, []);
  const toggleVoiceMute = () => {
    setVoiceMutedState((v) => {
      const nv = !v;
      try { window.localStorage.setItem(VOICE_MUTED_KEY, nv ? "1" : "0"); } catch { /* ignore */ }
      if (nv) speech.stop();
      return nv;
    });
  };
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMsgRef = useRef("");
  const openRef = useRef(open);
  const lastActivityRef = useRef<number>(persisted?.lastActivityAt ?? Date.now());
  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { openRef.current = open; }, [open]);

  useEffect(() => { setMutedState(isMuted()); }, []);

  // Allow other parts of the app (e.g. the homepage EduOwl strip) to open the chat.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = () => setOpen(true);
    window.addEventListener("eduowl:open", handler);
    return () => window.removeEventListener("eduowl:open", handler);
  }, []);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, waiting]);

  // Reset the conversation to a fresh session (10-min inactivity or manual).
  const resetSession = (reason: "expired" | "manual" = "manual") => {
    abortRef.current?.abort();
    abortRef.current = null;
    setConversationId(null);
    lastMsgRef.current = "";
    setInput("");
    setSending(false);
    setWaiting(false);
    // For expired: keep the expiry notice visible and skip the auto-greeting.
    // For manual: clear everything so the greeting fires again on next open.
    setHasGreeted(reason === "expired");
    setMessages(reason === "expired" ? [EXPIRED_MSG] : []);
    lastActivityRef.current = Date.now();
  };

  // Persist EduOwl chat state per user/guest, including last-activity timestamp.
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const snapshot: PersistedEduOwlState = {
        v: STORAGE_VERSION,
        messages,
        conversationId,
        hasGreeted,
        lastActivityAt: lastActivityRef.current,
      };
      window.localStorage.setItem(storageKey(user?.id), JSON.stringify(snapshot));
    } catch {
      // ignore quota errors
    }
  }, [user?.id, messages, conversationId, hasGreeted]);

  // Bump activity when a new message arrives, and (re)arm inactivity timer.
  useEffect(() => {
    if (messages.length === 0) return;
    const last = messages[messages.length - 1];
    if (last === EXPIRED_MSG) return;
    lastActivityRef.current = Date.now();
    if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    expiryTimerRef.current = setTimeout(() => {
      resetSession("expired");
    }, INACTIVITY_MS);
    return () => {
      if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    };
  }, [messages]);

  // On (re)open, if the persisted session already expired while idle, reset.
  useEffect(() => {
    if (!open) return;
    if (Date.now() - lastActivityRef.current > INACTIVITY_MS && messages.length > 0) {
      resetSession("expired");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Greet only once per session, on first open, time-aware and personalised.
  useEffect(() => {
    if (open && !hasGreeted) {
      const name =
        (user?.user_metadata?.display_name as string | undefined)?.split(" ")[0] ||
        user?.email?.split("@")[0] ||
        null;
      setMessages([buildGreeting(name)]);
      setHasGreeted(true);
      setTimeout(() => playReceiveSound(), 200);
    }
  }, [open, hasGreeted, user]);

  if (!user) return null;

  const handleMute = () => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
  };

  const openWidget = () => {
    setOpen((v) => {
      const next = !v;
      if (next) setUnreadCount(0);
      return next;
    });
  };

  const submit = async (text: string) => {
    const t = text.trim();
    if (!t || sending || waiting) return;
    if (t === lastMsgRef.current) {
      toast.error("Looks like a duplicate, please change your message.");
      playRejectSound();
      return;
    }
    lastMsgRef.current = t;
    setMessages((m) => [...m, { role: "user", content: t }]);
    setInput("");
    playSendSound();

    setWaiting(true);
    setSending(true);
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    try {
      const { token } = await ensureClerkSupabaseToken({
        action: "eduowl bubble",
        getToken,
        isLoaded: isLoaded === true,
        isSignedIn: isSignedIn === true,
      });

      const res = await fetch("/api/eduowl/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationId, content: t }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errText = (await res.text().catch(() => "")) || "EduOwl couldn't reply just now.";
        throw new Error(errText);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantStarted = false;
      let receivedAny = false;

      const appendDelta = (delta: string) => {
        if (!assistantStarted) {
          assistantStarted = true;
          setWaiting(false);
          setMessages((m) => [...m, { role: "assistant", content: delta }]);
          playReceiveSound();
        } else {
          setMessages((m) => {
            if (!m.length) return m;
            const next = m.slice();
            const last = next[next.length - 1];
            if (last.role === "assistant") {
              next[next.length - 1] = { ...last, content: last.content + delta };
            }
            return next;
          });
        }
        if (!openRef.current) setUnreadCount((c) => c + 1);
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line) continue;
          try {
            const evt = JSON.parse(line) as
              | { type: "meta"; conversationId: string }
              | { type: "delta"; text: string }
              | { type: "done" }
              | { type: "error"; message: string };
            if (evt.type === "meta") {
              setConversationId(evt.conversationId);
            } else if (evt.type === "delta") {
              receivedAny = true;
              appendDelta(evt.text);
            } else if (evt.type === "error") {
              throw new Error(evt.message);
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message) {
              throw parseErr;
            }
          }
        }
      }

      if (!receivedAny) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: "Hoot! Couldn't think of anything. Try again?" },
        ]);
        playReceiveSound();
      }
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;
      logProtectedActionError("eduowl bubble", e);
      playRejectSound();
      toast.error(e instanceof Error ? e.message : "EduOwl couldn't reply");
    } finally {
      setWaiting(false);
      setSending(false);
      if (abortRef.current === controller) abortRef.current = null;
    }
  };


  return (
    <>
      <button
        onClick={openWidget}
        className="fixed bottom-24 right-6 z-40 flex items-center gap-2 h-12 pl-2 pr-4 rounded-full glass-strong border border-white/15 shadow-[0_8px_30px_oklch(0.6_0.27_295/0.35)] hover:scale-[1.03] transition-transform"
        aria-label="Open EduOwl"
      >
        <span className="relative flex items-center justify-center">
          <EduOwl3D size={32} interactive={false} speaking={speech.speakingId !== null} amplitude={speech.amplitude} emotion={waiting ? "thinking" : "idle"} />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold flex items-center justify-center border-2 border-background shadow"
              aria-label={`${unreadCount} unread EduOwl ${unreadCount === 1 ? "message" : "messages"}`}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </span>
        <span className="text-sm font-semibold text-foreground">EduOwl</span>
      </button>


      {open && (
        <div className="fixed z-40 glass-strong border border-border/60 flex flex-col overflow-hidden inset-x-3 bottom-[9.5rem] top-20 rounded-2xl sm:inset-x-auto sm:top-auto sm:w-[min(380px,calc(100vw-2rem))] sm:h-[min(560px,calc(100vh-12rem))] sm:max-h-[calc(100vh-12rem)] sm:right-6">

          <header className="px-4 py-3 border-b border-border/60 flex items-center gap-2">
            <EduOwl3D size={32} interactive={false} speaking={speech.speakingId !== null} amplitude={speech.amplitude} emotion={waiting ? "thinking" : speech.speakingId ? "encouraging" : "idle"} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-foreground">EduOwl</div>
              <div className="text-[11px] text-muted-foreground">
                {speech.speakingId ? "Speaking…" : waiting ? "Thinking…" : "Your Revizo study buddy"}
              </div>
            </div>
            <button onClick={toggleVoiceMute} className="text-muted-foreground hover:text-foreground p-1" aria-label={voiceMuted ? "Enable voice" : "Disable voice"} title={voiceMuted ? "Enable voice" : "Disable voice"}>
              {voiceMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button onClick={handleMute} className="text-muted-foreground hover:text-foreground p-1 text-xs" aria-label={muted ? "Unmute chat sounds" : "Mute chat sounds"} title={muted ? "Unmute chat sounds" : "Mute chat sounds"}>
              {muted ? "🔕" : "🔔"}
            </button>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground p-1" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {messages.map((m, i) => {
              const isUser = m.role === "user";
              const msgId = `msg-${i}`;
              const isSpeaking = speech.speakingId === msgId;
              const isLoading = speech.loadingId === msgId;
              const hadError = speech.errorId === msgId;
              return (
                <div key={i} className={isUser ? "flex flex-col items-end" : "flex flex-col items-start"}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words ${
                      isUser
                        ? "bg-brand-gradient text-primary-foreground whitespace-pre-wrap"
                        : "bg-white/[0.06] text-foreground eduowl-md"
                    }`}
                  >
                    {isUser ? (
                      m.content
                    ) : (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                    )}
                  </div>
                  {!isUser && !voiceMuted && m.content.trim().length > 0 && (
                    <button
                      onClick={async () => {
                        if (isSpeaking) { speech.stop(); return; }
                        try {
                          const { token } = await ensureClerkSupabaseToken({
                            action: "eduowl tts",
                            getToken,
                            isLoaded: isLoaded === true,
                            isSignedIn: isSignedIn === true,
                          });
                          await speech.speak(m.content, msgId, token);
                        } catch (err) {
                          logProtectedActionError("eduowl tts", err);
                        }
                      }}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={isSpeaking ? "Stop speech" : "Listen"}
                    >
                      {isLoading ? (
                        <><Loader2 className="h-3 w-3 animate-spin" /> Loading…</>
                      ) : isSpeaking ? (
                        <><Square className="h-3 w-3 fill-current" /> Stop</>
                      ) : hadError ? (
                        <><Volume2 className="h-3 w-3" /> Retry</>
                      ) : (
                        <><Volume2 className="h-3 w-3" /> Listen</>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
            {waiting && (
              <div className="bg-white/[0.06] text-muted-foreground rounded-2xl px-3 py-2 text-sm inline-flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" /> EduOwl is thinking…
              </div>
            )}
          </div>


          <form
            onSubmit={(e) => { e.preventDefault(); submit(input); }}
            className="border-t border-border/60 p-2 flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(input); }
              }}
              rows={1}
              maxLength={4000}
              placeholder="Ask EduOwl…"
              disabled={sending || waiting}
              style={{ fontSize: 16 }}
              className="flex-1 resize-none rounded-xl bg-white/[0.03] border border-border/60 px-3 py-2 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || waiting || !input.trim()}
              className="h-9 px-3 inline-flex items-center rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-40"
            >
              {sending || waiting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
