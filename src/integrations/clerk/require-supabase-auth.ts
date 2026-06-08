import { createMiddleware } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { createClient } from '@supabase/supabase-js'
import { createSecretKey } from 'crypto'
import { jwtVerify } from 'jose'
import type { Database } from '@/integrations/supabase/types'

type JwtDiagnostics = {
  iss?: string
  sub?: string
  aud?: string | string[]
  azp?: string
  kid?: string
  alg?: string
}

function decodeJwtPart<T>(value: string): T | null {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    const json = Buffer.from(padded, 'base64').toString('utf8')
    return JSON.parse(json) as T
  } catch {
    return null
  }
}

function getJwtDiagnostics(token: string): JwtDiagnostics {
  const [headerPart, payloadPart] = token.split('.')
  const header = headerPart ? decodeJwtPart<{ kid?: string; alg?: string }>(headerPart) : null
  const payload = payloadPart
    ? decodeJwtPart<{ iss?: string; sub?: string; aud?: string | string[]; azp?: string }>(payloadPart)
    : null

  return {
    iss: payload?.iss,
    sub: payload?.sub,
    aud: payload?.aud,
    azp: payload?.azp,
    kid: header?.kid,
    alg: header?.alg,
  }
}

const ACCEPTED_ISSUER = 'https://clerk.examrevizo.online'
const ACCEPTED_TEMPLATE_AUDIENCE = 'authenticated'

export const requireSupabaseAuth = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const SUPABASE_URL = process.env.SUPABASE_URL
    const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY
    const clerkSecretKey = process.env.CLERK_SECRET_KEY

    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      const missing = [
        ...(!SUPABASE_URL ? ['SUPABASE_URL'] : []),
        ...(!SUPABASE_PUBLISHABLE_KEY ? ['SUPABASE_PUBLISHABLE_KEY'] : []),
        ...(!clerkSecretKey ? ['CLERK_SECRET_KEY'] : []),
      ]
      const message = `Missing Supabase environment variable(s): ${missing.join(', ')}. Connect Supabase in Lovable Cloud.`
      console.error(`[Supabase] ${message}`)
      throw new Error(message)
    }

    const request = getRequest()

    if (!request?.headers) {
      throw new Error('Unauthorized: No request headers available')
    }

    const authHeader = request.headers.get('authorization')

    if (!authHeader) {
      throw new Error('Unauthorized: No authorization header provided')
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new Error('Unauthorized: Only Bearer tokens are supported')
    }

    const token = authHeader.slice('Bearer '.length).trim()
    if (!token) {
      throw new Error('Unauthorized: No token provided')
    }

    const diagnostics = getJwtDiagnostics(token)
    console.debug('[requireSupabaseAuth] bearer token received', {
      iss: diagnostics.iss,
      sub: diagnostics.sub,
      aud: diagnostics.aud,
      azp: diagnostics.azp,
      kid: diagnostics.kid,
      alg: diagnostics.alg,
    })

    try {
      const verificationKey = createSecretKey(new TextEncoder().encode(clerkSecretKey))
      const verified = await jwtVerify(token, verificationKey, {
        issuer: ACCEPTED_ISSUER,
        audience: ACCEPTED_TEMPLATE_AUDIENCE,
        algorithms: ['HS256'],
      })
      diagnostics.iss = verified.payload.iss
      diagnostics.sub = typeof verified.payload.sub === 'string' ? verified.payload.sub : diagnostics.sub
      diagnostics.aud = verified.payload.aud as string | string[] | undefined
      diagnostics.azp = typeof verified.payload.azp === 'string' ? verified.payload.azp : diagnostics.azp
      console.debug('[requireSupabaseAuth] token verified', {
        iss: diagnostics.iss,
        sub: diagnostics.sub,
        aud: diagnostics.aud,
        azp: diagnostics.azp,
        kid: diagnostics.kid,
      })
    } catch (error) {
      console.error('[requireSupabaseAuth] token verification failed', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        azp: diagnostics.azp,
        kid: diagnostics.kid,
        expectedIssuer: ACCEPTED_ISSUER,
        expectedAudience: ACCEPTED_TEMPLATE_AUDIENCE,
        message: error instanceof Error ? error.message : 'unknown error',
      })
      throw new Error('Unauthorized: Invalid token')
    }

    if (!diagnostics.sub) {
      console.error('[requireSupabaseAuth] token rejected: missing sub', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        kid: diagnostics.kid,
      })
      throw new Error('Unauthorized: Invalid token')
    }

    const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        storage: undefined,
        persistSession: false,
        autoRefreshToken: false,
      },
    })

    return next({
      context: {
        supabase,
        userId: diagnostics.sub,
        claims: diagnostics,
      },
    })
  },
)