import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { useServerFn } from "@tanstack/react-start";
import { X, Send, Loader2, Sparkles, LifeBuoy, MessageSquarePlus, ChevronRight, Paperclip, Camera } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { AtlasIcon } from "./AtlasIcon";
import { AtlasAttachmentTray, AtlasMessageAttachments } from "./AtlasAttachmentTray";
import { useAtlasAttachments } from "./useAtlasAttachments";
import { useAuth } from "@/hooks/use-auth";
import { ATLAS_ACCEPT_ATTR, ATLAS_MAX_ATTACHMENTS, type AtlasAttachment, getAtlasGuestOwnerId } from "@/lib/atlas/attachments";
import { ATLAS_GUEST_AI_LIMIT, getGuestAiCount, guestRemaining, incrementGuestAiCount } from "@/lib/atlas/guest-limit";
import { ATLAS_OPEN_EVENT, type AtlasOpenDetail } from "@/lib/atlas/open-atlas";
import { escalateSupportTicket } from "@/lib/support-tickets.functions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Role = "user" | "assistant";
type Msg = { role: Role; content: string; id: string; attachments?: AtlasAttachment[] };
type Tab = "ai" | "support";

const AI_STORAGE = "atlas.ai.msgs";
const SUPPORT_STORAGE = "atlas.support.msgs";


const QUICK_PROMPTS = [
  { label: "Recommend a practice paper", sub: "Find the best paper for you", prompt: "Which Revizo practice paper should I try next? I want targeted GCSE revision." },
  { label: "Explain a GCSE topic", sub: "Get simple explanations", prompt: "Explain a GCSE topic to me. Ask which subject and topic first, then break it down clearly with an example." },
  { label: "Help me navigate the platform", sub: "Find features and resources", prompt: "Give me a quick tour of Revizo — what should I use first?" },
  { label: "I have a different question", sub: "Ask me anything", prompt: "" },
];

const SUPPORT_CATEGORIES: { id: "account" | "payment" | "technical" | "purchase_access" | "other"; label: string }[] = [
  { id: "account", label: "Account / Login" },
  { id: "payment", label: "Payment / Refund" },
  { id: "purchase_access", label: "Access to a Practice Paper" },
  { id: "technical", label: "Technical bug" },
  { id: "other", label: "Something else" },
];

const FAQ_ITEMS = [
  {
    q: "How do I buy a practice paper?",
    a: "Head to **Practice Papers**, pick a subject, and click **Buy**. You can pay as a guest or signed in — you'll get a download link straight after payment.",
  },
  {
    q: "Where do I find papers I've bought?",
    a: "Sign in and open **My Purchases**. Every paper you've bought (and every future one in a bundle) shows up there.",
  },
  {
    q: "Do you offer refunds?",
    a: "Practice Papers are digital downloads, so we don't offer refunds once accessed. If something's wrong with a paper, contact support in the tab above and we'll sort it.",
  },
  {
    q: "Which exam boards do you cover?",
    a: "AQA, Edexcel, OCR, WJEC/Eduqas, CCEA, Cambridge and SQA across GCSE, with A-Level coming soon.",
  },
];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

type SupportIntent = "resolved" | "thanks" | "decline" | "affirm" | "escalate" | "question" | "detail";

