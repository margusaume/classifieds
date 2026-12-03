import { q } from '@/lib/db'
import { getCategories, subtreeIds } from '@/lib/categories'
import { findListings } from '@/lib/listings'
import { isLang, pick, t } from '@/lib/i18n'
import type { Site } from '@/lib/site'
import { ListingCard } from '../../components/ListingCard'
import { AutoHeight } from './AutoHeight'

type Props = { searchParams: Promise<Record<string, string | undefined>> }

/** /embed?site=kava-ee&category=elektroonika/telerid&limit=6&lang=et — a strip of listings for an iframe. */
export default async function Embed({ searchParams }: Props) {
  const sp = await searchParams
  const [site] = await q<Site>('select * from sites where id = $1', [sp.site ?? 'kuuluta-ee'])
  if (!site) return <p>Unknown site</p>
  const lang = isLang(sp.lang) ? sp.lang : isLang(site.default_lang) ? site.default_lang : 'et'
  const cats = await getCategories(site)
  const category = sp.category ? cats.byPath.get(sp.category) : undefined
  const limit = Math.min(Math.max(Number(sp.limit) || 6, 1), 12)
  const { rows } = await findListings(site, cats.visibleIds, { categoryIds: category ? subtreeIds(category) : undefined, limit })
  const more = category ? `/${category.path}` : '/'
  return (
    <div className="k-embed-wrap">
      <div className="k-embed-head">
        <b>{category ? pick(category.names, lang) : t(lang, 'newest')}</b>
        <a className="k-link" href={more} target="_top">{t(lang, 'more_on')} →</a>
      </div>
      <div className="k-strip">
        {rows.map(l => <ListingCard key={l.id} l={l} lang={lang} byId={cats.byId} target="_top" />)}
      </div>
      <AutoHeight skin={site.skin} />
    </div>
  )
}
