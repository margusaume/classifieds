import 'server-only'
import { q } from './db'
import { getCategories } from './categories'
import { findListings, listingUrl } from './listings'
import { formatPrice } from './format'
import { categorySearch } from './search'
import { mailConfigured, sendMail } from './mail'
import type { Site } from './site'

/** Saved-search alerts: when a listing goes live, every saved search whose category contains it
 *  and whose filters match gets one e-mail. Matching reuses the category page's own filter
 *  (categorySearch + findListings), so an alert never disagrees with what the page shows. */

const PER_DAY = 20 // e-mails per saved search per day, so a burst of listings can't flood anyone

export async function notifySavedSearches(listingId: string, fallbackOrigin: string) {
  const [l] = await q<{ id: string; title: string; price_cents: number | null; price_type: string; city: string | null; user_id: string; category_path: string }>(
    `select l.id::text, l.title, l.price_cents, l.price_type, l.city, l.user_id, c.path category_path
       from listings l join categories c on c.id = l.category_id
      where l.id = $1 and l.status = 'active' and l.expires_at > now()`, [listingId])
  if (!l) return 0
  const searches = await q<{ id: string; params: Record<string, string>; label: string; unsub_token: string; email: string; site: Site; cat_path: string }>(
    `select s.id::text, s.params, s.label, s.unsub_token, u.email, to_jsonb(st) site, c.path cat_path
       from saved_searches s
       join users u on u.id = s.user_id
       join sites st on st.id = s.site_id
       join categories c on c.id = s.category_id
      where (c.path = $1 or $1 like c.path || '/%')
        and s.user_id <> $2 and u.email is not null and u.blocked_at is null
        and (s.sent_day is distinct from current_date or s.sent_count < $3)`, [l.category_path, l.user_id, PER_DAY])
  let sent = 0
  for (const s of searches) {
    const cats = await getCategories(s.site)
    const category = cats.byPath.get(s.cat_path)
    if (!category) continue // the search's site no longer shows that category
    const { filter } = categorySearch(category, s.params)
    const { total } = await findListings(s.site, cats.visibleIds, { ...filter, ids: [l.id], limit: 1 })
    if (!total) continue
    const base = s.site.domains[0] ? `https://${s.site.domains[0]}` : fallbackOrigin
    const url = `${base}${listingUrl(l)}`
    const price = formatPrice('et', l.price_cents, l.price_type)
    const text = `Tere!\n\nSinu otsingule „${s.label}“ lisandus uus kuulutus:\n\n${l.title}\n${price}${l.city ? ' · ' + l.city : ''}\n${url}\n\n`
      + `Kõik salvestatud otsingud: ${base}/minu/otsingud\nLõpeta see teavitus: ${base}/otsing/loobu?t=${s.unsub_token}\n`
    try {
      if (mailConfigured()) await sendMail(s.email, `Uus kuulutus: ${l.title}`, text)
      else console.log(`[alerts] mail not configured; would notify search ${s.id} about listing ${l.id}`)
      await q(`update saved_searches set sent_count = case when sent_day = current_date then sent_count + 1 else 1 end,
                                         sent_day = current_date where id = $1`, [s.id])
      sent++
    } catch (e) { console.error('alert failed', s.id, (e as Error).message) }
  }
  return sent
}
