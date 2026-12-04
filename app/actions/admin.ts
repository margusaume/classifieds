'use server'
import { timingSafeEqual } from 'node:crypto'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { q } from '@/lib/db'
import { getUser, origin } from '@/lib/auth'
import { after } from 'next/server'
import { notifySavedSearches } from '@/lib/alerts'
import { logAction, requireAdmin } from '@/lib/admin'

const ID = /^\d{1,18}$/
const UUID = /^[0-9a-f-]{36}$/
const note = (fd: FormData) => String(fd.get('note') ?? '').trim().slice(0, 500) || null
const done = () => revalidatePath('/adm1n', 'layout')

/** First admin: whoever opens /adm1n/claim with ADMIN_CLAIM_TOKEN while logged in, as long as
 *  no admin exists yet. After that the token does nothing; more admins are made in /adm1n/kasutajad. */
export async function claimAdmin(fd: FormData) {
  const user = await getUser()
  const want = process.env.ADMIN_CLAIM_TOKEN ?? ''
  const got = String(fd.get('token') ?? '')
  const ok = want.length >= 24 && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want))
  if (!user || !ok) redirect('/adm1n/claim?viga=1')
  const r = await q<{ id: string }>(
    `update users set is_admin = true where id = $1 and not exists (select 1 from users where is_admin) returning id`, [user.id])
  if (!r.length) redirect('/adm1n/claim?viga=1')
  await logAction(user.id, 'claim_admin', 'user', user.id)
  redirect('/adm1n')
}

/** Approve: publish (held) or keep (reported) a listing, close its reports. */
export async function approveListing(fd: FormData) {
  const a = await requireAdmin()
  const id = String(fd.get('id') ?? '')
  if (!ID.test(id)) return
  const [prev] = await q<{ was: string }>(
    `with p as (select status from listings where id = $1)
     update listings set status = case when status = 'held' then 'active' else status end,
                  moderation_note = null, moderated_at = now() where id = $1 returning (select status from p) as was`, [id])
  // A held listing goes live only now: saved-search alerts fire at this point, not when it was posted.
  if (prev?.was === 'held') {
    const base = await origin()
    after(() => notifySavedSearches(id, base).catch(e => console.error('alerts', (e as Error).message)))
  }
  await q(`update reports set handled_at = now(), handled_by = $2, resolution = 'approved' where listing_id = $1 and handled_at is null`, [id, a.id])
  await logAction(a.id, 'approve', 'listing', id, note(fd))
  done()
}

/** Remove a listing for good (the seller cannot publish it again). */
export async function blockListing(fd: FormData) {
  const a = await requireAdmin()
  const id = String(fd.get('id') ?? '')
  if (!ID.test(id)) return
  const why = note(fd) ?? 'rules'
  await q(`update listings set status = 'blocked', moderation_note = $2, moderated_at = now() where id = $1`, [id, why])
  await q(`update reports set handled_at = now(), handled_by = $2, resolution = 'removed' where listing_id = $1 and handled_at is null`, [id, a.id])
  await logAction(a.id, 'block_listing', 'listing', id, why)
  done()
}

/** Close the reports but leave the listing as it is. */
export async function dismissReports(fd: FormData) {
  const a = await requireAdmin()
  const id = String(fd.get('id') ?? '')
  if (!ID.test(id)) return
  await q(`update reports set handled_at = now(), handled_by = $2, resolution = 'dismissed' where listing_id = $1 and handled_at is null`, [id, a.id])
  await logAction(a.id, 'dismiss', 'listing', id, note(fd))
  done()
}

/** Block a user: no posting, no messages, all their live listings are blocked. Unblock reverses the user flag only. */
export async function setUserBlocked(fd: FormData) {
  const a = await requireAdmin()
  const id = String(fd.get('user_id') ?? '')
  if (!UUID.test(id) || id === a.id) return
  if (fd.get('op') === 'unblock') {
    await q('update users set blocked_at = null, blocked_reason = null where id = $1', [id])
    await logAction(a.id, 'unblock_user', 'user', id)
  } else {
    const why = note(fd) ?? 'rules'
    await q('update users set blocked_at = now(), blocked_reason = $2 where id = $1', [id, why])
    await q(`update listings set status = 'blocked', moderation_note = 'user blocked: ' || $2, moderated_at = now()
              where user_id = $1 and status in ('active', 'held')`, [id, why])
    await q('delete from sessions where user_id = $1', [id])
    await logAction(a.id, 'block_user', 'user', id, why)
  }
  done()
}

export async function setUserAdmin(fd: FormData) {
  const a = await requireAdmin()
  const id = String(fd.get('user_id') ?? '')
  if (!UUID.test(id) || id === a.id) return
  const on = fd.get('op') === 'grant'
  await q('update users set is_admin = $2 where id = $1', [id, on])
  await logAction(a.id, on ? 'grant_admin' : 'revoke_admin', 'user', id)
  done()
}

export async function editWord(fd: FormData) {
  const a = await requireAdmin()
  const word = String(fd.get('word') ?? '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60)
  if (word.length < 2) return
  if (fd.get('op') === 'remove') {
    await q('delete from moderation_words where word = $1', [word])
    await logAction(a.id, 'word_remove', 'word', word)
  } else {
    await q('insert into moderation_words (word) values ($1) on conflict do nothing', [word])
    await logAction(a.id, 'word_add', 'word', word)
  }
  done()
}
