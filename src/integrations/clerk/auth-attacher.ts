import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

/**
 * Client middleware that attaches a bearer token to every serverFn RPC.
 * Prefers a Clerk-issued Supabase JWT (via window.Clerk.session.getToken)
 * when Clerk is loaded and signed in, and falls back to any existing
 * supabase.auth session token.
 *
 * Requires a JWT template named "supabase" in the Clerk dashboard, signed
 * with the project's Supabase JWT secret.
 */
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    let token: string | undefined;

    // Try Clerk first.
    try {
      const w = typeof window !== "undefined" ? (window as unknown as { Clerk?: { session?: { getToken: (opts?: { template?: string }) => Promise<string | null> } } }) : undefined;
      const clerkToken = await w?.Clerk?.session?.getToken?.({ template: "supabase" });
      if (clerkToken) token = clerkToken;
    } catch (err) {
      console.warn("[attachSupabaseAuth] Clerk token fetch failed", err);
    }

    // Fall back to the legacy Supabase session.
    if (!token) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    }

    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
