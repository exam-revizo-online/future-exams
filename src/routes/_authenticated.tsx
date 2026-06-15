import { useEffect, useState } from "react";
import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { toast } from "sonner";
import { ensureClerkSupabaseToken } from "@/integrations/clerk/token-bridge";
import { ensureProfile, getMyProfile } from "@/lib/profile.functions";
import { WelcomeOverlay } from "@/components/revizo/WelcomeOverlay";
import { PremiumLoader } from "@/components/revizo/PremiumLoader";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const ensure = useServerFn(ensureProfile);
  const fetchProfile = useServerFn(getMyProfile);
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

      try {
        await ensure();
      } catch (err) {
        console.warn("[auth-guard] ensureProfile failed (continuing)", err);
      }

      // Status check — block pending_deletion users from the dashboard.
      try {
        const profile = await fetchProfile();
        if (profile && profile.account_status !== "active") {
          navigate({ to: "/reactivate" });
          return;
        }
      } catch (err) {
        console.warn("[auth-guard] status check failed (continuing)", err);
      }

      if (!cancelled) setReady(true);
    }

    void run();
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn, user?.id, navigate, getToken, ensure, fetchProfile]);

  if (!ready) {
    return (
      <PremiumLoader
        variant="full"
        label="Loading your Revizo account…"
      />
    );
  }

  return (
    <>
      <WelcomeOverlay />
      <Outlet />
    </>
  );
}
