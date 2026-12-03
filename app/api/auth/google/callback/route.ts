import { cookies } from 'next/headers'
import { q } from '@/lib/db'
import { origin, safeNext, startSession, userForEmail } from '@/lib/auth'
import { googleConfigured, googleRedirectUri } from '@/lib/google'

export const dynamic = 'force-dynamic'

const fail = (o: string) => Response.redirect(`${o}/sisene?viga=google`, 302)

export async function GET(req: Request) {
  const o = await origin()
  if (!googleConfigured()) return fail(o)
  const params = new URL(req.url).searchParams
  const jar = await cookies()
  let saved: { state?: string; next?: string } = {}
  try { saved = JSON.parse(jar.get('k_oauth')?.value ?? '{}') } catch { /* bad cookie */ }
  jar.delete({ name: 'k_oauth', path: '/api/auth/google' })
  const code = params.get('code')
  if (!code || !saved.state || params.get('state') !== saved.state) return fail(o)

  // The ID token comes straight from Google's token endpoint over TLS, so its claims can be read without
  // re-verifying the signature (OpenID Connect Core 3.1.3.7).
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(o), grant_type: 'authorization_code',
    }),
  })
  if (!r.ok) return fail(o)
  const { id_token } = (await r.json()) as { id_token?: string }
  let claims: { sub?: string; email?: string; email_verified?: boolean; name?: string; aud?: string } = {}
  try { claims = JSON.parse(Buffer.from(String(id_token).split('.')[1], 'base64url').toString()) } catch { return fail(o) }
  if (!claims.sub || claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.email || !claims.email_verified) return fail(o)

  const [bySub] = await q<{ id: string }>('select id from users where google_sub = $1', [claims.sub])
  const userId = bySub?.id ?? await userForEmail(claims.email, claims.name)
  if (!bySub) await q('update users set google_sub = $2 where id = $1 and google_sub is null', [userId, claims.sub])
  await startSession(userId)
  return Response.redirect(`${o}${safeNext(saved.next)}`, 302)
}
