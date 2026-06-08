import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export const CLERK_ISSUER = "https://clerk.examrevizo.online";

const CLERK_JWKS = createRemoteJWKSet(new URL(`${CLERK_ISSUER}/.well-known/jwks.json`));

export type ClerkJwtDiagnostics = {
  iss?: string;
  sub?: string;
  sid?: string;
  aud?: string | string[];
  azp?: string;
  kid?: string;
  alg?: string;
  email?: string;
};

export type ClerkIdentity = {
  email: string | null;
  displayName: string | null;
};

function payloadToDiagnostics(payload: JWTPayload, protectedHeader: { kid?: string; alg?: string }): ClerkJwtDiagnostics {
  return {
    iss: typeof payload.iss === "string" ? payload.iss : undefined,
    sub: typeof payload.sub === "string" ? payload.sub : undefined,
    sid: typeof payload.sid === "string" ? payload.sid : undefined,
    aud: Array.isArray(payload.aud) || typeof payload.aud === "string" ? payload.aud : undefined,
    azp: typeof payload.azp === "string" ? payload.azp : undefined,
    kid: protectedHeader.kid,
    alg: protectedHeader.alg,
    email: typeof payload.email === "string" ? payload.email : undefined,
  };
}

export async function verifyClerkSessionToken(token: string): Promise<{
  userId: string;
  email: string | null;
  claims: ClerkJwtDiagnostics;
}> {
  const { payload, protectedHeader } = await jwtVerify(token, CLERK_JWKS, {
    issuer: CLERK_ISSUER,
    clockTolerance: 5,
  });

  const claims = payloadToDiagnostics(payload, protectedHeader);
  if (!claims.sub) {
    throw new Error("Verified Clerk token is missing a user id.");
  }

  return {
    userId: claims.sub,
    email: claims.email ?? null,
    claims,
  };
}

export async function getClerkUserIdentity(userId: string): Promise<ClerkIdentity> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return { email: null, displayName: null };
  }

  const res = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(userId)}`, {
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Clerk user lookup failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const user = (await res.json()) as {
    first_name?: string | null;
    last_name?: string | null;
    username?: string | null;
    primary_email_address_id?: string | null;
    email_addresses?: Array<{ id?: string; email_address?: string | null }>;
  };

  const primary = user.email_addresses?.find((entry) => entry.id === user.primary_email_address_id)
    ?? user.email_addresses?.[0]
    ?? null;

  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();

  return {
    email: primary?.email_address ?? null,
    displayName: fullName || user.username || primary?.email_address?.split("@")[0] || null,
  };
}