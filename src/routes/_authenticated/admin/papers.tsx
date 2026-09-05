import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Trash2, Library, Play, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listPapers, deletePaper } from "@/lib/admin/admin.functions";
import {
  getPaperLibraryStatus,
  prewarmPaperLibrary,
  type LibraryStatus,
  type PrewarmReport,
} from "@/lib/paper-library.functions";

export const Route = createFileRoute("/_authenticated/admin/papers")({ component: PapersPage });

type Paper = { id: string; subject: string | null; exam_board: string | null; qualification: string | null; year: number | null; paper_number: string | null; paper_name: string | null; paper_type: string | null; created_at: string };

function StoredLibraryCard() {
  const fetchStatus = useServerFn(getPaperLibraryStatus);
  const prewarm = useServerFn(prewarmPaperLibrary);
  const [status, setStatus] = useState<LibraryStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<PrewarmReport | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try { setStatus(await fetchStatus()); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Could not read library status"); }
    finally { setLoading(false); }
  }, [fetchStatus]);

  const run = async () => {
    setRunning(true);
    try {
      const r = await prewarm({ data: { budgetMs: 45_000 } });
      setReport(r);
      toast.success(`Pre-generation run finished`, {
        description: `${r.completed.length} stored, ${r.advanced.length} still in progress, ${r.errors.length} failed.`,
      });
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Pre-generation failed");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-card/30 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold flex items-center gap-2">
          <Library className="h-4 w-4 text-primary" /> Stored practice-paper library
        </h2>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="glass border-border/60" onClick={() => void refresh()} disabled={loading}>
            {loading ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
            Check status
          </Button>
          <Button size="sm" onClick={() => void run()} disabled={running}>
            {running ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Play className="h-3.5 w-3.5 mr-1.5" />}
            {running ? "Generating…" : "Pre-generate now"}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Every valid, available catalogue variant is listed. A run works inside a 45-second budget, so
        press it repeatedly (or schedule the cron endpoint) until nothing is missing.
      </p>
      {status ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {([
              ["Total", status.total],
              ["Stored", status.stored],
              ["Preparing", status.preparing],
              ["Missing", status.missing],
              ["Failed", status.failed],
            ] as const).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-white/5 p-2">
                <div className="text-muted-foreground">{k}</div>
                <div className="text-base font-semibold">{v}</div>
              </div>
            ))}
          </div>
          <div className="max-h-64 overflow-auto rounded-lg border border-white/10">
            <table className="w-full text-xs">
              <tbody>
                {status.variants.map((v) => (
                  <tr key={v.variantId} className="border-b border-white/5">
                    <td className="p-2">{v.label}</td>
                    <td className="p-2 text-right whitespace-nowrap">
                      {v.state === "stored" && <span className="text-success">Stored</span>}
                      {v.state === "preparing" && (
                        <span className="text-warning">Preparing {(v.stage ?? 0) + 1}/{v.totalStages ?? 4}</span>
                      )}
                      {v.state === "missing" && <span className="text-muted-foreground">Not generated</span>}
                      {v.state === "failed" && <span className="text-destructive">Failed{v.error ? `: ${v.error}` : ""}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p className="text-xs text-muted-foreground">Press “Check status” to read the real stored state.</p>
      )}
      {report && (
        <p className="text-[11px] text-muted-foreground">
          Last run: {Math.round(report.durationMs / 1000)}s · considered {report.considered} · already stored{" "}
          {report.alreadyStored} · stages run {report.stagesRun} · completed {report.completed.length} · errors{" "}
          {report.errors.length}
        </p>
      )}
    </div>
  );
}


function PapersPage() {
  const fetchPapers = useServerFn(listPapers);
  const del = useServerFn(deletePaper);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await fetchPapers(); setPapers(r.papers as Paper[]); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }, [fetchPapers]);
  useEffect(() => { load(); }, [load]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this paper? This cannot be undone.")) return;
    try { await del({ data: { id } }); toast.success("Deleted"); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Past papers</h1>
        <div className="text-xs text-muted-foreground">{papers.length} papers</div>
      </div>
      <StoredLibraryCard />

      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">Subject</th><th className="text-left p-3">Board</th><th className="text-left p-3">Qual</th><th className="text-left p-3">Year</th><th className="text-left p-3">Paper</th><th className="text-right p-3">Actions</th></tr>
            </thead>
            <tbody>
              {papers.map((p) => (
                <tr key={p.id} className="border-t border-white/5">
                  <td className="p-3">{p.subject || "—"}</td>
                  <td className="p-3">{p.exam_board || "—"}</td>
                  <td className="p-3">{p.qualification || "—"}</td>
                  <td className="p-3">{p.year ?? "—"}</td>
                  <td className="p-3">{p.paper_number || p.paper_name || "—"} {p.paper_type ? `· ${p.paper_type}` : ""}</td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(p.id)}>
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {papers.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-sm text-muted-foreground">No papers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Full editor UI coming soon. For now, delete + create via the past-paper import pipeline.</p>
    </div>
  );
}
