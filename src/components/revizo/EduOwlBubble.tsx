import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, X, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Link } from "@tanstack/react-router";
import { sendEduOwlMessage } from "@/lib/eduowl.functions";
import { EduOwl3D } from "@/components/revizo/EduOwl3D";
import { useAuth } from "@/hooks/use-auth";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { toast } from "sonner";

type Msg = { role: "user" | "assistant"; content: string };

export function EduOwlBubble() {
  const { user } = useAuth();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const send = useServerFn(sendEduOwlMessage);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  if (!user) return null;

  const submit = async (text: string) => {
    const t = text.trim();
    if (!t || sending) return;
    setMessages((m) => [...m, { role: "user", content: t }]);
    setInput("");
    setSending(true);
    try {
      await ensureClerkSupabaseToken({ action: "eduowl bubble", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const res = await send({
        data: { conversationId, history: messages.slice(-20), content: t },
      });
      setConversationId(res.conversationId);
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch (e) {
      logProtectedActionError("eduowl bubble", e);
      toast.error(e instanceof Error ? e.message : "EduOwl couldn't reply");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 h-16 w-16 rounded-full inline-flex items-center justify-center hover:scale-110 transition-transform"
        aria-label="Open EduOwl"
      >
        <EduOwl3D size={64} interactive={false} />
      </button>

      {open && (
        <div className="fixed z-40 glass-strong border border-border/60 flex flex-col overflow-hidden inset-x-3 bottom-24 top-20 rounded-2xl sm:inset-x-auto sm:right-5 sm:top-auto sm:w-[min(380px,calc(100vw-2rem))] sm:h-[min(560px,calc(100vh-12rem))] sm:max-h-[calc(100vh-12rem)]">
          <header className="px-4 py-3 border-b border-border/60 flex items-center gap-2">
            <EduOwl3D size={32} interactive={false} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-foreground">EduOwl</div>
              <div className="text-[11px] text-muted-foreground">Your Revizo study buddy</div>
            </div>
            <Link to="/eduowl" className="text-[11px] text-primary hover:underline">
              Full chat
            </Link>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
            {messages.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-6">
                <Sparkles className="h-5 w-5 mx-auto mb-2 text-primary" />
                Ask me about revision, your timetable, or how to use Revizo safely.
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                  m.role === "user"
                    ? "ml-auto bg-brand-gradient text-primary-foreground"
                    : "bg-white/[0.06] text-foreground"
                }`}
              >
                {m.content}
              </div>
            ))}
            {sending && (
              <div className="bg-white/[0.06] text-muted-foreground rounded-2xl px-3 py-2 text-sm inline-flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" /> EduOwl is thinking…
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="border-t border-border/60 p-2 flex items-end gap-2"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(input);
                }
              }}
              rows={1}
              maxLength={4000}
              placeholder="Ask EduOwl…"
              className="flex-1 resize-none rounded-xl bg-white/[0.03] border border-border/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="h-9 px-3 inline-flex items-center rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
