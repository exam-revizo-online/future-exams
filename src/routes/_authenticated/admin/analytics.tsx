import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { getAdminAnalytics } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const fetchStats = useServerFn(getAdminAnalytics);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getAdminAnalytics>> | null>(null);
  useEffect(() => { fetchStats().then(setStats).catch(() => setStats(null)); }, [fetchStats]);
  if (!stats) return <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>;
  const rows: Array<[string, number]> = [
    ["Users", stats.users], ["Papers", stats.papers], ["Bundles", stats.bundles],
    ["Predicted papers", stats.predicted], ["Purchases (all)", stats.purchases],
    ["Purchases (paid)", stats.paidPurchases], ["Support tickets", stats.tickets],
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Platform analytics</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {rows.map(([l, v]) => (
          <div key={l} className="rounded-xl border border-white/10 bg-card/40 p-4">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">{l}</div>
            <div className="text-3xl font-semibold tabular-nums mt-1">{v.toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
