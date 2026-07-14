import { createFileRoute, Outlet, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth } from "@clerk/tanstack-react-start";
import { Loader2, ShieldAlert, ShieldCheck, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/revizo/Navbar";
import { Button } from "@/components/ui/button";
import { getAdminStatus } from "@/lib/admin/admin.functions";

/**
 * Admin layout gate.
 *
 * Two-layer protection:
 *   1. This layout calls `getAdminStatus` on the server (which re-checks the
 *      role in the database) before rendering any admin UI.
 *   2. Every admin server function also calls `assertAdmin`.
 */
export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin, Revizo" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const fetchStatus = useServerFn(getAdminStatus);
  const navigate = useNavigate();
  const { isLoaded, isSignedIn } = useClerkAuth();
  const [state, setState] = useState<"loading" | "ok" | "denied" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Wait for Clerk to finish loading — otherwise the client middleware
    // sends no bearer token and the server 401s even for real admins.
    if (!isLoaded) return;
    if (!isSignedIn) { setState("denied"); return; }

    let cancelled = false;
    setState("loading");
    const timeout = setTimeout(() => {
      if (!cancelled) {
        setErrorMsg("This is taking longer than usual. Please retry.");
        setState("error");
      }
    }, 10000);

    fetchStatus()
      .then((r) => {
        if (cancelled) return;
        clearTimeout(timeout);
        setState(r?.isAdmin ? "ok" : "denied");
      })
      .catch((e) => {
        if (cancelled) return;
        clearTimeout(timeout);
        console.error("[admin-guard] getAdminStatus failed", e);
        setErrorMsg((e as Error)?.message ?? "Could not verify admin access.");
        setState("error");
      });

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [fetchStatus, isLoaded, isSignedIn, attempt]);

  useEffect(() => {
    if (state !== "denied") return;
    const t = setTimeout(() => navigate({ to: "/dashboard" }), 2500);
    return () => clearTimeout(t);
  }, [state, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {state === "loading" && (
        <main className="container max-w-3xl pt-32 pb-20">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Checking permissions…
          </div>
        </main>
      )}
      {state === "error" && (
        <main className="container max-w-3xl pt-32 pb-20">
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6">
            <h1 className="text-lg font-semibold mb-1">Couldn't verify admin access</h1>
            <p className="text-sm text-muted-foreground mb-4">{errorMsg}</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setAttempt((n) => n + 1)}>
                <RefreshCw className="h-3.5 w-3.5 mr-1" /> Retry
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link to="/dashboard">Back to dashboard</Link>
              </Button>
            </div>
          </div>
        </main>
      )}
      {state === "denied" && (
        <main className="container max-w-3xl pt-32 pb-20">
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="h-5 w-5 text-destructive" />
              <h1 className="text-lg font-semibold">Admins only</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              This area is restricted. You'll be returned to your dashboard.
            </p>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard">Back to dashboard</Link>
            </Button>
          </div>
        </main>
      )}
      {state === "ok" && (
        <main className="container max-w-6xl pt-28 pb-20">
          <div className="mb-6 flex items-center gap-2 text-xs text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin mode
          </div>
          <Outlet />
        </main>
      )}
    </div>
  );
}
