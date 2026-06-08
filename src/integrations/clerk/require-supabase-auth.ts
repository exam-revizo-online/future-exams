import { createMiddleware } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { createClient } from '@supabase/supabase-js'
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

    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
      const missing = [
        ...(!SUPABASE_URL ? ['SUPABASE_URL'] : []),
        ...(!SUPABASE_PUBLISHABLE_KEY ? ['SUPABASE_PUBLISHABLE_KEY'] : []),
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

    if (diagnostics.iss !== ACCEPTED_ISSUER) {
      console.error('[requireSupabaseAuth] token verification failed', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        azp: diagnostics.azp,
        kid: diagnostics.kid,
        expectedIssuer: ACCEPTED_ISSUER,
        expectedAudience: ACCEPTED_TEMPLATE_AUDIENCE,
        message: 'Unexpected token issuer',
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

    const { data, error } = await supabase.auth.getClaims(token)
    if (error || !data?.claims) {
      console.error('[requireSupabaseAuth] token verification failed', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        azp: diagnostics.azp,
        kid: diagnostics.kid,
        expectedIssuer: ACCEPTED_ISSUER,
        expectedAudience: ACCEPTED_TEMPLATE_AUDIENCE,
        message: error?.message ?? 'No claims returned',
      })
      throw new Error('Unauthorized: Invalid token')
    }

    diagnostics.iss = typeof data.claims.iss === 'string' ? data.claims.iss : diagnostics.iss
    diagnostics.sub = typeof data.claims.sub === 'string' ? data.claims.sub : diagnostics.sub
    diagnostics.aud = (data.claims.aud as string | string[] | undefined) ?? diagnostics.aud
    diagnostics.azp = typeof data.claims.azp === 'string' ? data.claims.azp : diagnostics.azp

    if (!diagnostics.sub) {
      console.error('[requireSupabaseAuth] token rejected: missing sub', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        kid: diagnostics.kid,
      })
      throw new Error('Unauthorized: Invalid token')
    }

    if (Array.isArray(diagnostics.aud) ? !diagnostics.aud.includes(ACCEPTED_TEMPLATE_AUDIENCE) : diagnostics.aud !== ACCEPTED_TEMPLATE_AUDIENCE) {
      console.error('[requireSupabaseAuth] token rejected: unexpected audience', {
        iss: diagnostics.iss,
        aud: diagnostics.aud,
        expectedAudience: ACCEPTED_TEMPLATE_AUDIENCE,
      })
      throw new Error('Unauthorized: Invalid token')
    }

    console.debug('[requireSupabaseAuth] token verified', {
      iss: diagnostics.iss,
      sub: diagnostics.sub,
      aud: diagnostics.aud,
      azp: diagnostics.azp,
      kid: diagnostics.kid,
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