function detectSupportIntent(raw: string): SupportIntent {
  const t = raw.trim().toLowerCase().replace(/[.!?…]+$/g, "");
  if (!t) return "detail";

  // Escalation request — explicit ask for a human.
  if (/\b(human|agent|real person|speak to (someone|a person|support)|talk to (someone|support)|escalate|contact support)\b/.test(t)) {
    return "escalate";
  }

  // Resolution phrases.
  if (
    /\b(fixed|sorted|resolved|working now|works now|solved|all good|it works|nvm|never ?mind|no longer|no need)\b/.test(t) ||
    /^(it'?s? )?(fixed|sorted|working|resolved|done)$/.test(t)
  ) {
    return "resolved";
  }

  // Short acknowledgements / thanks.
  const thanksSet = new Set(["thanks", "thank you", "thanks!", "ty", "cheers", "appreciate it", "thank you!"]);
  if (thanksSet.has(t)) return "thanks";

  // Decline.
  const declineSet = new Set(["no", "nope", "nah", "not really", "no thanks", "no thank you"]);
  if (declineSet.has(t)) return "decline";

  // Affirmations / acknowledgements — very short.
  const affirmSet = new Set([
    "ok", "okay", "k", "kk", "yeah", "yep", "yup", "yes", "sure", "sounds good",
    "got it", "understood", "cool", "alright", "right", "makes sense", "gotcha",
  ]);
  if (affirmSet.has(t)) return "affirm";
  if (t.length <= 3) return "affirm";

  if (t.endsWith("?") || raw.trim().endsWith("?") || /^(how|why|what|when|where|can|could|would|should|do|does|is|are|will)\b/.test(t)) {
    return "question";
  }

  return "detail";
}


function loadMsgs(key: string): Msg[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

function saveMsgs(key: string, msgs: Msg[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(msgs.slice(-40)));
  } catch {
    // ignore
  }
}

export function AtlasWidget() {
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [tab, setTab] = useState<Tab>("ai");
  const { user } = useAuth();
  const { getToken, isLoaded } = useClerkAuth();

  // AI chat state
  const [aiMsgs, setAiMsgs] = useState<Msg[]>(() => loadMsgs(AI_STORAGE));
  const [aiStreaming, setAiStreaming] = useState(false);
  const [aiConvId, setAiConvId] = useState<string | null>(null);
  const [guestBlocked, setGuestBlocked] = useState(false);

  // Support state
  const [supportMsgs, setSupportMsgs] = useState<Msg[]>(() => loadMsgs(SUPPORT_STORAGE));
  const [showEscalate, setShowEscalate] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [supportForm, setSupportForm] = useState({
    name: "",
    email: "",
    category: "other" as (typeof SUPPORT_CATEGORIES)[number]["id"],
    detail: "",
  });
  const [escalationSuccess, setEscalationSuccess] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ rating: number; comment: string; submitted: boolean }>({ rating: 0, comment: "", submitted: false });
  const [aiThinking, setAiThinking] = useState(false);

  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  /** Local blob previews so sent images render instantly without public URLs. */
  const [previews, setPreviews] = useState<Record<string, string>>({});

  const getAttachToken = useCallback(async () => {
    if (!user || !isLoaded) return null;
    try {
      return await getToken();
    } catch {
      return null;
    }
  }, [user, isLoaded, getToken]);

  const attach = useAtlasAttachments(getAttachToken);

  /** Consumes ready uploads, recording local previews for sent image bubbles. */
  const takeAttachments = useCallback((): AtlasAttachment[] => {
    const ready = attach.ready;
    if (ready.length) {
      const map: Record<string, string> = {};
      for (const item of attach.items) {
        if (item.uploaded && item.previewUrl) map[item.uploaded.path] = item.previewUrl;
      }
      if (Object.keys(map).length) setPreviews((p) => ({ ...p, ...map }));
    }
    // Keep the object URLs alive for the message bubble; drop the tray items.
    attach.items.forEach((i) => {
      if (i.status !== "ready") attach.remove(i.id);
    });
    attach.clearKeepPreviews();
    return ready;
  }, [attach]);

  const escalate = useServerFn(escalateSupportTicket);


  // Guest limit check
  useEffect(() => {
    if (!user) setGuestBlocked(getGuestAiCount() >= ATLAS_GUEST_AI_LIMIT);
    else setGuestBlocked(false);
  }, [user, aiMsgs.length]);

  // Persist messages
  useEffect(() => {
    saveMsgs(AI_STORAGE, aiMsgs);
  }, [aiMsgs]);
  useEffect(() => {
    saveMsgs(SUPPORT_STORAGE, supportMsgs);
  }, [supportMsgs]);

  // Prefill support form when signed in
  useEffect(() => {
    if (user) {
      setSupportForm((f) => ({
        ...f,
        name: f.name || user.user_metadata.display_name || "",
        email: f.email || user.email || "",
      }));
    }
  }, [user]);

  // Auto-scroll
  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [aiMsgs, supportMsgs, tab, open, aiStreaming]);

  // Focus input on open / tab change
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60);
  }, [open, tab, showEscalate]);

  // External open requests (e.g. the dashboard "Ask Atlas" tile). The prefilled
  // text is placed in the composer for review, never sent automatically.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<AtlasOpenDetail>).detail ?? {};
      setTab(detail.tab ?? "ai");
      setShowEscalate(false);
      setOpen(true);
      if (detail.prefill) setInput(detail.prefill);
      setTimeout(() => {
        const el = inputRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }, 120);
    };
    window.addEventListener(ATLAS_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(ATLAS_OPEN_EVENT, onOpen);
  }, []);



  const supportAwaitingCategory = tab === "support" && supportMsgs.length === 0 && !escalationSuccess;
  const hasReadyAttachment = attach.ready.length > 0;
  const canSend =
    (input.trim().length > 0 || hasReadyAttachment) &&
    !attach.uploading &&
    !aiStreaming &&
    (tab !== "ai" || !guestBlocked) &&
    !supportAwaitingCategory;

  async function sendAi(mode: Tab = "ai", attachments: AtlasAttachment[] = [], text?: string) {
    const content = (text ?? input.trim()) || (attachments.length ? "Please take a look at what I've attached." : "");
    if (!content) return;
    if (mode === "ai" && !user && getGuestAiCount() >= ATLAS_GUEST_AI_LIMIT) {
      setGuestBlocked(true);
      return;
    }

    const setMsgs = mode === "ai" ? setAiMsgs : setSupportMsgs;
    const priorMsgs = mode === "ai" ? aiMsgs : supportMsgs;
    const userMsg: Msg = { id: uid(), role: "user", content, ...(attachments.length ? { attachments } : {}) };
    const nextMsgs = [...priorMsgs, userMsg];
    setMsgs(nextMsgs);
    setInput("");
    setAiThinking(true);


    // Natural thinking delay based on message complexity (skipped when files
    // are attached — reading them already takes a moment).
    if (!attachments.length) {
      const len = content.length;
      const base = len < 40 ? 1000 : len < 140 ? 2000 : 3000;
      const jitter = Math.random() * (len < 40 ? 1000 : len < 140 ? 2000 : 3000);
      await new Promise((r) => setTimeout(r, base + jitter));
    }

    setAiThinking(false);
    setAiStreaming(true);

    let token: string | null = null;
    if (user && isLoaded) {
      try {
        token = await getToken();
      } catch {
        token = null;
      }
    }

    try {
      const historyPayload = nextMsgs.slice(0, -1).slice(-16).map((m) => ({ role: m.role, content: m.content }));
      const res = await fetch("/api/atlas/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-atlas-guest": getAtlasGuestOwnerId(),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          content,
          mode,
          conversationId: mode === "ai" ? aiConvId : null,
          history: user && mode === "ai" ? undefined : historyPayload,
          attachments: attachments.length ? attachments : undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const msg = await res.text().catch(() => "");
        setMsgs((m) => [...m, { id: uid(), role: "assistant", content: msg || "Atlas is offline. Try again in a moment." }]);
        return;
      }

      // Count the guest message.
      if (mode === "ai" && !user) {
        const next = incrementGuestAiCount();
        if (next >= ATLAS_GUEST_AI_LIMIT) setGuestBlocked(true);
      }

      const assistantId = uid();
      setMsgs((m) => [...m, { id: assistantId, role: "assistant", content: "" }]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          const raw = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!raw) continue;
          try {
            const evt = JSON.parse(raw);
            if (evt.type === "meta" && evt.conversationId) {
              if (mode === "ai") setAiConvId(evt.conversationId);
            } else if (evt.type === "delta" && typeof evt.text === "string") {
              setMsgs((m) => m.map((x) => (x.id === assistantId ? { ...x, content: x.content + evt.text } : x)));
            }
          } catch {
            // ignore
          }
        }
      }
    } catch (e) {
      console.error("[atlas] chat error", e);
      setMsgs((m) => [...m, { id: uid(), role: "assistant", content: "Something went wrong. Please try again." }]);
    } finally {
      setAiThinking(false);
      setAiStreaming(false);
    }
  }


  function sendSupport() {
    const content = input.trim();
    if (!content) return;
    const userMsg: Msg = { id: uid(), role: "user", content };
    const priorAssistantCount = supportMsgs.filter((m) => m.role === "assistant").length;
    const priorUserCount = supportMsgs.filter((m) => m.role === "user").length;
    setSupportMsgs((m) => [...m, userMsg]);
    setInput("");
    setAiThinking(true);
    const intent = detectSupportIntent(content);
    const len = content.length;
    const base = len < 40 ? 900 : len < 140 ? 1600 : 2400;
    const delay = base + Math.random() * 1400;
    setTimeout(() => {
      let reply: string;
      if (intent === "resolved") {
        reply = "Brilliant, glad that's sorted! I'll leave things here — just come back any time if something else pops up. 👋";
      } else if (intent === "thanks") {
        reply = "You're welcome! Anything else I can help with, or shall we call it done?";
      } else if (intent === "decline") {
        reply = "No worries. If you change your mind or anything else comes up, I'm right here.";
      } else if (intent === "affirm") {
        // "yes / ok / got it" — continue naturally, don't restart or escalate.
        reply = priorAssistantCount === 0
          ? "Great — could you tell me a bit more about what's happening? Even a sentence or two helps me point you in the right direction."
          : "Great — go ahead whenever you're ready, or ask me the next thing.";
      } else if (intent === "escalate") {
        reply = "Sure — tap **Escalate to our team** just below and I'll pass everything (including this chat) straight to Revizo Support.";
      } else if (intent === "question") {
        // Genuine question: ask a targeted follow-up rather than pushing to escalate.
        reply = priorUserCount === 0
          ? "Happy to help with that. When did you first notice it, and is it happening on mobile, desktop, or both?"
          : "Got it — one more thing that'll help me narrow it down: does it happen every time, or only sometimes?";
      } else {
        // Substantive detail. Only mention escalation after a few genuine turns.
        if (priorUserCount === 0) {
          reply = "Thanks for that. Just so I've got the full picture, when did it start and what were you doing right before?";
        } else if (priorUserCount === 1) {
          reply = "Okay — have you tried refreshing, signing out and back in, or a different browser? Any of those change anything?";
        } else {
          reply = "Thanks for sticking with me. If we can't crack it here, tap **Escalate to our team** below and a real person will pick it up within 1–5 hours.";
        }
      }
      setAiThinking(false);
      setSupportMsgs((m) => [...m, { id: uid(), role: "assistant", content: reply }]);
    }, delay);
  }

  function handleSend() {
    if (!canSend) return;
    const attachments = takeAttachments();
    if (tab === "ai") {
      void sendAi("ai", attachments);
    } else if (attachments.length) {
      // Attachments go to the model so Atlas reads the screenshot/document
      // instead of asking the student to describe it.
      void sendAi("support", attachments);
    } else {
      sendSupport();
    }
  }


  function newChat() {
    if (tab === "ai") {
      setAiMsgs([]);
      setAiConvId(null);
    } else {
      setSupportMsgs([]);
      setShowEscalate(false);
      setEscalationSuccess(null);
      setFeedback({ rating: 0, comment: "", submitted: false });
    }
    setInput("");
    attach.clear();

    setTimeout(() => inputRef.current?.focus(), 40);
  }

  async function submitEscalation() {
    const email = supportForm.email.trim();
    if (!email || !supportForm.detail.trim()) {
      toast.error("Add your email and a short description so our team can help.");
      return;
    }
    setEscalating(true);
    try {
      const transcript = [...aiMsgs, ...supportMsgs]
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 3800) }));

      const summary = supportForm.detail.trim();
      const contextLine = supportForm.name ? `From: ${supportForm.name} <${email}>` : `From: ${email}`;
      const fullSummary = `${contextLine}\n\n${summary}`;

      const result = await escalate({
        data: {
          category: supportForm.category,
          summary: fullSummary,
          userEmail: email,
          transcript,
          pageUrl: typeof window !== "undefined" ? window.location.href : null,
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
        },
      });
      setEscalationSuccess(result.ticketId);
      setShowEscalate(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "We couldn't submit that. Try again shortly.";
      toast.error(msg);
    } finally {
      setEscalating(false);
    }
  }

  // Gentle nudge on the launcher when Atlas has a prompt the user hasn't seen.
  useEffect(() => {
    if (open) { setNudge(false); return; }
    const t = setTimeout(() => setNudge(true), 20_000);
    return () => clearTimeout(t);
  }, [open]);

  const activeMsgs = tab === "ai" ? aiMsgs : supportMsgs;
  const showAiEmpty = tab === "ai" && aiMsgs.length === 0;
  const showSupportEmpty = tab === "support" && supportMsgs.length === 0 && !escalationSuccess;
  const remaining = user ? Infinity : guestRemaining();

  return (
    <>
      {/* Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Atlas"
          className={`fixed bottom-5 right-5 z-[60] group flex items-center gap-2 rounded-full border border-border/60 bg-card/90 pl-2 pr-4 py-2 shadow-2xl backdrop-blur-xl transition-all hover:scale-105 hover:shadow-primary/20 ${nudge ? "atlas-nudge" : ""}`}
        >
          <span className="relative inline-flex items-center justify-center h-9 w-9 rounded-full bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] shadow-lg">
            <AtlasIcon size={22} className="text-white" />
            <span className="absolute inset-0 rounded-full bg-primary/40 blur-xl opacity-60 -z-10" />
          </span>
          <span className="text-sm font-semibold text-foreground">Atlas</span>
          {nudge && (
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
            </span>
          )}
        </button>
      )}

      {/* Panel */}
      {open && (
        <div
          className={cn(
            "fixed z-[70] flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/95 shadow-2xl backdrop-blur-xl animate-scale-in",
            "inset-x-3 bottom-3 top-auto h-[min(70dvh,560px)] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(560px,calc(100dvh-6rem))] sm:w-[400px]",

          )}
          role="dialog"
          aria-label="Atlas assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-gradient-to-b from-background/60 to-transparent px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[hsl(220_90%_35%)] via-[hsl(265_85%_45%)] to-[hsl(295_85%_45%)] shadow-lg">
                <AtlasIcon size={24} />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-semibold leading-tight text-foreground">Atlas</h2>
                <p className="text-xs text-muted-foreground">Your all-in-one assistant for Revizo.</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={newChat}
                aria-label="New chat"
                title="New chat"
                className="rounded-md p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <MessageSquarePlus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Atlas"
                className="rounded-md p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-4 pt-3">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border/60 bg-background/60 p-1">
              <TabButton active={tab === "ai"} onClick={() => setTab("ai")} icon={<Sparkles className="h-4 w-4" />} label="Atlas AI" />
              <TabButton active={tab === "support"} onClick={() => setTab("support")} icon={<LifeBuoy className="h-4 w-4" />} label="Support" />
            </div>
          </div>

          {/* Message list */}
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {showAiEmpty && (
              <AiEmptyState
                onQuick={(prompt) => {
                  if (prompt) {
                    setInput(prompt);
                    setTimeout(() => inputRef.current?.focus(), 40);
                  } else {
                    inputRef.current?.focus();
                  }
                }}
                signedIn={!!user}
                remaining={remaining}
              />
            )}

            {showSupportEmpty && (
              <SupportEmptyState
                onCategory={(id) => {
                  setSupportForm((f) => ({ ...f, category: id }));
                  const cat = SUPPORT_CATEGORIES.find((c) => c.id === id);
                  const intro: Msg = {
                    id: uid(),
                    role: "assistant",
                    content: `Got it — let's sort out **${cat?.label ?? "your issue"}**. Tell me what's happening in a couple of sentences and I'll take it from there. If we can't fix it in chat I'll escalate straight to the Revizo team.`,
                  };
                  setSupportMsgs([intro]);
                }}
              />
            )}

            {activeMsgs.map((m) => (
              <div key={m.id} className="animate-fade-in">
                <MessageBubble msg={m} previews={previews} />
              </div>
            ))}

            {(aiThinking || (aiStreaming && tab === "ai")) && (
              <TypingIndicator />
            )}
            {aiThinking && tab === "support" && <TypingIndicator />}

            {tab === "ai" && guestBlocked && !user && (
              <div className="animate-fade-in rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
                <p className="font-semibold text-foreground">You've hit your free Atlas AI limit.</p>
                <p className="mt-1 text-muted-foreground">
                  Create a free Revizo account to keep chatting, save your conversation, and get personalised revision help.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href="/sign-up"
                    className="inline-flex items-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_55%)] via-[hsl(265_85%_60%)] to-[hsl(320_85%_60%)] px-3 py-1.5 text-xs font-semibold text-white shadow hover:opacity-90"
                  >
                    Create free account
                  </a>
                  <a
                    href="/sign-in"
                    className="inline-flex items-center rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent"
                  >
                    Sign in
                  </a>
                </div>
              </div>
            )}

            {tab === "ai" && showAiEmpty && (
              <FaqAccordion />
            )}

            {tab === "support" && supportMsgs.length > 0 && !escalationSuccess && (
              <button
                type="button"
                onClick={() => setShowEscalate(true)}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/15"
              >
                <LifeBuoy className="h-4 w-4" /> Escalate to our team
              </button>
            )}

            {escalationSuccess && (
              <EscalationSuccess
                ticketId={escalationSuccess}
                feedback={feedback}
                setFeedback={setFeedback}
                onNewChat={newChat}
              />
            )}
          </div>



          {/* Escalation form overlay */}
          {showEscalate && (
            <div className="absolute inset-0 z-10 flex flex-col overflow-hidden rounded-2xl bg-card/98 backdrop-blur">
              <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
                <h3 className="text-sm font-semibold text-foreground">Escalate to Revizo Support</h3>
                <button
                  type="button"
                  onClick={() => setShowEscalate(false)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                  aria-label="Close escalation form"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                <p className="text-xs text-muted-foreground">
                  We'll email you within 1–5 hours. Your full Atlas conversation and account details are attached automatically.
                </p>
                <Field
                  label="Your name"
                  value={supportForm.name}
                  onChange={(v) => setSupportForm({ ...supportForm, name: v })}
                  placeholder="Alex Taylor"
                />
                <Field
                  label="Email address"
                  type="email"
                  required
                  value={supportForm.email}
                  onChange={(v) => setSupportForm({ ...supportForm, email: v })}
                  placeholder="you@example.com"
                />
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">Category</label>
                  <select
                    value={supportForm.category}
                    onChange={(e) => setSupportForm({ ...supportForm, category: e.target.value as typeof supportForm.category })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    {SUPPORT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">Describe the issue</label>
                  <textarea
                    value={supportForm.detail}
                    onChange={(e) => setSupportForm({ ...supportForm, detail: e.target.value })}
                    rows={5}
                    placeholder="Tell us what happened, when, and what you've already tried."
                    className="w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div className="border-t border-border/60 px-4 py-3">
                <button
                  type="button"
                  disabled={escalating}
                  onClick={() => void submitEscalation()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow hover:bg-primary/90 disabled:opacity-60"
                >
                  {escalating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  Submit to Revizo Support
                </button>
              </div>
            </div>
          )}

          {/* Composer */}
          {!showEscalate && !supportAwaitingCategory && (
            <div
              className="relative border-t border-border/60 px-3 py-3"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) attach.addFiles(e.dataTransfer.files);
              }}
            >
              {dragOver && (
                <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-primary/60 bg-primary/10 text-xs font-semibold text-primary">
                  Drop files to attach
                </div>
              )}

              <AtlasAttachmentTray items={attach.items} onRemove={attach.remove} />

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ATLAS_ACCEPT_ATTR}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) attach.addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) attach.addFiles(e.target.files);
                  e.target.value = "";
                }}
              />

              <div className="flex items-end gap-1.5 rounded-2xl border border-border/60 bg-background/80 px-2 py-2 focus-within:border-primary/60">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={tab === "ai" && guestBlocked}
                  aria-label="Attach files or photos"
                  title="Attach files, photos or documents"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-40"
                >
                  <Paperclip className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={tab === "ai" && guestBlocked}
                  aria-label="Take a photo"
                  title="Take a photo"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-40 sm:hidden"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={(e) => {
                    const files = Array.from(e.clipboardData?.files ?? []);
                    if (files.length) {
                      e.preventDefault();
                      attach.addFiles(files);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (canSend) handleSend();
                    }
                  }}
                  placeholder={tab === "ai" ? (guestBlocked ? "Sign up to keep chatting…" : "Ask Atlas anything…") : "Describe what's happening…"}
                  disabled={tab === "ai" && guestBlocked}
                  className="max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!canSend}
                  aria-label="Send"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-[hsl(285_85%_60%)] text-primary-foreground shadow transition disabled:opacity-40"
                >
                  {aiStreaming || attach.uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] text-muted-foreground">
                {attach.uploading
                  ? "Uploading your attachment…"
                  : tab === "ai"
                    ? user
                      ? `Attach up to ${ATLAS_MAX_ATTACHMENTS} images, PDFs or notes · Atlas can make mistakes.`
                      : `${remaining} free messages left · Sign in for unlimited chats`
                    : "Attach a screenshot and Atlas will read it — support chat is free and unlimited."}
              </p>
            </div>
          )}

        </div>
      )}
    </>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
        active
          ? "bg-gradient-to-br from-primary to-[hsl(285_85%_60%)] text-primary-foreground shadow"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function MessageBubble({ msg, previews }: { msg: Msg; previews?: Record<string, string> }) {
  const isUser = msg.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      {!isUser && (
        <div className="mr-2 mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_35%)] to-[hsl(285_85%_45%)]">
          <AtlasIcon size={16} />
        </div>
      )}
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed transition-all",
          isUser
            ? "bg-gradient-to-br from-[hsl(220_90%_55%)] via-[hsl(265_85%_60%)] to-[hsl(320_85%_60%)] text-white shadow-[0_4px_18px_-6px_hsl(265_85%_60%/0.6)]"
            : "bg-muted/60 text-foreground",
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{msg.content}</p>
        ) : (
          <div className="prose prose-sm dark:prose-invert prose-p:my-1.5 prose-headings:mt-2 prose-headings:mb-1 prose-ul:my-1.5 prose-code:text-xs max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content || "…"}</ReactMarkdown>
          </div>
        )}
        {msg.attachments?.length ? (
          <AtlasMessageAttachments attachments={msg.attachments} previews={previews} isUser={isUser} />
        ) : null}
      </div>
    </div>
  );
}

    </div>
  );
}

