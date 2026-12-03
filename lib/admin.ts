import 'server-only'
import { notFound } from 'next/navigation'
import { getUser } from './auth'
import { q } from './db'

/** Admin pages answer 404 to everyone else, so their existence is not advertised.
 *  Before launch: move to adm1n.kuuluta.ee behind Cloudflare Access (owner's admin convention). */
export async function requireAdmin() {
  const u = await getUser()
  if (!u?.is_admin || u.blocked_at) notFound()
  return u
}

export async function logAction(adminId: string, action: string, targetType: string, targetId: string, note?: string | null) {
  await q('insert into admin_actions (admin_id, action, target_type, target_id, note) values ($1, $2, $3, $4, $5)',
    [adminId, action, targetType, targetId, note ?? null])
}
