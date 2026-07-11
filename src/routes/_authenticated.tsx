import { useEffect, useRef, useState } from "react";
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

// Session-scoped cache of user IDs we've already verified in this tab.
// Prevents the "Loading your Revizo account…" flash every time the user
// navigates back to a protected route.
const READY_CACHE = new Set<string>();
const STORAGE_KEY = "revizo:auth-guard:ready";

function readSessionReady(): string | null {
  if (typeof window === "undefined") return null;
  try { return sessionStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function writeSessionReady(uid: string) {
  try { sessionStorage.setItem(STORAGE_KEY, uid); } catch { /* ignore */ }
}
function clearSessionReady() {
  try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();
  const ensure = useServerFn(ensureProfile);
  const fetchProfile = useServerFn(getMyProfile);

  // Fast path — if we've already verified this user's session in this tab,
  // render immediately and revalidate silently in the background.
  const cachedReady = user?.id && (READY_CACHE.has(user.id) || readSessionReady() === user.id);
  const [ready, setReady] = useState<boolean>(Boolean(cachedReady));
  const verifying = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!isLoaded) return;
      if (!isSignedIn || !user?.id) {
        clearSessionReady();
        navigate({ to: "/sign-in" });
        return;
      }

      // Cached — verify in the background but never block the render.
      if (READY_CACHE.has(user.id) || readSessionReady() === user.id) {
        READY_CACHE.add(user.id);
        writeSessionReady(user.id);
        if (!ready) setReady(true);

        if (verifying.current) return;
        verifying.current = true;
        try {
          await ensureClerkSupabaseToken({ action: "auth guard (bg)", getToken, isLoaded: true, isSignedIn: true });
        } catch (err) {
          console.warn("[auth-guard] background token check failed", err);
          READY_CACHE.delete(user.id);
          clearSessionReady();
          if (!cancelled) setReady(false);
        } finally {
          verifying.current = false;
        }
        return;
      }

      // Cold path — first mount / refresh / new session.
      try {
        await ensureClerkSupabaseToken({ action: "auth guard", getToken, isLoaded: true, isSignedIn: true });
      } catch (err) {
        console.warn("[auth-guard] Clerk session token unavailable", err);
        toast.error("We couldn't verify your account yet. Please refresh or sign in again.");
        return;
      }

      try { await ensure(); } catch (err) {
        console.warn("[auth-guard] ensureProfile failed (continuing)", err);
      }

      try {
        const profile = await fetchProfile();
        if (profile && profile.account_status !== "active") {
          navigate({ to: "/reactivate" });
          return;
        }
      } catch (err) {
        console.warn("[auth-guard] status check failed (continuing)", err);
      }

      if (!cancelled) {
        READY_CACHE.add(user.id);
        writeSessionReady(user.id);
        setReady(true);
      }
    }

    void run();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn, user?.id]);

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
