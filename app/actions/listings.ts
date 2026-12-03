'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { pool, q } from '@/lib/db'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { getUser } from '@/lib/auth'
import { allow } from '@/lib/rate'
import { fieldsOf, getCategories } from '@/lib/categories'
import { listingUrl } from '@/lib/listings'
import { MAX_PHOTOS, photoUrl } from '@/lib/photos'
import { checkListing } from '@/lib/moderation'

export type PostState = { error?: string }

const PRICE_TYPES = ['fixed', 'negotiable', 'free', 'swap'] as const
const CONDITIONS = ['new', 'like_new', 'used', 'for_parts'] as const
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** "1 200,50" / "1200.5" / "€ 99" → cents; null when empty; NaN when not a number. */
function parsePrice(raw: string): number | null {
  const s = raw.replace(/[\s€]/g, '').replace(',', '.')
  if (!s) return null
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return NaN
  return Math.round(Number(s) * 100)
}

export async function saveListing(_prev: PostState, fd: FormData): Promise<PostState> {
  const { site, lang } = await getContext()
  const user = await getUser()
  if (!user) return { error: t(lang, 'err_generic') }
  if (user.blocked_at) return { error: t(lang, 'err_blocked') }
  if (String(fd.get('website') ?? '')) return { error: t(lang, 'err_generic') } // honeypot

  const sellerName = String(fd.get('seller_name') ?? '').trim().replace(/\s+/g, ' ')
  if (sellerName.length < 2 || sellerName.length > 60) return { error: t(lang, 'err_name') }

  const editId = String(fd.get('id') ?? '')
  if (editId && !/^\d{1,18}$/.test(editId)) return { error: t(lang, 'err_generic') }

  const cats = await getCategories(site)
  const category = cats.byId.get(Number(fd.get('category_id')))
  if (!category || category.children.length || !cats.visibleIds.includes(category.id)) return { error: t(lang, 'err_category') }

  const title = String(fd.get('title') ?? '').trim().replace(/\s+/g, ' ')
  if (title.length < 3 || title.length > 120) return { error: t(lang, 'err_title') }
  const description = String(fd.get('description') ?? '').trim().replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n')
  if (description.length > 5000) return { error: t(lang, 'err_desc') }

  const priceType = String(fd.get('price_type'))
  if (!(PRICE_TYPES as readonly string[]).includes(priceType)) return { error: t(lang, 'err_price') }
  const price = priceType === 'fixed' || priceType === 'negotiable' ? parsePrice(String(fd.get('price') ?? '')) : null
  if (Number.isNaN(price) || (priceType === 'fixed' && price == null)) return { error: t(lang, 'err_price') }

  const condRaw = String(fd.get('condition') ?? '')
  const condition = (CONDITIONS as readonly string[]).includes(condRaw) ? condRaw : null
  const city = String(fd.get('city') ?? '').trim().replace(/\s+/g, ' ').slice(0, 60) || null

  const attrs: Record<string, string | number> = {}
  for (const f of fieldsOf(category)) {
    const v = String(fd.get(`attr_${f.key}`) ?? '').trim()
    if (!v) continue
    if (f.type === 'select') { if (f.options?.some(o => o.v === v)) attrs[f.key] = v }
    else if (f.type === 'number') { const n = Number(v.replace(/\s/g, '').replace(',', '.')); if (Number.isFinite(n) && n >= 0 && n < 1e9) attrs[f.key] = n }
    else attrs[f.key] = v.slice(0, 100)
  }

  const photoIds = [...new Set(String(fd.get('photos') ?? '').split(',').filter(id => UUID.test(id)))].slice(0, MAX_PHOTOS)
  const owned = photoIds.length
    ? new Set((await q<{ id: string }>('select id from uploads where user_id = $1 and id = any($2::uuid[])', [user.id, photoIds])).map(r => r.id))
    : new Set<string>()
  const photos = photoIds.filter(id => owned.has(id))

  if (!editId && !(await allow(`post:${user.id}`, 20, 86400))) return { error: t(lang, 'err_rate') }

  // Automatic checks: a hit sends the listing to the moderation queue instead of publishing it.
  const reasons = await checkListing({ userId: user.id, listingId: editId || undefined, title, description, photoIds: photos })
  const hold = reasons.length ? reasons.join('; ') : null

  const client = await pool.connect()
  let id = editId
  try {
    await client.query('begin')
    if (sellerName !== user.name) await client.query('update users set name = $2 where id = $1', [user.id, sellerName])
    if (editId) {
      const r = await client.query(
        `update listings set category_id = $3, title = $4, description = $5, price_cents = $6, price_type = $7,
                condition = $8, city = $9, attrs = $10, updated_at = now(),
                status = case when $11::text is not null then 'held' else status end,
                moderation_note = coalesce($11, moderation_note)
          where id = $1 and user_id = $2 and status not in ('removed', 'blocked')`,
        [editId, user.id, category.id, title, description, price, priceType, condition, city, attrs, hold])
      if (!r.rowCount) { await client.query('rollback'); return { error: t(lang, 'err_generic') } }
      await client.query('delete from listing_photos where listing_id = $1', [editId])
    } else {
      const r = await client.query<{ id: string }>(
        `insert into listings (user_id, site_id, category_id, title, description, price_cents, price_type,
                               condition, country, city, attrs, status, moderation_note)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id::text`,
        [user.id, site.id, category.id, title, description, price, priceType, condition, site.country, city, attrs,
         hold ? 'held' : 'active', hold])
      id = r.rows[0].id
    }
    for (const [i, pid] of photos.entries()) {
      await client.query(
        `insert into listing_photos (listing_id, url, width, height, sort, upload_id)
         select $1, $2, width, height, $3, id from uploads where id = $4`, [id, photoUrl(pid), i, pid])
    }
    await client.query('commit')
  } catch (e) {
    await client.query('rollback').catch(() => {})
    console.error('saveListing failed', (e as Error).message)
    return { error: t(lang, 'err_generic') }
  } finally {
    client.release()
  }
  revalidatePath('/', 'layout')
  redirect(listingUrl({ id, title, category_path: category.path }))
}

/** Renew (+30 days, reactivates expired), take down, or publish again. Owner only. */
export async function listingAction(fd: FormData) {
  const user = await getUser()
  const id = String(fd.get('id') ?? '')
  const op = String(fd.get('op') ?? '')
  if (!user || !/^\d{1,18}$/.test(id)) return
  // Held and blocked listings are the moderator's: the owner cannot publish them.
  if (op === 'renew' || op === 'republish') {
    if (user.blocked_at) return
    await q(`update listings set status = 'active', expires_at = now() + interval '30 days', updated_at = now()
              where id = $1 and user_id = $2 and status in ('active', 'expired', 'removed')
                and moderation_note is null`, [id, user.id]) // a held-then-removed listing keeps its note
  } else if (op === 'remove') {
    await q(`update listings set status = 'removed', updated_at = now()
              where id = $1 and user_id = $2 and status in ('active', 'expired', 'held')`, [id, user.id])
  }
  revalidatePath('/', 'layout')
}
