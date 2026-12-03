import { headers } from 'next/headers'
import { q } from '@/lib/db'
import { clientIp, startSession } from '@/lib/auth'
import { verifyFirebaseIdToken } from '@/lib/firebase'
import { allow } from '@/lib/rate'

export const dynamic = 'force-dynamic'

/** Firebase sign-in (Google popup in the network bar) → our own session.
 *  The account is matched by Firebase UID, then by a *verified* e-mail, else created. */
export async function POST(req: Request) {
  const h = await headers()
  const o = h.get('origin')
  const host = h.get('x-forwarded-host') ?? h.get('host')
  if (!o || !host || new URL(o).host !== host) return Response.json({ error: 'origin' }, { status: 403 })
  const ip = await clientIp()
  if (ip && !(await allow(`fb:ip:${ip}`, 30, 3600))) return Response.json({ error: 'rate' }, { status: 429 })

  const body = (await req.json().catch(() => null)) as { idToken?: unknown } | null
  if (typeof body?.idToken !== 'string') return Response.json({ error: 'token' }, { status: 400 })
  let c
  try { c = await verifyFirebaseIdToken(body.idToken) } catch {
    return Response.json({ error: 'token' }, { status: 401 })
  }

  let [u] = await q<{ id: string }>('select id from users where firebase_uid = $1', [c.uid])
  if (!u && c.email && c.emailVerified) {
    ;[u] = await q<{ id: string }>(
      'update users set firebase_uid = $2 where lower(email) = $1 and firebase_uid is null returning id', [c.email, c.uid])
  }
  if (!u) {
    const name = (c.name || c.email?.split('@')[0] || 'Kasutaja').slice(0, 60)
    const insert = (email: string | null) => q<{ id: string }>(
      `insert into users (email, name, firebase_uid, picture) values ($1, $2, $3, $4)
       on conflict do nothing returning id`, [email, name, c.uid, c.picture ?? null])
    // The e-mail may already belong to an account linked to another Firebase UID: then keep it unset.
    ;[u] = await insert(c.email && c.emailVerified ? c.email : null)
    if (!u) [u] = await insert(null)
    if (!u) [u] = await q<{ id: string }>('select id from users where firebase_uid = $1', [c.uid]) // parallel first login
  } else if (c.picture) {
    await q('update users set picture = coalesce(picture, $2) where id = $1', [u.id, c.picture])
  }
  await startSession(u.id)
  return Response.json({ ok: true })
}
