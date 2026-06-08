import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { ensureClerkSupabaseToken } from "@/integrations/clerk/token-bridge";
import { ensureProfile } from "@/lib/profile.functions";
import { WelcomeOverlay } from "@/components/revizo/WelcomeOverlay";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const ensure = useServerFn(ensureProfile);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isLoaded) return;
      if (!isSignedIn || !user?.id) {
        navigate({ to: "/sign-in" });
        return;
      }

      try {
        await ensureClerkSupabaseToken({ action: "auth guard", getToken, isLoaded: true, isSignedIn: true });
      } catch (err) {
        console.warn("[auth-guard] Clerk session token unavailable", err);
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

  return (
    <>
      <WelcomeOverlay />
      <Outlet />
    </>
  );
}
