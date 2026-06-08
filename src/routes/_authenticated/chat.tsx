import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Send, Image as ImageIcon, AlertTriangle, Loader2, Users, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/revizo/Navbar";
import { Footer } from "@/components/revizo/Footer";
import { ensureClerkSupabaseToken, logProtectedActionError } from "@/integrations/clerk/token-bridge";
import { supabase } from "@/integrations/supabase/client";
import {
  listChatGroups,
  listChatMessages,
  sendChatMessage,
  getChatStatus,
  getChatImageUploadUrl,
  getChatImageDownloadUrl,
} from "@/lib/group-chat.functions";

export const Route = createFileRoute("/_authenticated/chat")({
  component: ChatPage,
  errorComponent: ({ error }) => (
    <div className="min-h-screen bg-background pt-32 px-4 text-center text-muted-foreground">
      Couldn't load chat: {error.message}
    </div>
  ),
});

type GroupRow = { id: string; name: string; qualification: string; subject: string; exam_board: string };
type MessageRow = {
  id: string;
  group_id: string;
  user_id: string;
  content: string;
  image_path: string | null;
  flagged: boolean;
  visible: boolean;
  created_at: string;
  author: { username: string | null; display_name: string | null; avatar_url: string | null } | null;
};

function ChatPage() {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const qc = useQueryClient();
  const fetchGroups = useServerFn(listChatGroups);
  const fetchStatus = useServerFn(getChatStatus);
  const fetchMessages = useServerFn(listChatMessages);
  const sendMsg = useServerFn(sendChatMessage);
  const getUpload = useServerFn(getChatImageUploadUrl);
  const getDownload = useServerFn(getChatImageDownloadUrl);

  const groupsQ = useQuery({ queryKey: ["chat-groups"], queryFn: () => fetchGroups() });
  const statusQ = useQuery({ queryKey: ["chat-status"], queryFn: () => fetchStatus() });

  const groups = (groupsQ.data?.groups ?? []) as GroupRow[];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedId && groups.length) setSelectedId(groups[0].id);
  }, [groups, selectedId]);

  const messagesQ = useQuery({
    queryKey: ["chat-messages", selectedId],
    queryFn: () => fetchMessages({ data: { groupId: selectedId!, limit: 80 } }),
    enabled: !!selectedId,
  });

  // Realtime: invalidate on new messages in this group
  useEffect(() => {
    if (!selectedId) return;
    const channel = supabase
      .channel(`chat_messages_${selectedId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages", filter: `group_id=eq.${selectedId}` },
        () => qc.invalidateQueries({ queryKey: ["chat-messages", selectedId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedId, qc]);

  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState<{ path: string; localUrl: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = (messagesQ.data?.messages ?? []) as MessageRow[];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId || (!input.trim() && !pendingImage)) return;
      const content = input.trim() || "(image)";
      const { token } = await ensureClerkSupabaseToken({ action: "group chat send", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await supabase.auth.setSession({ access_token: token, refresh_token: token });
      await sendMsg({
        data: { groupId: selectedId, content, imagePath: pendingImage?.path ?? null },
      });
    },
    onSuccess: () => {
      setInput("");
      setPendingImage(null);
      qc.invalidateQueries({ queryKey: ["chat-messages", selectedId] });
      qc.invalidateQueries({ queryKey: ["chat-status"] });
    },
    onError: (e) => {
      logProtectedActionError("group chat send", e);
      toast.error(e instanceof Error ? e.message : "Failed to send");
    },
  });

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return toast.error("Only images allowed");
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5MB");
    const ext = (file.name.split(".").pop() || "png").toLowerCase().replace("jpeg", "jpg");
    setUploading(true);
    try {
      const { token } = await ensureClerkSupabaseToken({ action: "group chat upload", getToken, isLoaded: isLoaded === true, isSignedIn: isSignedIn === true });
      await supabase.auth.setSession({ access_token: token, refresh_token: token });
      const { path, signedUrl } = await getUpload({
        data: { contentType: file.type as `image/${string}`, ext: ext as "png" | "jpg" | "jpeg" | "webp" | "gif" },
      });
      const up = await fetch(signedUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!up.ok) throw new Error("Upload failed");
      setPendingImage({ path, localUrl: URL.createObjectURL(file) });
    } catch (e) {
      logProtectedActionError("group chat upload", e);
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const activeGroup = useMemo(() => groups.find((g) => g.id === selectedId) ?? null, [groups, selectedId]);
  const ban = statusQ.data?.activeBan;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-28 pb-12 px-4">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Group chat</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Talk to other students in your qualification, subject and exam board. Be kind. Be safe. EduOwl is watching 🦉.
            </p>
          </div>

          {groupsQ.data?.needsOnboarding && (
            <div className="glass rounded-2xl p-6 text-center">
              <Users className="h-8 w-8 mx-auto text-primary" />
              <p className="mt-3 text-foreground">Pick your qualification, exam board and subjects in onboarding to unlock chat.</p>
              <a href="/onboarding" className="mt-4 inline-block rounded-full bg-brand-gradient px-5 py-2 text-sm font-medium text-primary-foreground">
                Finish onboarding
              </a>
            </div>
          )}

          {ban && (
            <div className="mb-4 glass-strong rounded-xl border border-destructive/40 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-foreground">You're banned from chat</div>
                <div className="text-muted-foreground">
                  Reason: {ban.reason}
                  {ban.banned_until && ` · until ${new Date(ban.banned_until).toLocaleString()}`}
                </div>
              </div>
            </div>
          )}

          {!groupsQ.data?.needsOnboarding && (
            <div className="grid md:grid-cols-[260px_1fr] gap-4">
              {/* Group list */}
              <aside className="glass rounded-2xl p-2 h-fit max-h-[70vh] overflow-y-auto">
                {groupsQ.isLoading && <div className="p-4 text-sm text-muted-foreground">Loading…</div>}
                {!groupsQ.isLoading && groups.length === 0 && (
                  <div className="p-4 text-sm text-muted-foreground">No groups match your profile yet.</div>
                )}
                {groups.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setSelectedId(g.id)}
                    className={`block w-full text-left rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      selectedId === g.id
                        ? "bg-white/[0.07] text-foreground"
                        : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                    }`}
                  >
                    <div className="font-medium">{g.subject}</div>
                    <div className="text-[11px] uppercase tracking-wide opacity-70">
                      {g.qualification} · {g.exam_board}
                    </div>
                  </button>
                ))}
              </aside>

              {/* Messages */}
              <section className="glass rounded-2xl flex flex-col min-h-[60vh] max-h-[75vh]">
                <header className="border-b border-border/60 px-4 py-3">
                  <div className="font-semibold text-foreground">{activeGroup?.name ?? "Select a group"}</div>
                </header>

                <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                  {messagesQ.isLoading && <div className="text-sm text-muted-foreground">Loading messages…</div>}
                  {!messagesQ.isLoading && messages.length === 0 && (
                    <div className="text-sm text-muted-foreground text-center py-8">No messages yet. Say hi 👋</div>
                  )}
                  {messages.map((m) => (
                    <MessageItem key={m.id} m={m} getDownloadUrl={(p) => getDownload({ data: { path: p } })} />
                  ))}
                </div>

                {/* Composer */}
                <div className="border-t border-border/60 p-3">
                  {pendingImage && (
                    <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <img src={pendingImage.localUrl} alt="" className="h-12 w-12 rounded-md object-cover border border-border/60" />
                      <button className="underline" onClick={() => setPendingImage(null)}>
                        remove
                      </button>
                    </div>
                  )}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!ban) sendMutation.mutate();
                    }}
                    className="flex items-end gap-2"
                  >
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f);
                        if (fileRef.current) fileRef.current.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={!!ban || uploading}
                      className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-border/60 bg-white/[0.03] hover:bg-white/[0.06] disabled:opacity-40"
                      aria-label="Attach image"
                    >
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                    </button>
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (!ban) sendMutation.mutate();
                        }
                      }}
                      rows={1}
                      maxLength={1000}
                      placeholder={ban ? "Chat disabled" : "Send a message…"}
                      disabled={!!ban}
                      className="flex-1 resize-none rounded-xl bg-white/[0.03] border border-border/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-40"
                    />
                    <button
                      type="submit"
                      disabled={!!ban || sendMutation.isPending || (!input.trim() && !pendingImage)}
                      className="h-10 px-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-medium disabled:opacity-40"
                    >
                      {sendMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Send
                    </button>
                  </form>
                  <div className="mt-2 text-[11px] text-muted-foreground flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Messages are moderated. Bullying, personal info or leaked papers will be removed.
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

function MessageItem({
  m,
  getDownloadUrl,
}: {
  m: MessageRow;
  getDownloadUrl: (p: string) => Promise<{ url: string }>;
}) {
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  useEffect(() => {
    if (m.image_path) {
      getDownloadUrl(m.image_path).then((r) => setImgUrl(r.url)).catch(() => {});
    }
  }, [m.image_path, getDownloadUrl]);

  const name = m.author?.display_name || m.author?.username || "Student";
  const time = new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="flex gap-3">
      <div className="h-8 w-8 shrink-0 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold inline-flex items-center justify-center">
        {name.slice(0, 1).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium text-foreground">{name}</span>
          <span className="text-[11px] text-muted-foreground">{time}</span>
          {!m.visible && (
            <span className="text-[10px] uppercase tracking-wide text-destructive">hidden — flagged</span>
          )}
        </div>
        <div className="text-sm text-foreground/90 whitespace-pre-wrap break-words">{m.content}</div>
        {imgUrl && (
          <img src={imgUrl} alt="" className="mt-1.5 max-h-60 rounded-lg border border-border/60" />
        )}
      </div>
    </div>
  );
}