function AiEmptyState({ onQuick, signedIn, remaining }: { onQuick: (prompt: string) => void; signedIn: boolean; remaining: number }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_35%)] to-[hsl(285_85%_45%)]">
          <AtlasIcon size={18} />
        </div>
        <div className="rounded-2xl bg-muted/60 px-3.5 py-2 text-sm text-foreground">
          <p>Hi! I'm Atlas 👋</p>
          <p className="mt-0.5">How can I help you today?</p>
          {!signedIn && (
            <p className="mt-1 text-xs text-muted-foreground">You have {remaining} free messages to try me out.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q.label}
            type="button"
            onClick={() => onQuick(q.prompt)}
            className="group flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/60 px-3 py-2.5 text-left transition hover:border-primary/40 hover:bg-primary/5"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{q.label}</p>
              <p className="truncate text-xs text-muted-foreground">{q.sub}</p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
          </button>
        ))}
      </div>
    </div>
  );
}

function SupportEmptyState({ onCategory }: { onCategory: (id: (typeof SUPPORT_CATEGORIES)[number]["id"]) => void }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_35%)] to-[hsl(285_85%_45%)]">
          <AtlasIcon size={18} />
        </div>
        <div className="rounded-2xl bg-muted/60 px-3.5 py-2 text-sm text-foreground">
          <p>Hi, I'm Atlas — here to help. What do you need a hand with?</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {SUPPORT_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onCategory(c.id)}
            className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-3 py-2.5 text-left text-sm transition hover:border-primary/40 hover:bg-primary/5"
          >
            <span className="font-medium text-foreground">{c.label}</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        ))}
      </div>
      <p className="text-center text-[11px] text-muted-foreground">
        Support chat is free and unlimited — no account needed.
      </p>
    </div>
  );
}

