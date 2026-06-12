import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Send, Loader2, Sparkles, Plus, Trash2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { SupportWidget } from "@/components/revizo/SupportWidget";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import {
  listEduOwlConversations,
  getEduOwlMessages,
  sendEduOwlMessage,
  createEduOwlConversation,
  deleteEduOwlConversation,
} from "@/lib/eduowl.functions";

export const Route = createFileRoute("/_authenticated/eduowl")({
  component: EduOwlPage,
  errorComponent: ({ error }) => (
    <div className="min-h-screen bg-background pt-32 px-4 text-center text-muted-foreground">
      Couldn't load EduOwl: {error.message}
    </div>
  ),
});

type Msg = { role: "user" | "assistant"; content: string };

function EduOwlPage() {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const listConv = useServerFn(listEduOwlConversations);
  const getMsgs = useServerFn(getEduOwlMessages);
  const send = useServerFn(sendEduOwlMessage);
  const createConv = useServerFn(createEduOwlConversation);
  const delConv = useServerFn(deleteEduOwlConversation);

  const convQ = useQuery({ queryKey: ["eduowl-conversations"], queryFn: () => listConv() });
  const conversations = convQ.data?.conversations ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedId && conversations[0]) setSelectedId(conversations[0].id);
  }, [conversations, selectedId]);

  const msgsQ = useQuery({
    queryKey: ["eduowl-messages", selectedId],
    queryFn: () => getMsgs({ data: { conversationId: selectedId! } }),
    enabled: !!selectedId,
  });

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState<Msg[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages: Msg[] = [
    ...((msgsQ.data?.messages ?? []).filter((m) => m.role !== "system").map((m) => ({ role: m.role as "user" | "assistant", content: m.content }))),
    ...draft,
  ];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages.length]);

  const submit = async () => {
    const t = input.trim();
    if (!t || sending) return;
    setDraft((d) => [...d, { role: "user", content: t }]);
    setInput("");
    setSending(true);
    try {
      await ensureClerkSupabaseToken({ action: "eduowl send", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const res = await send({
        data: { conversationId: selectedId, content: t },
      });
      setSelectedId(res.conversationId);
      setDraft([]);
      await Promise.all([convQ.refetch(), msgsQ.refetch()]);
    } catch (e) {
      logProtectedActionError("eduowl send", e);
      setDraft((d) => d.slice(0, -1));
      toast.error(e instanceof Error ? e.message : "EduOwl couldn't reply");
    } finally {
      setSending(false);
    }
  };

  const newChat = async () => {
    try {
      await ensureClerkSupabaseToken({ action: "eduowl new chat", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      const { conversation } = await createConv({ data: {} });
      setSelectedId(conversation.id);
      await convQ.refetch();
    } catch (e) {
      logProtectedActionError("eduowl new chat", e);
      toast.error(e instanceof Error ? e.message : "Couldn't start a new chat");
    }
  };

  const remove = async (id: string) => {
    try {
      await ensureClerkSupabaseToken({ action: "eduowl delete chat", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await delConv({ data: { conversationId: id } });
      if (selectedId === id) setSelectedId(null);
      await convQ.refetch();
    } catch (e) {
      logProtectedActionError("eduowl delete chat", e);
      toast.error(e instanceof Error ? e.message : "Couldn't delete that chat");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-28 pb-12 px-4">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-center gap-3 flex-wrap">
            <span className="text-3xl">🦉</span>
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">EduOwl</h1>
              <p className="text-sm text-muted-foreground">Your friendly Revizo study mascot.</p>
            </div>
            <a
              href="mailto:kadominique11@gmail.com?subject=Revizo%20support%20request&body=Hi%20Revizo%20team%2C%0A%0AI%27m%20having%20a%20problem%20with%3A%0A%0A"
              className="inline-flex items-center gap-1.5 rounded-xl glass px-3 py-2 text-sm text-foreground hover:bg-white/[0.08] transition-colors"
              title="Email Revizo support"
            >
              <Mail className="h-4 w-4" /> Contact Revizo
            </a>
          </div>

          <div className="grid md:grid-cols-[260px_1fr] gap-4">
            <aside className="glass rounded-2xl p-2 h-fit max-h-[70vh] overflow-y-auto">
              <button
                onClick={newChat}
                className="w-full mb-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium py-2"
              >
                <Plus className="h-4 w-4" /> New chat
              </button>
              {conversations.map((c) => (
                <div key={c.id} className="flex items-center gap-1">
                  <button
                    onClick={() => setSelectedId(c.id)}
                    className={`flex-1 text-left rounded-xl px-3 py-2 text-sm truncate ${
                      selectedId === c.id ? "bg-white/[0.07] text-foreground" : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                    }`}
                  >
                    {c.title}
                  </button>
                  <button onClick={() => remove(c.id)} className="text-muted-foreground hover:text-destructive p-1" aria-label="Delete">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {conversations.length === 0 && <div className="p-3 text-xs text-muted-foreground">No chats yet.</div>}
            </aside>

            <section className="glass rounded-2xl flex flex-col min-h-[60vh] max-h-[75vh]">
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-10">
                    <Sparkles className="h-5 w-5 mx-auto mb-2 text-primary" />
                    Ask EduOwl to plan revision, explain a topic, or help you use Revizo safely.
                  </div>
                )}
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words ${
                      m.role === "user" ? "ml-auto bg-brand-gradient text-primary-foreground" : "bg-white/[0.06] text-foreground"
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
                  submit();
                }}
                className="border-t border-border/60 p-3 flex items-end gap-2"
              >
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  rows={1}
                  maxLength={4000}
                  placeholder="Ask EduOwl anything…"
                  className="flex-1 resize-none rounded-xl bg-white/[0.03] border border-border/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="h-10 px-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-40"
                >
                  <Send className="h-4 w-4" /> Send
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
      <Footer />
      <SupportWidget />
    </div>
  );
}
