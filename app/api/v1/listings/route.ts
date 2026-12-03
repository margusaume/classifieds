import { q } from '@/lib/db'
import { getCategories, subtreeIds } from '@/lib/categories'
import { findListings, listingUrl } from '@/lib/listings'
import { isLang, pick } from '@/lib/i18n'
import type { Site } from '@/lib/site'

export const dynamic = 'force-dynamic'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=60' }

/**
 * Add-on mode C. GET /api/v1/listings?site=kava-ee&category=elektroonika&q=teler&limit=10&lang=et
 * Returns the site's visible, active listings, newest first. URLs are absolute.
 */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const p = u.searchParams
  const [site] = await q<Site>('select * from sites where id = $1', [p.get('site') ?? 'kuuluta-ee'])
  if (!site) return Response.json({ error: 'unknown site' }, { status: 404, headers: CORS })
  const lang = isLang(p.get('lang')) ? p.get('lang') as 'et' : 'et'
  const cats = await getCategories(site)
  const catPath = p.get('category')
  const category = catPath ? cats.byPath.get(catPath) : undefined
  if (catPath && !category) return Response.json({ error: 'unknown category for this site' }, { status: 404, headers: CORS })
  const limit = Math.min(Math.max(Number(p.get('limit')) || 20, 1), 100)
  const offset = Math.max(Number(p.get('offset')) || 0, 0)
  const { rows, total } = await findListings(site, cats.visibleIds, {
    categoryIds: category ? subtreeIds(category) : undefined, q: p.get('q')?.slice(0, 100) || undefined, limit, offset,
  })
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  const proto = req.headers.get('x-forwarded-proto') ?? u.protocol.replace(':', '')
  const base = `${proto}://${host}`
  return Response.json({
    site: site.id, total, limit, offset,
    listings: rows.map(l => ({
      id: Number(l.id), title: l.title,
      price: l.price_cents == null ? null : l.price_cents / 100, price_type: l.price_type, currency: 'EUR',
      city: l.city, condition: l.condition,
      category: { path: l.category_path, name: pick(cats.byId.get(l.category_id)?.names, lang) },
      photo: l.photo_url, created_at: l.created_at, url: base + listingUrl(l),
    })),
  }, { headers: CORS })
}