function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <div className="mt-5 space-y-1.5">
      <p className="px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Common questions</p>
      {FAQ_ITEMS.map((item, i) => {
        const isOpen = openIdx === i;
        return (
          <div key={item.q} className="overflow-hidden rounded-xl border border-border/60 bg-background/40">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm font-medium text-foreground"
            >
              {item.q}
              <ChevronRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-transform", isOpen && "rotate-90")} />
            </button>
            {isOpen && (
              <div className="prose prose-sm dark:prose-invert max-w-none px-3 pb-3 text-muted-foreground">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.a}</ReactMarkdown>
              </div>
            )}
          </div>
        );
      })}
      <p className="mt-4 rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
        Looking for EduOwl? We've simplified things. EduOwl has retired, and everything has moved to Atlas — your new all-in-one assistant for Revizo.
      </p>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", required }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; required?: boolean }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-foreground">
        {label} {required && <span className="text-primary">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
      />
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 animate-fade-in">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_35%)] to-[hsl(285_85%_45%)]">
        <AtlasIcon size={16} />
      </div>
      <div className="flex items-center gap-1.5 rounded-2xl bg-muted/60 px-3 py-2.5">
        <span className="sr-only">Atlas is typing</span>
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/60 animate-bounce [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/60 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-foreground/60 animate-bounce" />
        <span className="ml-1.5 text-[11px] text-muted-foreground">Atlas is typing…</span>
      </div>
    </div>
  );
}

