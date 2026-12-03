import { q } from './db'
import { slugify } from './format'
import type { Site } from './site'

export type ListingRow = {
  id: string; title: string; description: string; price_cents: number | null; price_type: string
  condition: string | null; city: string | null; attrs: Record<string, string | number>
  created_at: string; expires_at: string; views: number; category_id: number; category_path: string
  photo_url: string | null; site_id: string
}

export const listingUrl = (l: { id: string | number; title: string; category_path: string }) =>
  `/${l.category_path}/${slugify(l.title)}-${l.id}`

export type Filter = {
  categoryIds?: number[]; q?: string
  priceMin?: number; priceMax?: number; city?: string
  sort?: 'new' | 'cheap' | 'dear'; limit?: number; offset?: number
}

const COLS = `l.id::text, l.title, l.description, l.price_cents, l.price_type, l.condition, l.city, l.attrs,
  l.created_at, l.expires_at, l.views, l.category_id, c.path as category_path, l.site_id,
  (select url from listing_photos p where p.listing_id = l.id order by sort limit 1) as photo_url`

/** Active listings visible on the site. `visibleIds` limits a site with its own category roots. */
export async function findListings(site: Site, visibleIds: number[], f: Filter) {
  const where = [`l.status = 'active'`, `l.expires_at > now()`, `(not l.site_only or l.site_id = $1)`]
  const params: unknown[] = [site.id]
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)) }
  if (site.category_paths.length) add('l.category_id = any(?)', visibleIds)
  if (f.categoryIds) add('l.category_id = any(?)', f.categoryIds)
  if (f.q) {
    params.push(f.q)
    const n = params.length
    where.push(`(l.search @@ websearch_to_tsquery('simple', $${n}) or l.title ilike '%' || $${n} || '%' or similarity(l.title, $${n}) > 0.3)`)
  }
  if (f.priceMin != null) add('l.price_cents >= ?', Math.round(f.priceMin * 100))
  if (f.priceMax != null) add('l.price_cents <= ?', Math.round(f.priceMax * 100))
  if (f.city) add('l.city = ?', f.city)
  const order = f.sort === 'cheap' ? 'l.price_cents asc nulls last, l.created_at desc'
    : f.sort === 'dear' ? 'l.price_cents desc nulls last, l.created_at desc'
    : 'l.created_at desc'
  const w = where.join(' and ')
  const limit = Math.min(Math.max(f.limit ?? 24, 1), 100)
  const offset = Math.max(f.offset ?? 0, 0)
  const [rows, [{ total }]] = await Promise.all([
    q<ListingRow>(`select ${COLS} from listings l join categories c on c.id = l.category_id
      where ${w} order by ${order} limit ${limit} offset ${offset}`, params),
    q<{ total: number }>(`select count(*)::int total from listings l where ${w}`, params),
  ])
  return { rows, total }
}

export type ListingFull = ListingRow & {
  status: string; site_only: boolean; user_id: string; seller_name: string; seller_since: string; seller_phone: boolean
  photos: { url: string; width: number | null; height: number | null }[]
}

export async function getListing(id: string): Promise<ListingFull | null> {
  if (!/^\d{1,18}$/.test(id)) return null
  const [row] = await q<ListingFull>(
    `select ${COLS}, case when l.status = 'active' and l.expires_at <= now() then 'expired' else l.status end as status,
            l.site_only, l.user_id, u.name as seller_name, u.created_at as seller_since,
            u.phone is not null and u.phone_verified_at is not null as seller_phone,
            coalesce((select json_agg(json_build_object('url', p.url, 'width', p.width, 'height', p.height) order by p.sort)
                        from listing_photos p where p.listing_id = l.id), '[]') as photos
       from listings l join categories c on c.id = l.category_id join users u on u.id = l.user_id
      where l.id = $1`, [id])
  return row ?? null
}

export async function cities(site: Site) {
  const rows = await q<{ city: string }>(
    `select city from listings where status = 'active' and expires_at > now() and city is not null and (not site_only or site_id = $1)
      group by city order by count(*) desc, city`, [site.id])
  return rows.map(r => r.city)
}
