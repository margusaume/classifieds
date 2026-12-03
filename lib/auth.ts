import 'server-only'
import { cache } from 'react'
import { createHash, randomBytes } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { q } from './db'

export type User = {
  id: string; email: string | null; name: string; phone: string | null
  phone_verified_at: string | null; created_at: string; picture: string | null
  is_admin: boolean; blocked_at: string | null
}

const COOKIE = 'k_sid'
const DAYS = 60

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex')
export const newToken = () => randomBytes(32).toString('base64url')

/** Show login links / SMS codes on screen instead of sending them. Callers must also require
 *  `isDemoHost` (a host that is not a site's real domain), so this can never work on kuuluta.ee. */
export const isAuthDemo = () => process.env.AUTH_DEMO === '1'

export async function origin() {
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto.split(',')[0]}://${host.split(',')[0]}`
}

export async function clientIp() {
  const h = await headers()
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim()
  return /^[0-9a-f.:]+$/i.test(ip) ? ip : null
}

/** Only same-site relative paths, so `next` cannot redirect elsewhere. */
export const safeNext = (p: unknown) =>
  typeof p === 'string' && /^\/(?![/\\])[^\s]*$/.test(p) ? p : '/minu'

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null
  const [u] = await q<User>(
    `select u.id, u.email, u.name, u.phone, u.phone_verified_at, u.created_at, u.picture, u.is_admin, u.blocked_at
       from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now()`, [sha256(token)])
  return u ?? null
})

export async function requireUser(next: string) {
  const u = await getUser()
  if (!u) redirect(`/sisene?next=${encodeURIComponent(next)}`)
  return u
}

export async function startSession(userId: string) {
  const token = newToken()
  const h = await headers()
  await q(`insert into sessions (token_hash, user_id, expires_at, user_agent)
           values ($1, $2, now() + make_interval(days => $3), $4)`,
    [sha256(token), userId, DAYS, (h.get('user-agent') ?? '').slice(0, 300)])
  await q('update users set last_login_at = now() where id = $1', [userId])
  const secure = (await origin()).startsWith('https:')
  ;(await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure, path: '/', maxAge: DAYS * 86400 })
}

export async function endSession() {
  const c = await cookies()
  const token = c.get(COOKIE)?.value
  if (token) await q('delete from sessions where token_hash = $1', [sha256(token)])
  c.delete(COOKIE)
}

/** Finds the user by e-mail (case-insensitive) or creates one. */
export async function userForEmail(email: string, name?: string): Promise<string> {
  const e = email.trim().toLowerCase()
  const [found] = await q<{ id: string }>('select id from users where lower(email) = $1', [e])
  if (found) return found.id
  const [created] = await q<{ id: string }>(
    'insert into users (email, name) values ($1, $2) returning id', [e, (name || e.split('@')[0]).slice(0, 60)])
  return created.id
}

export const isEmail = (s: string) => s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
