import { cookies } from 'next/headers'
import { newToken, origin, safeNext } from '@/lib/auth'
import { googleConfigured, googleRedirectUri } from '@/lib/google'

export const dynamic = 'force-dynamic'

/** Starts Google OAuth (authorization code flow). `state` is checked against a short-lived cookie. */
export async function GET(req: Request) {
  if (!googleConfigured()) return new Response('Google login is not configured', { status: 404 })
  const o = await origin()
  const state = newToken()
  const next = safeNext(new URL(req.url).searchParams.get('next'))
  ;(await cookies()).set('k_oauth', JSON.stringify({ state, next }), {
    httpOnly: true, sameSite: 'lax', secure: o.startsWith('https:'), path: '/api/auth/google', maxAge: 600,
  })
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: googleRedirectUri(o), response_type: 'code',
    scope: 'openid email profile', state, prompt: 'select_account',
  }).toString()
  return Response.redirect(u.toString(), 302)
}
