import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { ensureProfile } from "@/lib/profile.functions";

const CLERK_TEMPLATE = "supabase";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const ensure = useServerFn(ensureProfile);
  const [ready, setReady] = useState(false);

  const logTokenDiagnostics = (label: string, token: string | null | undefined, backendErrorReason?: string) => {
    let issuer: string | undefined;
    try {
      if (token) issuer = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).iss;
    } catch {
      issuer = undefined;
    }
    console.debug(label, {
      isLoaded,
      isSignedIn,
      tokenExists: token ? "yes" : "no",
      issuer,
      template: CLERK_TEMPLATE,
      ...(backendErrorReason ? { backendErrorReason } : {}),
    });
  };

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isLoaded) return;
      if (!isSignedIn || !user?.id) {
        navigate({ to: "/sign-in" });
        return;
      }

      // Bridge Clerk → Supabase so RLS-scoped reads work for the user.
      try {
        const token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
        logTokenDiagnostics("[auth-guard] bridge token", token);
        if (!token) {
          toast.error("We couldn't verify your account yet. Please refresh or sign in again.");
          return;
        }
        await supabase.auth.setSession({ access_token: token, refresh_token: token });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown auth error";
        logTokenDiagnostics("[auth-guard] bridge failed", null, message);
        console.warn("[auth-guard] Clerk→Supabase bridge failed", err);
        toast.error("We couldn't verify your account yet. Please refresh or sign in again.");
        return;
      }

      // Best-effort: make sure a profile row exists. Never blocks the user.
      try {
        await ensure();
      } catch (err) {
        console.warn("[auth-guard] ensureProfile failed (continuing)", err);
      }

      if (!cancelled) setReady(true);
    }

    void run();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, user?.id, navigate, getToken, ensure]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading your account…
      </div>
    );
  }

  return <Outlet />;
}
