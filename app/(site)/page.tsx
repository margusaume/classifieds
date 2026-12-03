import Link from 'next/link'
import { getContext } from '@/lib/site'
import { getCategories } from '@/lib/categories'
import { findListings } from '@/lib/listings'
import { formatNumber } from '@/lib/format'
import { pick, t } from '@/lib/i18n'
import { CategoryIcon } from '../components/CategoryIcon'
import { ListingCard } from '../components/ListingCard'
import { SearchBox } from '../components/SearchBox'

export default async function Home() {
  const { site, lang } = await getContext()
  const { roots, byId, visibleIds } = await getCategories(site)
  const { rows, total } = await findListings(site, visibleIds, { limit: 16 })
  const tops = roots.map(r => {
    let top = r
    while (top.parent) top = top.parent
    return { c: r, icon: r.icon ?? top.icon, tint: r.tint ?? top.tint }
  })
  return (
    <>
      <section className="k-hero">
        <h1>{t(lang, 'hero_title')}</h1>
        <p>{t(lang, 'hero_sub', { n: formatNumber(lang, total) })}</p>
        <SearchBox big placeholder={t(lang, 'search_placeholder')} button={t(lang, 'search')} />
      </section>

      <section className="k-section">
        <div className="k-section-head">
          <h2>{t(lang, 'categories')}</h2>
          <Link href="/kategooriad">{t(lang, 'all_categories')}</Link>
        </div>
        <div className="k-cats">
          {tops.map(({ c, icon, tint }) => (
            <Link key={c.id} href={`/${c.path}`} className={`k-cat t-${tint}`}>
              <span className="k-icon-box"><CategoryIcon name={icon} /></span>
              <span><b>{pick(c.names, lang)}</b><small>{t(lang, 'listings_n', { n: formatNumber(lang, c.count) })}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="k-section">
        <div className="k-section-head">
          <h2>{t(lang, 'newest')}</h2>
          <Link href="/otsi">{t(lang, 'see_all')}</Link>
        </div>
        <div className="k-grid">
          {rows.map(l => <ListingCard key={l.id} l={l} lang={lang} byId={byId} />)}
        </div>
      </section>
    </>
  )
}
