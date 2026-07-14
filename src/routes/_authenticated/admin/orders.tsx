import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { listOrders } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/orders")({ component: OrdersPage });

type Order = { id: string; user_id: string | null; status: string; amount_pence: number | null; currency: string | null; bundle_id: string | null; predicted_paper_id: string | null; stripe_session_id: string | null; created_at: string };

function OrdersPage() {
  const fetchOrders = useServerFn(listOrders);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetchOrders({ data: { limit: 200 } }).then((r) => setOrders(r.orders as Order[])).catch(() => {}).finally(() => setLoading(false)); }, [fetchOrders]);
  const fmt = (p: number | null, c: string | null) => p == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: (c || "GBP").toUpperCase() }).format(p / 100);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Orders & purchases</h1>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">Date</th><th className="text-left p-3">User</th><th className="text-left p-3">Item</th><th className="text-left p-3">Status</th><th className="text-right p-3">Amount</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-white/5">
                  <td className="p-3 whitespace-nowrap text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</td>
                  <td className="p-3 font-mono text-xs">{o.user_id ?? "guest"}</td>
                  <td className="p-3 text-xs">{o.bundle_id ? "Bundle" : o.predicted_paper_id ? "Predicted" : "—"}</td>
                  <td className="p-3"><Badge variant={o.status === "paid" ? "secondary" : "outline"}>{o.status}</Badge></td>
                  <td className="p-3 text-right tabular-nums">{fmt(o.amount_pence, o.currency)}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-sm text-muted-foreground">No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
