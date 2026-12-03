import 'server-only'
import { q } from './db'

export async function unreadCount(userId: string): Promise<number> {
  const [r] = await q<{ n: number }>(
    `select count(*)::int n from messages m
       join conversations c on c.id = m.conversation_id
       join listings l on l.id = c.listing_id
      where m.read_at is null and m.sender_id <> $1 and (c.buyer_id = $1 or l.user_id = $1)`, [userId])
  return r.n
}

export type InboxRow = {
  id: string; listing_id: string; listing_title: string; category_path: string; photo_url: string | null
  other_name: string; last_body: string; last_at: string; last_mine: boolean; unread: number; i_am_seller: boolean
}

export async function inbox(userId: string) {
  return q<InboxRow>(
    `select c.id::text, l.id::text listing_id, l.title listing_title, cat.path category_path,
            (select url from listing_photos p where p.listing_id = l.id order by sort limit 1) photo_url,
            case when c.buyer_id = $1 then s.name else b.name end other_name,
            lm.body last_body, lm.created_at last_at, lm.sender_id = $1 last_mine,
            (select count(*)::int from messages m where m.conversation_id = c.id and m.read_at is null and m.sender_id <> $1) unread,
            l.user_id = $1 i_am_seller
       from conversations c
       join listings l on l.id = c.listing_id
       join categories cat on cat.id = l.category_id
       join users b on b.id = c.buyer_id
       join users s on s.id = l.user_id
       join lateral (select body, created_at, sender_id from messages m where m.conversation_id = c.id
                      order by created_at desc limit 1) lm on true
      where c.buyer_id = $1 or l.user_id = $1
      order by c.last_message_at desc
      limit 200`, [userId])
}

export type Conversation = {
  id: string; listing_id: string; listing_title: string; category_path: string; listing_status: string
  price_cents: number | null; price_type: string; photo_url: string | null
  buyer_id: string; seller_id: string; other_id: string; other_name: string; blocked: boolean; i_blocked: boolean
}

/** The conversation if the user takes part in it, else null. `blocked` = either side blocked the other. */
export async function getConversation(id: string, userId: string): Promise<Conversation | null> {
  if (!/^\d{1,18}$/.test(id)) return null
  const [c] = await q<Conversation>(
    `select c.id::text, l.id::text listing_id, l.title listing_title, cat.path category_path, l.status listing_status,
            l.price_cents, l.price_type,
            (select url from listing_photos p where p.listing_id = l.id order by sort limit 1) photo_url,
            c.buyer_id, l.user_id seller_id,
            case when c.buyer_id = $2 then l.user_id else c.buyer_id end other_id,
            case when c.buyer_id = $2 then s.name else b.name end other_name,
            exists (select 1 from user_blocks ub where (ub.blocker_id = c.buyer_id and ub.blocked_id = l.user_id)
                                                  or (ub.blocker_id = l.user_id and ub.blocked_id = c.buyer_id)) blocked,
            exists (select 1 from user_blocks ub where ub.blocker_id = $2
                      and ub.blocked_id = case when c.buyer_id = $2 then l.user_id else c.buyer_id end) i_blocked
       from conversations c join listings l on l.id = c.listing_id join categories cat on cat.id = l.category_id
       join users b on b.id = c.buyer_id join users s on s.id = l.user_id
      where c.id = $1 and (c.buyer_id = $2 or l.user_id = $2)`, [id, userId])
  return c ?? null
}

export async function thread(conversationId: string) {
  return q<{ id: string; sender_id: string; body: string; created_at: string; read_at: string | null }>(
    `select id::text, sender_id, body, created_at, read_at from messages
      where conversation_id = $1 order by created_at, id`, [conversationId])
}

/** Returns how many messages were newly marked read. */
export async function markRead(conversationId: string, userId: string) {
  const r = await q(`update messages set read_at = now() where conversation_id = $1 and sender_id <> $2 and read_at is null returning id`,
    [conversationId, userId])
  return r.length
}

export async function isBlockedBetween(a: string, b: string) {
  const [r] = await q<{ x: boolean }>(
    `select exists (select 1 from user_blocks where (blocker_id = $1 and blocked_id = $2) or (blocker_id = $2 and blocked_id = $1)) x`, [a, b])
  return r.x
}
