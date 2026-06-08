import { createMiddleware } from "@tanstack/react-start";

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
 * Client middleware that attaches the current Clerk session token to every
 * serverFn RPC. The server verifies it directly against Clerk's JWKS.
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
      const clerkToken = await w?.Clerk?.session?.getToken?.({ skipCache: true });
      if (clerkToken) {
        token = clerkToken;
        const diag = decodeJwtSafe(clerkToken);
        console.debug("[attachSupabaseAuth] clerk token", {
          template: "session",
          tokenExists: "yes",
          iss: diag.iss,
          alg: diag.alg,
          kid: diag.kid,
        });
      } else if (clerkLoaded && clerkSessionPresent) {
        console.warn("[attachSupabaseAuth] Clerk session is active but no session token was returned", {
          template: "session",
          tokenExists: "no",
        });
      }
    } catch (err) {
      console.warn("[attachSupabaseAuth] Clerk token fetch failed", (err as Error)?.message);
    }

    if (!token && clerkLoaded && clerkSessionPresent) {
      console.warn("[attachSupabaseAuth] missing Clerk session token for active session", {
        template: "session",
        tokenExists: "no",
      });
    }

    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
