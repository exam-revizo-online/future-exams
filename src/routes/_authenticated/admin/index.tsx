import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Users, FileText, Package, Sparkles, ShoppingBag, Megaphone,
  BarChart3, LifeBuoy, Mail, ScrollText, ShieldCheck, Loader2,
} from "lucide-react";
import { getAdminAnalytics } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminHome,
});

const SECTIONS = [
  { to: "/admin/analytics", label: "Analytics", desc: "Platform metrics at a glance.", icon: BarChart3 },
  { to: "/admin/users", label: "Users & roles", desc: "Manage accounts and grant roles.", icon: Users },
  { to: "/admin/papers", label: "Past papers", desc: "Create, edit and delete papers.", icon: FileText },
  { to: "/admin/bundles", label: "Bundles", desc: "Manage bundle catalogue & pricing.", icon: Package },
  { to: "/admin/predicted", label: "Predicted papers", desc: "Publish predicted papers.", icon: Sparkles },
  { to: "/admin/orders", label: "Orders & purchases", desc: "View every purchase.", icon: ShoppingBag },
  { to: "/admin/announcements", label: "Announcements", desc: "Featured content & posts.", icon: Megaphone },
  { to: "/admin/support-tickets", label: "Support tickets", desc: "Handle escalations.", icon: LifeBuoy },
  { to: "/admin/email-tests", label: "Email tests", desc: "Preview transactional emails.", icon: Mail },
  { to: "/admin/audit-log", label: "Audit log", desc: "Every admin action, recorded.", icon: ScrollText },
] as const;

function AdminHome() {
  const fetchStats = useServerFn(getAdminAnalytics);
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getAdminAnalytics>> | null>(null);

  useEffect(() => {
    fetchStats().then(setStats).catch(() => setStats(null));
  }, [fetchStats]);

  return (
    <div className="space-y-8">
      <header className="rounded-2xl border border-white/10 bg-card/40 backdrop-blur-xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h1 className="text-2xl font-semibold tracking-tight">Admin dashboard</h1>
        </div>
        <p className="text-sm text-muted-foreground max-w-prose">
          Full platform controls for Revizo. Every action here is checked on the
          server and recorded in the audit log.
        </p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats ? (
          <>
            <Stat label="Users" value={stats.users} />
            <Stat label="Papers" value={stats.papers} />
            <Stat label="Bundles" value={stats.bundles} />
            <Stat label="Predicted" value={stats.predicted} />
            <Stat label="Purchases" value={stats.purchases} />
            <Stat label="Paid" value={stats.paidPurchases} />
            <Stat label="Tickets" value={stats.tickets} />
          </>
        ) : (
          <div className="col-span-full flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading platform stats…
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {SECTIONS.map((s) => (
          <Link
            key={s.to}
            to={s.to}
            className="group rounded-2xl border border-white/10 bg-card/40 hover:bg-card/60 hover:border-primary/40 transition p-5"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-primary/15 text-primary p-2">
                <s.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="font-medium">{s.label}</div>
                <div className="text-xs text-muted-foreground">{s.desc}</div>
              </div>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-card/40 backdrop-blur px-4 py-3">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold tabular-nums">{value.toLocaleString()}</div>
    </div>
  );
}
