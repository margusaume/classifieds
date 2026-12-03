import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ShieldCheck } from 'lucide-react'
import { getContext } from '@/lib/site'
import { phoneLabels, pick, t, type Lang } from '@/lib/i18n'
import { requireUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { fieldsOf, getCategories, type Category } from '@/lib/categories'
import { cities } from '@/lib/listings'
import { MAX_PHOTOS, thumbUrl } from '@/lib/photos'
import { PhoneVerify } from '../../components/PhoneVerify'
import { PostForm, type Initial, type LeafOpt, type TopOpt } from './PostForm'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'post') }
}

/** Leaf categories under a root, labelled with their path below it ("Sõiduautod", "A › B"). */
function leaves(c: Category, lang: Lang, prefix = ''): LeafOpt[] {
  if (!c.children.length) {
    return [{
      id: c.id, label: prefix || pick(c.names, lang),
      fields: fieldsOf(c).map(f => ({
        key: f.key, type: f.type, unit: f.unit, label: pick(f.label, lang),
        options: f.options?.map(o => ({ v: o.v, label: pick(o, lang) })),
      })),
    }]
  }
  return c.children.flatMap(ch => leaves(ch, lang, prefix ? `${prefix} › ${pick(ch.names, lang)}` : pick(ch.names, lang)))
}

export default async function PostPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { site, lang } = await getContext()
  const editId = (await searchParams).id
  const user = await requireUser(editId ? `/lisa?id=${editId}` : '/lisa')
  const heading = t(lang, editId ? 'edit_listing' : 'post')

  if (!user.phone_verified_at) {
    return (
      <div className="k-narrow">
        <h1 className="k-page-title">{heading}</h1>
        <div className="k-panel k-stack">
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span className="k-icon-box" style={{ background: 'var(--k-accent-soft)', color: 'var(--k-accent)' }}><ShieldCheck size={22} strokeWidth={1.5} aria-hidden /></span>
            <div>
              <h2 style={{ font: 'var(--k-tile-title)', margin: '0 0 4px' }}>{t(lang, 'phone_title')}</h2>
              <p className="k-muted" style={{ margin: 0 }}>{t(lang, 'phone_sub')}</p>
            </div>
          </div>
          <PhoneVerify name={user.name} askName l={phoneLabels(lang)} />
        </div>
      </div>
    )
  }

  const cats = await getCategories(site)
  const tops: TopOpt[] = cats.roots.map(r => ({ id: r.id, label: pick(r.names, lang), leaves: leaves(r, lang) }))
  let initial: Initial = {}
  if (editId) {
    if (!/^\d{1,18}$/.test(editId)) notFound()
    const [row] = await q<{
      id: string; category_id: number; title: string; description: string; price_cents: number | null; price_type: string
      condition: string | null; city: string | null; attrs: Record<string, string | number>; photos: { id: string; url: string }[]
    }>(`select l.id::text, l.category_id, l.title, l.description, l.price_cents, l.price_type, l.condition, l.city, l.attrs,
               coalesce((select json_agg(json_build_object('id', p.upload_id, 'url', p.url) order by p.sort)
                           from listing_photos p where p.listing_id = l.id and p.upload_id is not null), '[]') photos
          from listings l where l.id = $1 and l.user_id = $2 and l.status <> 'removed'`, [editId, user.id])
    if (!row) notFound()
    initial = {
      ...row, condition: row.condition ?? undefined, city: row.city ?? undefined,
      price: row.price_cents == null ? '' : (row.price_cents / 100).toString().replace('.', ','),
      photos: row.photos.map(p => ({ id: p.id, url: thumbUrl(p.url) })),
    }
  }
  const L = (k: Parameters<typeof t>[1]) => t(lang, k)
  return (
    <div className="k-narrow k-narrow--wide">
      <h1 className="k-page-title">{heading}</h1>
      <PostForm tops={tops} initial={initial} cities={await cities(site)} maxPhotos={MAX_PHOTOS} l={{
        category: L('category'), choose: L('choose'), title: L('title'), title_hint: L('title_hint'), description: L('description'),
        photos: L('photos'), photos_hint: L('photos_hint'), add_photos: L('add_photos'), uploading: L('uploading'),
        remove: L('remove'), make_cover: L('make_cover'), price_type: L('price_type'), pt_fixed: L('pt_fixed'),
        pt_negotiable: L('pt_negotiable'), free: L('free'), swap: L('swap'), price_eur: L('price_eur'), condition: L('condition'),
        cond_new: L('cond_new'), cond_like_new: L('cond_like_new'), cond_used: L('cond_used'), cond_for_parts: L('cond_for_parts'),
        city: L('city'), submit: L(editId ? 'save_changes' : 'publish'), err_upload: L('err_upload'),
      }} />
    </div>
  )
}

