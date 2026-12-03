'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { q } from '@/lib/db'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { getUser, origin } from '@/lib/auth'
import { allow } from '@/lib/rate'
import { getConversation, isBlockedBetween } from '@/lib/messages'
import { mailConfigured, sendMail } from '@/lib/mail'

export type MsgState = { error?: string; ok?: boolean }

const MAX = 2000
const clean = (s: unknown) => String(s ?? '').replace(/\r\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim()

/** E-mail the other side about a new message, at most once per conversation per 30 min. */
async function notify(recipientId: string, conversationId: string, title: string) {
  if (!mailConfigured()) return
  const [u] = await q<{ email: string | null }>('select email from users where id = $1', [recipientId])
  if (!u?.email || !(await allow(`notify:${recipientId}:${conversationId}`, 1, 1800))) return
  const url = `${await origin()}/minu/sonumid/${conversationId}`
  try {
    await sendMail(u.email, `Uus sõnum: ${title}`, `Sul on uus sõnum kuulutuse „${title}“ kohta.\n\nVasta siin: ${url}`)
  } catch (e) { console.error('notify failed', (e as Error).message) }
}

export async function startConversation(_prev: MsgState, fd: FormData): Promise<MsgState> {
  const { lang } = await getContext()
  const user = await getUser()
  if (!user) return { error: t(lang, 'err_generic') }
  if (user.blocked_at) return { error: t(lang, 'err_blocked') }
  const body = clean(fd.get('body'))
  if (body.length < 2 || body.length > MAX) return { error: t(lang, 'err_message') }
  const listingId = String(fd.get('listing_id') ?? '')
  if (!/^\d{1,18}$/.test(listingId)) return { error: t(lang, 'err_generic') }
  const [l] = await q<{ user_id: string; title: string }>(
    `select user_id, title from listings where id = $1 and status = 'active' and expires_at > now()`, [listingId])
  if (!l || l.user_id === user.id) return { error: t(lang, 'err_generic') }
  if (await isBlockedBetween(user.id, l.user_id)) return { error: t(lang, 'err_blocked_chat') }
  if (!(await allow(`chat:new:${user.id}`, 20, 3600)) || !(await allow(`msg:${user.id}`, 60, 3600))) return { error: t(lang, 'err_rate') }

  const [c] = await q<{ id: string }>(
    `insert into conversations (listing_id, buyer_id) values ($1, $2)
     on conflict (listing_id, buyer_id) do update set last_message_at = now() returning id::text`, [listingId, user.id])
  await q('insert into messages (conversation_id, sender_id, body) values ($1, $2, $3)', [c.id, user.id, body])
  await notify(l.user_id, c.id, l.title)
  redirect(`/minu/sonumid/${c.id}`)
}

export async function sendMessage(_prev: MsgState, fd: FormData): Promise<MsgState> {
  const { lang } = await getContext()
  const user = await getUser()
  if (!user) return { error: t(lang, 'err_generic') }
  if (user.blocked_at) return { error: t(lang, 'err_blocked') }
  const c = await getConversation(String(fd.get('conversation_id') ?? ''), user.id)
  if (!c) return { error: t(lang, 'err_generic') }
  if (c.blocked) return { error: t(lang, 'err_blocked_chat') }
  const body = clean(fd.get('body'))
  if (body.length < 1 || body.length > MAX) return { error: t(lang, 'err_message') }
  if (!(await allow(`msg:${user.id}`, 60, 3600))) return { error: t(lang, 'err_rate') }
  await q('insert into messages (conversation_id, sender_id, body) values ($1, $2, $3)', [c.id, user.id, body])
  await q('update conversations set last_message_at = now() where id = $1', [c.id])
  await notify(c.other_id, c.id, c.listing_title)
  revalidatePath(`/minu/sonumid/${c.id}`)
  return { ok: true }
}

/** Block or unblock the other person in a conversation. */
export async function toggleBlock(fd: FormData) {
  const user = await getUser()
  if (!user) return
  const c = await getConversation(String(fd.get('conversation_id') ?? ''), user.id)
  if (!c) return
  if (fd.get('op') === 'unblock') {
    await q('delete from user_blocks where blocker_id = $1 and blocked_id = $2', [user.id, c.other_id])
  } else {
    await q('insert into user_blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing', [user.id, c.other_id])
  }
  revalidatePath(`/minu/sonumid/${c.id}`)
}
