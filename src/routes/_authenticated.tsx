import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate, useLocation } from "@tanstack/react-router";
import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

const CLERK_TEMPLATE = "supabase";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

type GuardState =
  | { kind: "checking"; message: string }
  | { kind: "ok" }
  | { kind: "error"; message: string };

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const [state, setState] = useState<GuardState>({ kind: "checking", message: "Loading your account…" });

  useEffect(() => {
    let cancelled = false;

    async function run() {
      console.log("[auth-guard] Clerk loaded:", isLoaded, "signed in:", isSignedIn, "user id:", user?.id);

      if (!isLoaded) {
        setState({ kind: "checking", message: "Loading your account…" });
        return;
      }

      if (!isSignedIn || !user?.id) {
        console.log("[auth-guard] not signed in → /sign-in");
        navigate({ to: "/sign-in" });
        return;
      }

      // Try to bridge Clerk → Supabase so RLS-scoped queries work.
      // If the "supabase" JWT template isn't configured in Clerk, we surface
      // a clear error instead of looping on "Loading your account…".
      let bridged = false;
      try {
        const token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
            console.debug("[auth-guard] bridge token", {
              template: CLERK_TEMPLATE,
              tokenExists: "yes",
              issuer: payload.iss,
            });
          } catch {
            console.debug("[auth-guard] bridge token", { template: CLERK_TEMPLATE, tokenExists: "yes", issuer: undefined });
          }
          await supabase.auth.setSession({ access_token: token, refresh_token: token });
          bridged = true;
        } else {
          console.warn("[auth-guard] no Clerk token returned", { template: CLERK_TEMPLATE, tokenExists: "no" });
          await supabase.auth.signOut().catch(() => undefined);
        }
      } catch (err) {
        console.warn("[auth-guard] Clerk→Supabase JWT bridge failed", err);
      }

      if (cancelled) return;

      if (!bridged) {
        setState({
          kind: "error",
          message:
            "Account bridge not configured. Add a JWT template named \"supabase\" in your Clerk dashboard (signed with your Supabase JWT secret) so we can load your profile.",
        });
        return;
      }

      // Look up profile. profiles.id is a uuid linked to auth.users — when
      // bridged via JWT, auth.uid() returns the Supabase user this Clerk
      // identity maps to. If no row yet, send the user to onboarding to create one.
      try {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("onboarding_completed_at")
          .maybeSingle();

        console.log("[auth-guard] profile query:", { profile, error });

        if (cancelled) return;

        if (error) {
          setState({ kind: "error", message: error.message || "Could not load your profile." });
          return;
        }

        const onboarded = !!profile?.onboarding_completed_at;
        const onOnboarding = location.pathname.startsWith("/onboarding");

        console.log("[auth-guard] onboarded:", onboarded, "onOnboarding:", onOnboarding);

        if (!onboarded && !onOnboarding) {
          navigate({ to: "/onboarding" });
          return;
        }
        if (onboarded && onOnboarding) {
          navigate({ to: "/dashboard" });
          return;
        }
        setState({ kind: "ok" });
      } catch (err) {
        if (cancelled) return;
        console.error("[auth-guard] unexpected error", err);
        setState({
          kind: "error",
          message: err instanceof Error ? err.message : "Something went wrong loading your account.",
        });
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, user?.id, location.pathname, navigate, getToken]);

  if (state.kind === "checking") {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> {state.message}
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-strong rounded-2xl p-6 max-w-md text-center space-y-4">
          <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
          <h1 className="text-lg font-semibold">We couldn't load your account</h1>
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <div className="flex gap-2 justify-center">
            <Button variant="outline" onClick={() => window.location.reload()}>Retry</Button>
            <Button onClick={() => navigate({ to: "/sign-in" })}>Sign in again</Button>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
