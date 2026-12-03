import 'server-only'
import { q } from './db'

/** 64-bit difference hash: survives re-saving, resizing and small edits, so the same photo
 *  uploaded again (a common scam sign) gets the same value. */
export async function dhash(sharpImg: import('sharp').Sharp): Promise<string> {
  const px = await sharpImg.grayscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer()
  let bits = 0n
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    bits = (bits << 1n) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1n : 0n)
  }
  return bits.toString(16).padStart(16, '0')
}

/** Automatic checks when a listing is saved. Returns the reasons to hold it for a moderator
 *  (empty = publish). Reasons are short English codes + detail, shown in /adm1n. */
export async function checkListing(a: { userId: string; listingId?: string; title: string; description: string; photoIds: string[] }) {
  const reasons: string[] = []
  const text = `${a.title}\n${a.description}`.toLowerCase()
  const words = await q<{ word: string }>('select word from moderation_words')
  const hits = words.map(w => w.word).filter(w => text.includes(w))
  if (hits.length) reasons.push(`words: ${hits.join(', ')}`)

  if (a.photoIds.length) {
    const [dup] = await q<{ n: number }>(
      `select count(distinct o.user_id)::int n
         from uploads mine join uploads o on o.dhash = mine.dhash and o.user_id <> mine.user_id
         join listing_photos lp on lp.upload_id = o.id
        where mine.id = any($1::uuid[]) and mine.dhash is not null and mine.dhash <> '0000000000000000'`, [a.photoIds])
    if (dup.n > 0) reasons.push('photo used by another account')
  }

  if (!a.listingId) {
    const [v] = await q<{ n: number }>(
      `select count(*)::int n from listings where user_id = $1 and created_at > now() - interval '10 minutes'`, [a.userId])
    if (v.n >= 5) reasons.push(`velocity: ${v.n + 1} listings in 10 min`)
  }
  return reasons
}

/** 3 open reports from different people (or IPs) hold an active listing automatically. */
export async function holdIfReported(listingId: string) {
  await q(
    `update listings set status = 'held', moderation_note = 'reports: ' || (
        select count(*) from reports where listing_id = $1 and handled_at is null)
      where id = $1 and status = 'active' and (
        select count(distinct coalesce(reporter_id::text, host(reporter_ip), id::text))
          from reports where listing_id = $1 and handled_at is null) >= 3`, [listingId])
}
