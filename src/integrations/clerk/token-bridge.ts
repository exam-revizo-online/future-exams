const CLERK_TEMPLATE = "supabase";
const CLERK_PRODUCTION_ISSUER = "https://clerk.examrevizo.online";

function decodeJwtIssuer(token: string | null | undefined): string | undefined {
  try {
    if (!token) return undefined;
    return JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).iss;
  } catch {
    return undefined;
  }
}

type EnsureTokenArgs = {
  action: string;
  getToken: (opts?: { template?: string; skipCache?: boolean }) => Promise<string | null>;
  isLoaded: boolean;
  isSignedIn: boolean;
};

export async function ensureClerkSupabaseToken({ action, getToken, isLoaded, isSignedIn }: EnsureTokenArgs) {
  if (!isLoaded) {
    const message = "Authentication is still loading. Please try again in a moment.";
    console.debug(`[${action}] auth diagnostics`, {
      isLoaded,
      isSignedIn,
      tokenExists: "no",
      issuer: undefined,
      template: CLERK_TEMPLATE,
      backendErrorReason: message,
    });
    throw new Error(message);
  }

  if (!isSignedIn) {
    const message = "You need to sign in before continuing.";
    console.debug(`[${action}] auth diagnostics`, {
      isLoaded,
      isSignedIn,
      tokenExists: "no",
      issuer: undefined,
      template: CLERK_TEMPLATE,
      backendErrorReason: message,
    });
    throw new Error(message);
  }

  let token: string | null = null;
  try {
    token = await getToken({ template: CLERK_TEMPLATE, skipCache: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not fetch auth token";
    console.debug(`[${action}] auth diagnostics`, {
      isLoaded,
      isSignedIn,
      tokenExists: "no",
      issuer: undefined,
      template: CLERK_TEMPLATE,
      backendErrorReason: message,
    });
    throw new Error(message);
  }

  const issuer = decodeJwtIssuer(token);
  console.debug(`[${action}] auth diagnostics`, {
    isLoaded,
    isSignedIn,
    tokenExists: token ? "yes" : "no",
    issuer,
    template: CLERK_TEMPLATE,
  });

  if (!token) {
    throw new Error("Authentication token missing. Please sign out and sign in again.");
  }

  if (issuer !== CLERK_PRODUCTION_ISSUER) {
    throw new Error("Authentication token issuer is invalid. Please sign in again.");
  }

  return { token, issuer, template: CLERK_TEMPLATE };
}

export function logProtectedActionError(action: string, error: unknown) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.debug(`[${action}] auth diagnostics`, {
    template: CLERK_TEMPLATE,
    backendErrorReason: message,
  });
}
