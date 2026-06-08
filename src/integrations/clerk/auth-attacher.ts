import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

const CLERK_TEMPLATE = "supabase";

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
    let clerkLoaded = false;
    let clerkSessionPresent = false;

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
      clerkLoaded = !!w?.Clerk?.loaded;
      clerkSessionPresent = !!w?.Clerk?.session;
      const clerkToken = await w?.Clerk?.session?.getToken?.({ template: CLERK_TEMPLATE, skipCache: true });
      if (clerkToken) {
        token = clerkToken;
        const diag = decodeJwtSafe(clerkToken);
        // One-shot safe log per request — issuer only, never the token.
        console.debug("[attachSupabaseAuth] clerk token", {
          template: CLERK_TEMPLATE,
          tokenExists: "yes",
          iss: diag.iss,
          alg: diag.alg,
          kid: diag.kid,
        });
      } else if (clerkLoaded && clerkSessionPresent) {
        console.warn("[attachSupabaseAuth] Clerk session is active but no template token was returned", {
          template: CLERK_TEMPLATE,
          tokenExists: "no",
        });
      }
    } catch (err) {
      console.warn("[attachSupabaseAuth] Clerk token fetch failed", (err as Error)?.message);
    }

    if (!token) {
      const { data } = await supabase.auth.getSession();
      const sessionToken = data.session?.access_token;
      const sessionDiag = sessionToken ? decodeJwtSafe(sessionToken) : {};
      if (sessionToken && sessionDiag.iss === "https://clerk.examrevizo.online") {
        token = sessionToken;
        console.debug("[attachSupabaseAuth] reusing bridged session token", {
          template: CLERK_TEMPLATE,
          tokenExists: "yes",
          iss: sessionDiag.iss,
          alg: sessionDiag.alg,
          kid: sessionDiag.kid,
        });
      } else if (clerkLoaded && clerkSessionPresent) {
        console.warn("[attachSupabaseAuth] missing Clerk supabase token for active session", {
          template: CLERK_TEMPLATE,
          tokenExists: "no",
          sessionIssuer: sessionDiag.iss,
        });
      }
    }

    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
