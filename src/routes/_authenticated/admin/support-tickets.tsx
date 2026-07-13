import { useEffect, useState, useCallback } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, ShieldCheck, ArrowLeft, RefreshCw, LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/revizo/Navbar";
import { getMyAdminStatus } from "@/lib/email/preferences.functions";
import { listSupportTickets, updateSupportTicketStatus } from "@/lib/support-admin.functions";

export const Route = createFileRoute("/_authenticated/admin/support-tickets")({
  head: () => ({ meta: [{ title: "Admin · Support tickets, Revizo" }] }),
  component: SupportTicketsAdminPage,
});

type Ticket = {
  ticket_id: string;
  user_id: string | null;
  user_email: string | null;
  logged_in: boolean;
  message: string;
  page_url: string | null;
  status: string;
  email_sent: boolean;
  rating: number | null;
  feedback: string | null;
  closure_reason: string | null;
  created_at: string;
  updated_at: string;
};

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "escalating", label: "Escalating…" },
  { value: "awaiting_admin_response", label: "Awaiting admin response" },
  { value: "escalation_failed", label: "Escalation failed" },
  { value: "pending_admin_response", label: "Open" },
  { value: "needs_human", label: "Needs human (legacy)" },
  { value: "in_progress", label: "In progress" },
  { value: "closed", label: "Closed / resolved" },
] as const;

function statusPill(status: string) {
  const map: Record<string, string> = {
    pending_admin_response: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    awaiting_admin_response: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    needs_human: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    escalating: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30 animate-pulse",
    escalation_failed: "bg-red-500/15 text-red-300 border-red-500/30",
    in_progress: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    closed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  };
  const label = STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
  return <span className={`text-[11px] px-2 py-0.5 rounded-full border ${map[status] ?? "bg-white/10 border-white/20"}`}>{label}</span>;
}

function SupportTicketsAdminPage() {
  const navigate = useNavigate();
  const fetchAdmin = useServerFn(getMyAdminStatus);
  const list = useServerFn(listSupportTickets);
  const update = useServerFn(updateSupportTicketStatus);

  const [status, setStatus] = useState<"loading" | "ok" | "denied">("loading");
  const [filter, setFilter] = useState<(typeof STATUS_OPTIONS)[number]["value"]>("all");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAdmin()
      .then((r) => setStatus(r?.isAdmin ? "ok" : "denied"))
      .catch(() => setStatus("denied"));
  }, [fetchAdmin]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list({ data: { status: filter, limit: 100 } });
      setTickets(res.tickets as Ticket[]);
    } catch {
      toast.error("Could not load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [filter, list]);

  useEffect(() => {
    if (status === "ok") void refresh();
  }, [status, refresh]);

  const changeStatus = async (ticketId: string, next: string) => {
    setSavingId(ticketId);
    try {
      await update({ data: { ticketId, status: next as "pending_admin_response" | "awaiting_admin_response" | "needs_human" | "escalating" | "escalation_failed" | "in_progress" | "closed" } });
      setTickets((rows) => rows.map((t) => (t.ticket_id === ticketId ? { ...t, status: next } : t)));
      toast.success("Ticket updated.");
    } catch {
      toast.error("Could not update ticket.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="container max-w-5xl pt-28 pb-20">
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => navigate({ to: "/dashboard" })}>
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to dashboard
        </Button>

        <div className="flex items-center gap-3 mb-6">
          <LifeBuoy className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-semibold tracking-tight">Support tickets</h1>
        </div>

        {status === "loading" && (
          <div className="glass rounded-2xl p-8 flex items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {status === "denied" && (
          <div className="glass rounded-2xl p-8 space-y-3 text-center">
            <ShieldCheck className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              This area is restricted to Revizo admins. If you think this is a mistake, sign in with your admin account.
            </p>
            <Link to="/dashboard" className="text-sm text-primary underline">Go to dashboard</Link>
          </div>
        )}

        {status === "ok" && (
          <>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => setFilter(o.value)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    filter === o.value
                      ? "bg-brand-gradient text-primary-foreground border-transparent"
                      : "glass border-border/60 hover:bg-secondary/60"
                  }`}
                >
                  {o.label}
                </button>
              ))}
              <Button size="sm" variant="outline" className="ml-auto glass border-border/60" onClick={refresh} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
                Refresh
              </Button>
            </div>

            {tickets.length === 0 && !loading && (
              <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
                No support tickets for this filter.
              </div>
            )}

            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.ticket_id} className="glass rounded-2xl p-4 md:p-5 space-y-3 border border-border/60">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-white/10 border border-white/10">{t.ticket_id}</span>
                    {statusPill(t.status)}
                    {!t.email_sent && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/30">
                        email not sent
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground ml-auto">
                      {new Date(t.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div><span className="text-foreground/70">Email:</span> {t.user_email ?? "(none)"}</div>
                    <div><span className="text-foreground/70">Signed in:</span> {t.logged_in ? "yes" : "no"}</div>
                    {t.page_url && <div className="md:col-span-2 truncate"><span className="text-foreground/70">Page:</span> {t.page_url}</div>}
                  </div>

                  <div className="text-sm whitespace-pre-wrap bg-secondary/40 rounded-xl p-3 border border-border/40">
                    {t.message}
                  </div>

                  {(t.rating || t.feedback) && (
                    <div className="text-xs text-muted-foreground">
                      {t.rating && <span className="mr-2">Rating: {t.rating}/5</span>}
                      {t.feedback && <span>Feedback: {t.feedback}</span>}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {(["awaiting_admin_response", "in_progress", "closed"] as const).map((s) => (
                      <Button
                        key={s}
                        size="sm"
                        variant={t.status === s ? "default" : "outline"}
                        className={t.status === s ? "" : "glass border-border/60"}
                        disabled={savingId === t.ticket_id || t.status === s}
                        onClick={() => changeStatus(t.ticket_id, s)}
                      >
                        {savingId === t.ticket_id && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                        Mark {STATUS_OPTIONS.find((o) => o.value === s)?.label}
                      </Button>
                    ))}
                    {t.user_email && (
                      <a
                        href={`mailto:${t.user_email}?subject=${encodeURIComponent(`[${t.ticket_id}] Revizo Support reply`)}`}
                        className="text-xs px-3 py-1.5 rounded-md glass border border-border/60 hover:bg-secondary/60"
                      >
                        Reply by email
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
