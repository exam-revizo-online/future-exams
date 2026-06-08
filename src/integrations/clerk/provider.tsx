import { ClerkProvider, useAuth as useClerkAuth, useUser } from "@clerk/tanstack-react-start";
import { useEffect, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

const CLERK_TEMPLATE = "supabase";

function decodeJwtIssuer(token: string): string | undefined {
  try {
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).iss;
  } catch {
    return undefined;
  }
}

/**
 * Bridges a signed-in Clerk session into Supabase by minting a JWT from the
 * Clerk "supabase" template and handing it to supabase.auth.setSession.
 *
 * Phase 1: this only ACTS when a Clerk user is signed in. It does not touch
 * existing Supabase-auth sessions (the current /sign-in / /sign-up flow still
 * works untouched).
 */
function ClerkSupabaseBridge() {
  const { isLoaded, isSignedIn, getToken } = useClerkAuth();
  const { user } = useUser();

  useEffect(() => {
    let cancelled = false;

    async function sync() {
      if (!isLoaded) return;
      if (!isSignedIn) {
        await supabase.auth.signOut().catch(() => undefined);
        return;
      }
      try {
        const token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
        if (!token || cancelled) {
          if (!cancelled) {
            await supabase.auth.signOut().catch(() => undefined);
          }
          return;
        }
        console.debug("[clerk-supabase-bridge] syncing token", { template: CLERK_TEMPLATE, iss: decodeJwtIssuer(token) });
        // Use the Clerk JWT as both access and refresh token. Supabase only
        // validates the access token signature against the shared JWT secret
        // configured in the Clerk "supabase" template.
        await supabase.auth.setSession({
          access_token: token,
          refresh_token: token,
        });
      } catch (err) {
        console.warn("[clerk-supabase-bridge] failed to sync session", err);
      }
    }

    void sync();
    // Refresh the Supabase session periodically while Clerk session is alive.
    const interval = setInterval(sync, 50 * 1000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isLoaded, isSignedIn, user?.id, getToken]);

  return null;
}

export function ClerkAuthProvider({
  publishableKey,
  children,
}: {
  publishableKey: string;
  children: ReactNode;
}) {
  if (!publishableKey) {
    // No key configured yet — render children without Clerk so the app
    // continues to work with the existing Supabase auth flow.
    return <>{children}</>;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkSupabaseBridge />
      {children}
    </ClerkProvider>
  );
}
