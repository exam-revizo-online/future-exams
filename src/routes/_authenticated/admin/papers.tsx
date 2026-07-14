import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { listPapers, deletePaper } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/papers")({ component: PapersPage });

type Paper = { id: string; subject: string | null; exam_board: string | null; qualification: string | null; year: number | null; paper_number: string | null; paper_name: string | null; paper_type: string | null; created_at: string };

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
