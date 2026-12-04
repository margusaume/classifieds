import type { Metadata } from 'next'
import Link from 'next/link'
import { Bell, Trash2 } from 'lucide-react'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { requireUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { formatDate } from '@/lib/format'
import { deleteSearch } from '@/app/actions/searches'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'saved_searches') }
}

export default async function SavedSearches() {
  const { lang } = await getContext()
  const user = await requireUser('/minu/otsingud')
  const rows = await q<{ id: string; label: string; path: string; params: Record<string, string>; created_at: string }>(
    `select s.id::text, s.label, c.path, s.params, s.created_at
       from saved_searches s join categories c on c.id = s.category_id
      where s.user_id = $1 order by s.created_at desc`, [user.id])
  return (
    <div className="k-narrow k-stack" style={{ gap: 16 }}>
      <nav className="k-crumbs"><Link href="/minu">{t(lang, 'my_account')}</Link><span aria-hidden>›</span><span>{t(lang, 'saved_searches')}</span></nav>
      <div>
        <h1 className="k-page-title" style={{ margin: 0 }}>{t(lang, 'saved_searches')}</h1>
        <p className="k-sub">{t(lang, 'saved_searches_sub')}</p>
      </div>
      {rows.length === 0 ? <div className="k-panel k-empty">{t(lang, 'saved_none')}</div> : (
        <ul className="k-saved">
          {rows.map(r => (
            <li key={r.id} className="k-panel">
              <Bell size={18} aria-hidden className="k-ok-icon" />
              <Link href={`/${r.path}?${new URLSearchParams(r.params)}`}><b>{r.label}</b></Link>
              <span className="k-muted">{formatDate(lang, r.created_at)}</span>
              <form action={deleteSearch}>
                <input type="hidden" name="id" value={r.id} />
                <button className="k-btn k-btn--sm k-btn--ghost" aria-label={`${t(lang, 'delete')}: ${r.label}`}><Trash2 size={16} aria-hidden />{t(lang, 'delete')}</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
