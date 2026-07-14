import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { listBundlesAdmin, updateBundlePrice } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/bundles")({ component: BundlesPage });

type Bundle = { id: string; slug: string; title: string; price_pence: number | null; badge: string | null; sort_order: number | null; created_at: string };

function BundlesPage() {
  const fetchBundles = useServerFn(listBundlesAdmin);
  const setPrice = useServerFn(updateBundlePrice);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await fetchBundles(); setBundles(r.bundles as Bundle[]); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }, [fetchBundles]);
  useEffect(() => { load(); }, [load]);

  const save = async (id: string) => {
    const v = edits[id];
    const pounds = Number(v);
    if (!Number.isFinite(pounds) || pounds < 0) return toast.error("Enter a valid price");
    try {
      await setPrice({ data: { id, pricePence: Math.round(pounds * 100) } });
      toast.success("Price updated"); load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Bundles</h1>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">Bundle</th><th className="text-left p-3">Price (£)</th><th className="text-right p-3">Actions</th></tr>
            </thead>
            <tbody>
              {bundles.map((b) => (
                <tr key={b.id} className="border-t border-white/5">
                  <td className="p-3">
                    <div className="font-medium">{b.title}</div>
                    <div className="text-xs text-muted-foreground"><Link to="/bundles/$slug" params={{ slug: b.slug }} className="hover:text-primary">/bundles/{b.slug}</Link></div>
                  </td>
                  <td className="p-3">
                    <Input
                      className="w-28"
                      type="number" step="0.01" min="0"
                      defaultValue={((b.price_pence ?? 0) / 100).toFixed(2)}
                      onChange={(e) => setEdits((s) => ({ ...s, [b.id]: e.target.value }))}
                    />
                  </td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => save(b.id)}>
                      <Save className="h-3.5 w-3.5 mr-1" /> Save
                    </Button>
                  </td>
                </tr>
              ))}
              {bundles.length === 0 && <tr><td colSpan={3} className="p-6 text-center text-sm text-muted-foreground">No bundles.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
