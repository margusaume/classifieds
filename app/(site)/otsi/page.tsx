import type { Metadata } from 'next'
import Link from 'next/link'
import { getContext } from '@/lib/site'
import { getCategories, topOf } from '@/lib/categories'
import { findListings } from '@/lib/listings'
import { formatNumber } from '@/lib/format'
import { pick, t } from '@/lib/i18n'
import { q as sql } from '@/lib/db'
import { ListingCard } from '../../components/ListingCard'
import { SearchBox } from '../../components/SearchBox'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { lang } = await getContext()
  const q = String((await searchParams).q ?? '').trim()
  return { title: q ? t(lang, 'results_for', { q }) : t(lang, 'search') }
}

export default async function SearchPage({ searchParams }: Props) {
  const { site, lang } = await getContext()
  const cats = await getCategories(site)
  const sp = await searchParams
  const query = String(Array.isArray(sp.q) ? sp.q[0] : sp.q ?? '').trim().slice(0, 100)
  const { rows, total } = await findListings(site, cats.visibleIds, { q: query || undefined, limit: 48 })

  // Top-level categories the results fall into, so a search can narrow to one.
  const facets = new Map<number, number>()
  if (query) {
    const ids = await sql<{ category_id: number; n: number }>(
      `select category_id, count(*)::int n from listings l
        where status = 'active' and expires_at > now() and (not site_only or site_id = $1)
          and (search @@ websearch_to_tsquery('simple', $2) or title ilike '%' || $2 || '%' or similarity(title, $2) > 0.3)
        group by category_id`, [site.id, query])
    for (const { category_id, n } of ids) {
      const c = cats.byId.get(category_id)
      if (!c || !cats.byPath.has(c.path)) continue
      const top = topOf(c)
      facets.set(top.id, (facets.get(top.id) ?? 0) + n)
    }
  }

  return (
    <>
      <div style={{ maxWidth: 640, marginBottom: 24 }}>
        <SearchBox big placeholder={t(lang, 'search_placeholder')} button={t(lang, 'search')} defaultValue={query} />
      </div>
      <div className="k-results-head">
        <h1 className="k-page-title" style={{ fontSize: 24, lineHeight: '30px' }}>
          {query ? t(lang, 'results_for', { q: query }) : t(lang, 'newest')}
        </h1>
        <p>{t(lang, 'found_n', { n: formatNumber(lang, total) })}</p>
      </div>
      {facets.size > 1 && (
        <div className="k-chips" aria-label={t(lang, 'in_categories')}>
          {[...facets].sort((a, b) => b[1] - a[1]).map(([id, n]) => {
            const c = cats.byId.get(id)!
            return <Link key={id} className="k-chip" href={`/${c.path}`}>{pick(c.names, lang)} <small>{n}</small></Link>
          })}
        </div>
      )}
      {rows.length === 0
        ? <div className="k-panel k-empty">{t(lang, 'no_results')}</div>
        : <div className="k-grid">{rows.map(l => <ListingCard key={l.id} l={l} lang={lang} byId={cats.byId} />)}</div>}
    </>
  )
}
