import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { listPredictedAdmin } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/predicted")({ component: PredictedPage });

function PredictedPage() {
  const fetchPredicted = useServerFn(listPredictedAdmin);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetchPredicted().then((r) => setRows(r.predicted as Array<Record<string, unknown>>)).catch(() => {}).finally(() => setLoading(false)); }, [fetchPredicted]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Predicted papers</h1>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">Title / Subject</th><th className="text-left p-3">Board</th><th className="text-left p-3">Year</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={String(r.id ?? i)} className="border-t border-white/5">
                  <td className="p-3">{String(r.title ?? r.subject ?? "—")}</td>
                  <td className="p-3">{String(r.exam_board ?? "—")}</td>
                  <td className="p-3">{String(r.year ?? "—")}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-sm text-muted-foreground">No predicted papers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">As an admin you get complimentary download access to every predicted paper via the standard purchase view.</p>
    </div>
  );
}