function EscalationSuccess({
  ticketId,
  feedback,
  setFeedback,
  onNewChat,
}: {
  ticketId: string;
  feedback: { rating: number; comment: string; submitted: boolean };
  setFeedback: (f: { rating: number; comment: string; submitted: boolean }) => void;
  onNewChat: () => void;
}) {
  return (
    <div className="animate-fade-in space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 text-sm">
      <div>
        <p className="font-semibold text-foreground">Support request submitted — chat closed.</p>
        <p className="mt-1 text-muted-foreground">
          Reference: <span className="font-mono">{ticketId}</span>. We'll reply by email within 1–5 hours.
        </p>
      </div>

      {!feedback.submitted ? (
        <div className="rounded-lg border border-border/60 bg-background/60 p-3">
          <p className="text-xs font-semibold text-foreground">How was your Atlas experience?</p>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setFeedback({ ...feedback, rating: n })}
                className={cn(
                  "text-xl leading-none transition-transform hover:scale-110",
                  n <= feedback.rating ? "text-yellow-400" : "text-muted-foreground/40",
                )}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={feedback.comment}
            onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
            rows={2}
            placeholder="Anything we could do better? (optional)"
            className="mt-2 w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
          />
          <button
            type="button"
            disabled={feedback.rating === 0}
            onClick={() => {
              try {
                const key = "atlas.support.feedback";
                const prev = JSON.parse(window.localStorage.getItem(key) ?? "[]");
                prev.push({ ticketId, rating: feedback.rating, comment: feedback.comment, at: Date.now() });
                window.localStorage.setItem(key, JSON.stringify(prev.slice(-20)));
              } catch {}
              setFeedback({ ...feedback, submitted: true });
              toast.success("Thanks for the feedback!");
            }}
            className="mt-2 inline-flex items-center rounded-lg bg-gradient-to-br from-[hsl(220_90%_55%)] via-[hsl(265_85%_60%)] to-[hsl(320_85%_60%)] px-3 py-1.5 text-xs font-semibold text-white shadow disabled:opacity-40"
          >
            Submit feedback
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Thanks — your feedback helps us make Atlas better.</p>
      )}

      <button
        type="button"
        onClick={onNewChat}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-accent"
      >
        <MessageSquarePlus className="h-4 w-4" /> Start a new chat
      </button>
    </div>
  );
}
