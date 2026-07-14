import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { listAuditLog } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/audit-log")({ component: AuditLogPage });

type Entry = { id: string; actor_id: string; action: string; target_type: string | null; target_id: string | null; meta: Record<string, unknown>; created_at: string };

function AuditLogPage() {
  const fetchLog = useServerFn(listAuditLog);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetchLog({ data: { limit: 200 } }).then((r) => setEntries(r.entries as Entry[])).catch(() => {}).finally(() => setLoading(false)); }, [fetchLog]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Audit log</h1>
      <p className="text-xs text-muted-foreground">Every admin action is recorded, most recent first.</p>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">When</th><th className="text-left p-3">Actor</th><th className="text-left p-3">Action</th><th className="text-left p-3">Target</th><th className="text-left p-3">Meta</th></tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-t border-white/5 align-top">
                  <td className="p-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</td>
                  <td className="p-3 font-mono text-xs">{e.actor_id}</td>
                  <td className="p-3"><code className="text-xs">{e.action}</code></td>
                  <td className="p-3 text-xs">{e.target_type ?? "—"}{e.target_id ? ` · ${e.target_id}` : ""}</td>
                  <td className="p-3 text-xs font-mono text-muted-foreground max-w-md truncate">{Object.keys(e.meta || {}).length ? JSON.stringify(e.meta) : "—"}</td>
                </tr>
              ))}
              {entries.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-sm text-muted-foreground">No admin actions logged yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
