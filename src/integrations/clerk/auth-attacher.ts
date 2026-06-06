import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

/**
 * Decode a JWT's header + payload for safe diagnostics. Never logs the token.
 */
function decodeJwtSafe(token: string): { iss?: string; kid?: string; alg?: string; sub?: string; aud?: string } {
  try {
    const [h, p] = token.split(".");
    const b64 = (s: string) => atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    const header = JSON.parse(b64(h));
    const payload = JSON.parse(b64(p));
    return { iss: payload.iss, sub: payload.sub, aud: payload.aud, kid: header.kid, alg: header.alg };
  } catch {
    return {};
  }
}

/**
 * Client middleware that attaches a Clerk-issued Supabase JWT to every
 * serverFn RPC. Requires a JWT template named "supabase" in the Clerk
 * dashboard, signed with the project's Supabase JWT secret.
 */
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    let token: string | undefined;

    try {
      const w =
        typeof window !== "undefined"
          ? (window as unknown as {
              Clerk?: {
                loaded?: boolean;
                session?: {
                  getToken: (opts?: { template?: string; skipCache?: boolean }) => Promise<string | null>;
                };
              };
            })
          : undefined;
      const clerkToken = await w?.Clerk?.session?.getToken?.({ template: "supabase" });
      if (clerkToken) {
        token = clerkToken;
        const diag = decodeJwtSafe(clerkToken);
        // One-shot safe log per request — issuer only, never the token.
        console.debug("[attachSupabaseAuth] clerk token", { iss: diag.iss, alg: diag.alg, kid: diag.kid });
      }
    } catch (err) {
      console.warn("[attachSupabaseAuth] Clerk token fetch failed", (err as Error)?.message);
    }

    if (!token) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    }

    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
