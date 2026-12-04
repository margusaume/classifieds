import { CategoryIcon } from './CategoryIcon'
import { formatPrice, timeAgo } from '@/lib/format'
import { t, type Lang } from '@/lib/i18n'
import { listingUrl, type ListingRow } from '@/lib/listings'
import { cardOf, fieldsOf, topOf, type Category } from '@/lib/categories'
import { cardSummary } from '@/lib/fields'
import { thumbUrl } from '@/lib/photos'

export function ListingCard({ l, lang, byId, target }: {
  l: ListingRow; lang: Lang; byId: Map<number, Category>; target?: '_top' | '_blank'
}) {
  const cat = byId.get(l.category_id)
  const top = cat ? topOf(cat) : undefined
  const summary = cat ? cardSummary(cardOf(cat), fieldsOf(cat), l.attrs, lang) : ''
  return (
    <a className="k-card" href={listingUrl(l)} target={target}>
      <div className={`k-ph t-${top?.tint ?? 'none'}`}>
        {l.photo_url
          ? <img src={thumbUrl(l.photo_url)} alt="" loading="lazy" />
          : <CategoryIcon name={top?.icon} size={44} />}
        {l.price_type === 'free' && <span className="k-badge">{t(lang, 'free')}</span>}
      </div>
      <div className="k-card-body">
        <div className="k-price">
          {formatPrice(lang, l.price_cents, l.price_type)}
          {l.price_type === 'negotiable' && l.price_cents != null && <small>{t(lang, 'negotiable')}</small>}
        </div>
        <h3 className="k-card-title">{l.title}</h3>
        {summary && <p className="k-card-specs">{summary}</p>}
        <div className="k-meta">
          {l.city && <span>{l.city}</span>}
          <span>{timeAgo(lang, l.created_at)}</span>
        </div>
      </div>
    </a>
  )
}
