import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { Bell, BellRing, ChevronDown, Eye, MapPin, MessageCircle, Clock, Pencil } from 'lucide-react'
import { saveSearch } from '@/app/actions/searches'
import { categorySearch } from '@/lib/search'
import { getContext } from '@/lib/site'
import { fieldsOf, getCategories, subtreeIds, topOf, trail, type Category } from '@/lib/categories'
import { filterKind, showValue } from '@/lib/fields'
import { RADII } from '@/lib/places'
import { cities, findListings, getListing, listingUrl, type ListingFull } from '@/lib/listings'
import { formatDate, formatNumber, formatPrice, timeAgo } from '@/lib/format'
import { pick, t, type Key, type Lang } from '@/lib/i18n'
import { q } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { thumbUrl } from '@/lib/photos'
import { CategoryIcon } from '../../components/CategoryIcon'
import { ListingCard } from '../../components/ListingCard'
import { PhoneButton } from '../../components/PhoneButton'
import { MessageBox } from '../../components/MessageBox'
import { ReportForm } from '../../components/ReportForm'
import { REASONS } from '@/lib/report-reasons'

type Props = { params: Promise<{ slug: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

const PAGE = 24

async function resolve(slug: string[]) {
  const { site, lang } = await getContext()
  const cats = await getCategories(site)
  const path = slug.map(decodeURIComponent).join('/')
  const category = cats.byPath.get(path)
  if (category) return { kind: 'category' as const, site, lang, cats, category }
  const m = slug[slug.length - 1]?.match(/-(\d+)$/) ?? slug[slug.length - 1]?.match(/^(\d+)$/)
  if (!m) return null
  const listing = await getListing(m[1])
  if (!listing) return null
  // Expired or taken-down listings stay visible to their owner only (with a notice).
  const user = await getUser()
  const isOwner = user?.id === listing.user_id
  if (listing.status !== 'active' && !isOwner && !user?.is_admin) return null // admins review held listings
  if (listing.site_only && listing.site_id !== site.id) return null
  const lc = cats.byId.get(listing.category_id)
  if (!lc || !cats.byPath.has(lc.path)) return null // not part of this site's view
  return { kind: 'listing' as const, site, lang, cats, listing, category: lc, isOwner, userId: user?.id ?? null }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve((await params).slug)
  if (!r) return {}
  if (r.kind === 'category') return { title: pick(r.category.names, r.lang) }
  return { title: r.listing.title, description: r.listing.description.slice(0, 160) }
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params
  const r = await resolve(slug)
  if (!r) notFound()
  if (r.kind === 'listing') {
    const canonical = listingUrl(r.listing)
    if ('/' + slug.join('/') !== canonical) permanentRedirect(canonical)
    return <ListingView {...r} />
  }
  return <CategoryView {...r} sp={await searchParams} />
}

function Crumbs({ c, lang, last }: { c: Category; lang: Lang; last?: boolean }) {
  const items = trail(c)
  return (
    <nav className="k-crumbs" aria-label="Breadcrumb">
      <Link href="/">{t(lang, 'home')}</Link>
      {items.map((x, i) => (
        <span key={x.id} style={{ display: 'contents' }}>
          <span aria-hidden>›</span>
          {i === items.length - 1 && !last ? <span>{pick(x.names, lang)}</span> : <Link href={`/${x.path}`}>{pick(x.names, lang)}</Link>}
        </span>
      ))}
    </nav>
  )
}

const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const num = (v: string) => (v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.'))) ? Number(v.replace(',', '.')) : undefined)

async function CategoryView({ site, lang, cats, category, sp }: {
  site: Awaited<ReturnType<typeof getContext>>['site']; lang: Lang
  cats: Awaited<ReturnType<typeof getCategories>>; category: Category; sp: Record<string, string | string[] | undefined>
}) {
  const top = topOf(category)
  const search = categorySearch(category, sp)
  const { min, max, city, radius, fields, attrs } = search
  const sort = (['new', 'cheap', 'dear'] as const).find(s => s === str(sp.sort)) ?? 'new'
  const page = Math.max(1, Math.floor(num(str(sp.lk)) ?? 1))
  const [{ rows, total }, cityList] = await Promise.all([
    findListings(site, cats.visibleIds, { ...search.filter, categoryIds: subtreeIds(category), sort, limit: PAGE, offset: (page - 1) * PAGE }),
    cities(site),
  ])
  const user = await getUser()
  const [saved] = user && search.active
    ? await q<{ id: string }>('select id::text from saved_searches where user_id = $1 and category_id = $2 and params = $3::jsonb',
        [user.id, category.id, JSON.stringify(search.params)])
    : []
  const siblings = category.children.length ? category.children : (category.parent && cats.byPath.has(category.parent.path) ? category.parent.children : [])
  const qs = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams()
    const base: Record<string, string | number | undefined> = { ...search.params, sort: sort === 'new' ? undefined : sort, ...over }
    for (const [k, v] of Object.entries(base)) if (v !== undefined && v !== '') p.set(k, String(v))
    const s = p.toString()
    return s ? `?${s}` : ''
  }
  const pages = Math.ceil(total / PAGE)
  const sortKeys: [string, Key][] = [['new', 'sort_new'], ['cheap', 'sort_cheap'], ['dear', 'sort_dear']]
  return (
    <>
      <Crumbs c={category} lang={lang} />
      <div className="k-cat-head">
        <span className={`k-icon-box t-${top.tint}`}><CategoryIcon name={top.icon} size={28} /></span>
        <div>
          <h1 className="k-page-title" style={{ margin: 0 }}>{pick(category.names, lang)}</h1>
          <p className="k-sub">{t(lang, 'listings_n', { n: formatNumber(lang, category.count) })}</p>
        </div>
      </div>
      {siblings.length > 0 && (
        <div className="k-chips">
          {siblings.map(s => (
            <Link key={s.id} href={`/${s.path}`} className="k-chip" aria-current={s.id === category.id ? 'page' : undefined}>
              {pick(s.names, lang)} <small>{s.count}</small>
            </Link>
          ))}
        </div>
      )}
      <div className="k-layout">
        <aside className="k-filters-wrap">
          <form className="k-panel k-filters" method="get">
            <details open>
              <summary>{t(lang, 'filters')} <ChevronDown size={18} aria-hidden /></summary>
              <div className="k-filters" style={{ marginTop: 16 }}>
                <div className="k-field">
                  <span>{t(lang, 'price')}</span>
                  <div className="k-row">
                    <input className="k-input" name="min" inputMode="decimal" placeholder={t(lang, 'price_from')} defaultValue={str(sp.min)} aria-label={t(lang, 'price_from')} />
                    <input className="k-input" name="max" inputMode="decimal" placeholder={t(lang, 'price_to')} defaultValue={str(sp.max)} aria-label={t(lang, 'price_to')} />
                  </div>
                </div>
                {fields.map(f => filterKind(f) === 'eq' ? (
                  <label className="k-field" key={f.key}>
                    <span>{pick(f.label, lang)}</span>
                    <select className="k-select" name={`a_${f.key}`} defaultValue={str(sp[`a_${f.key}`])}>
                      <option value="">{t(lang, 'any')}</option>
                      {f.options?.map(o => <option key={o.v} value={o.v}>{pick(o, lang)}</option>)}
                    </select>
                  </label>
                ) : (
                  <div className="k-field" key={f.key}>
                    <span>{pick(f.label, lang)}{f.unit ? ` (${f.unit})` : ''}</span>
                    <div className="k-row">
                      <input className="k-input" name={`a_${f.key}_min`} inputMode="decimal" placeholder={t(lang, 'from')} defaultValue={str(sp[`a_${f.key}_min`])} aria-label={`${pick(f.label, lang)} ${t(lang, 'from')}`} />
                      <input className="k-input" name={`a_${f.key}_max`} inputMode="decimal" placeholder={t(lang, 'to')} defaultValue={str(sp[`a_${f.key}_max`])} aria-label={`${pick(f.label, lang)} ${t(lang, 'to')}`} />
                    </div>
                  </div>
                ))}
                <label className="k-field">
                  <span>{t(lang, 'city')}</span>
                  <select className="k-select" name="linn" defaultValue={city ?? ''}>
                    <option value="">{t(lang, 'all_cities')}</option>
                    {cityList.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="k-field">
                  <span>{t(lang, 'radius')}</span>
                  <select className="k-select" name="r" defaultValue={radius ? String(radius) : ''}>
                    <option value="">{t(lang, 'radius_town')}</option>
                    {RADII.map(r => <option key={r} value={r}>{t(lang, 'radius_km', { n: r })}</option>)}
                  </select>
                </label>
                {sort !== 'new' && <input type="hidden" name="sort" value={sort} />}
                <button className="k-btn k-btn--accent k-btn--block" type="submit">{t(lang, 'filter')}</button>
                {(min != null || max != null || city || attrs.length > 0) && <Link href={`/${category.path}`} className="k-link" style={{ textAlign: 'center' }}>{t(lang, 'clear')}</Link>}
              </div>
            </details>
          </form>
        </aside>
        <section>
          <div className="k-results-head">
            <p>{t(lang, 'found_n', { n: formatNumber(lang, total) })}</p>
            {search.active && (saved ? (
              <Link className="k-btn k-btn--sm" href="/minu/otsingud"><BellRing size={16} aria-hidden />{t(lang, 'alert_on')}</Link>
            ) : user ? (
              <form action={saveSearch}>
                <input type="hidden" name="category_id" value={category.id} />
                <input type="hidden" name="params" value={JSON.stringify(search.params)} />
                <button className="k-btn k-btn--sm"><Bell size={16} aria-hidden />{t(lang, 'alert_save')}</button>
              </form>
            ) : (
              <Link className="k-btn k-btn--sm" href={`/sisene?next=${encodeURIComponent(`/${category.path}${qs({})}`)}`}><Bell size={16} aria-hidden />{t(lang, 'alert_save')}</Link>
            ))}
            <nav className="k-sort" aria-label={t(lang, 'sort')}>
              {sortKeys.map(([k, label]) => (
                <Link key={k} href={qs({ sort: k === 'new' ? undefined : k, lk: undefined })} aria-current={sort === k ? 'true' : undefined}>{t(lang, label)}</Link>
              ))}
            </nav>
          </div>
          {rows.length === 0
            ? <div className="k-panel k-empty">{t(lang, 'no_results')}</div>
            : <div className="k-grid k-grid--3">{rows.map(l => <ListingCard key={l.id} l={l} lang={lang} byId={cats.byId} />)}</div>}
          {pages > 1 && (
            <nav className="k-pager">
              {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
                <Link key={p} className={`k-btn k-btn--sm${p === page ? ' k-btn--accent' : ''}`} href={qs({ lk: p === 1 ? undefined : p })}>{p}</Link>
              ))}
            </nav>
          )}
        </section>
      </div>
    </>
  )
}

const COND: Record<string, Key> = { new: 'cond_new', like_new: 'cond_like_new', used: 'cond_used', for_parts: 'cond_for_parts' }

async function ListingView({ site, lang, cats, listing, category, isOwner, userId }: {
  site: Awaited<ReturnType<typeof getContext>>['site']; lang: Lang
  cats: Awaited<ReturnType<typeof getCategories>>; listing: ListingFull; category: Category; isOwner: boolean
  userId: string | null
}) {
  const top = topOf(category)
  const fields = fieldsOf(category)
  const specs = fields.flatMap(f => {
    const shown = showValue(f, listing.attrs?.[f.key], lang)
    return shown ? [[pick(f.label, lang), shown] as const] : []
  })
  const [{ rows: similar }] = await Promise.all([
    findListings(site, cats.visibleIds, { categoryIds: [listing.category_id], limit: 5 }),
    isOwner ? null : q('update listings set views = views + 1 where id = $1', [listing.id]),
  ])
  const [conv] = userId && !isOwner
    ? await q<{ id: string }>('select id::text from conversations where listing_id = $1 and buyer_id = $2', [listing.id, userId])
    : []
  const more = similar.filter(s => s.id !== listing.id).slice(0, 4)
  // Tyres (or a wheel set with tyres): warn when the tread is under the Estonian minimum for its season.
  const a = listing.attrs ?? {}
  const tread = typeof a.tread_mm === 'number' ? a.tread_mm : null
  const winter = String(a.season ?? '').startsWith('winter')
  const treadLow = tread != null && a.season && (winter ? tread < 3 : tread < 1.6)
  const isPhone = 'phone_brand' in a
  const initials = listing.seller_name.split(/\s+/).map(w => w[0]).join('').slice(0, 2)
  return (
    <>
      <Crumbs c={category} lang={lang} last />
      <div className="k-detail">
        <div className="k-stack" style={{ gap: 24 }}>
          {isOwner && (
            <div className="k-owner-bar">
              {listing.status !== 'active' && <b>{t(lang, `st_${listing.status}` as Key)}</b>}
              {listing.status === 'held' && <span className="k-owner-note">{t(lang, 'held_note')}</span>}
              <Link className="k-btn k-btn--sm" href="/minu">{t(lang, 'my_listings')}</Link>
              {!['removed', 'blocked'].includes(listing.status) && <Link className="k-btn k-btn--sm" href={`/lisa?id=${listing.id}`}><Pencil size={16} aria-hidden />{t(lang, 'edit')}</Link>}
            </div>
          )}
          {listing.photos.length > 0 ? (
            <div className="k-gallery">
              <div className="k-slides">
                {listing.photos.map((p, i) => (
                  <div className="k-slide" id={`foto-${i + 1}`} key={p.url}>
                    <img src={p.url} alt={i === 0 ? listing.title : ''} width={p.width ?? undefined} height={p.height ?? undefined} loading={i === 0 ? 'eager' : 'lazy'} />
                  </div>
                ))}
              </div>
              {listing.photos.length > 1 && (
                <nav className="k-thumbs" aria-label={t(lang, 'photos')}>
                  {listing.photos.map((p, i) => (
                    <a key={p.url} href={`#foto-${i + 1}`}><img src={thumbUrl(p.url)} alt={`${i + 1}`} loading="lazy" /></a>
                  ))}
                </nav>
              )}
            </div>
          ) : (
            <div className="k-gallery">
              <div className={`k-ph t-${top.tint}`}><CategoryIcon name={top.icon} size={80} /></div>
            </div>
          )}
          <div className="k-stack">
            <h1>{listing.title}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {listing.city && <span className="k-pill"><MapPin size={14} aria-hidden />{listing.city}</span>}
              {listing.condition && <span className="k-pill">{t(lang, COND[listing.condition])}</span>}
              <span className="k-pill"><Clock size={14} aria-hidden />{timeAgo(lang, listing.created_at)}</span>
              <span className="k-pill"><Eye size={14} aria-hidden />{t(lang, 'views', { n: formatNumber(lang, listing.views + 1) })}</span>
            </div>
          </div>
          {specs.length > 0 && (
            <section className="k-panel k-stack">
              <h2 style={{ font: 'var(--k-tile-title)', margin: 0 }}>{t(lang, 'details')}</h2>
              {treadLow && <p className="k-warn-line" role="note">{t(lang, winter ? 'tread_low_winter' : 'tread_low_summer')}</p>}
              <dl className="k-specs">{specs.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </section>
          )}
          {isPhone && !isOwner && (
            <section className="k-panel k-stack">
              <h2 style={{ font: 'var(--k-tile-title)', margin: 0 }}>{t(lang, 'phone_check_title')}</h2>
              <ol className="k-checklist">
                {(['phone_check_1', 'phone_check_2', 'phone_check_3', 'phone_check_4'] as const).map(k => <li key={k}>{t(lang, k)}</li>)}
              </ol>
            </section>
          )}
          <section className="k-panel">
            <h2 style={{ font: 'var(--k-tile-title)', margin: '0 0 12px' }}>{t(lang, 'description')}</h2>
            <p className="k-desc">{listing.description}</p>
            <p className="k-muted" style={{ marginTop: 16 }}>
              {t(lang, 'posted')} {formatDate(lang, listing.created_at)} · {t(lang, 'expires')} {formatDate(lang, listing.expires_at)} · ID {listing.id}
            </p>
          </section>
        </div>
        <aside className="k-aside">
          <div className="k-panel k-stack">
            <div className="k-big-price">{formatPrice(lang, listing.price_cents, listing.price_type)}</div>
            {listing.price_type === 'negotiable' && listing.price_cents != null && <span className="k-muted">{t(lang, 'negotiable')}</span>}
            {listing.seller_phone && <PhoneButton id={listing.id} label={t(lang, 'show_phone')} />}
            {isOwner ? null : conv ? (
              <Link className="k-btn k-btn--block" href={`/minu/sonumid/${conv.id}`}><MessageCircle size={18} aria-hidden />{t(lang, 'open_chat')}</Link>
            ) : userId ? (
              <MessageBox listingId={listing.id} l={{ write: t(lang, 'write_seller'), placeholder: t(lang, 'message_ph'), send: t(lang, 'send') }} />
            ) : (
              <Link className="k-btn k-btn--block" href={`/sisene?next=${encodeURIComponent(listingUrl(listing))}`}>
                <MessageCircle size={18} aria-hidden />{t(lang, 'login_to_message')}
              </Link>
            )}
          </div>
          <div className="k-panel k-stack">
            <span className="k-muted">{t(lang, 'seller')}</span>
            <div className="k-seller">
              <span className="k-avatar" aria-hidden>{initials}</span>
              <div>
                <b>{listing.seller_name}</b>
                <div className="k-muted">{t(lang, 'member_since', { d: formatDate(lang, listing.seller_since) })}</div>
              </div>
            </div>
          </div>
          {!isOwner && listing.status === 'active' && (
            <ReportForm listingId={listing.id} reasons={REASONS.map(r => ({ v: r, label: t(lang, `r_${r}` as Key) }))} l={{
              report: t(lang, 'report'), title: t(lang, 'report_title'), note: t(lang, 'report_note'),
              send: t(lang, 'report_send'), thanks: t(lang, 'report_thanks'),
            }} />
          )}
        </aside>
      </div>
      {more.length > 0 && (
        <section className="k-section">
          <div className="k-section-head">
            <h2>{t(lang, 'similar')}</h2>
            <Link href={`/${category.path}`}>{t(lang, 'see_all')}</Link>
          </div>
          <div className="k-grid">{more.map(l => <ListingCard key={l.id} l={l} lang={lang} byId={cats.byId} />)}</div>
        </section>
      )}
    </>
  )
}
