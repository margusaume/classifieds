import type { Metadata } from 'next'
import Link from 'next/link'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { requireUser } from '@/lib/auth'
import { inbox } from '@/lib/messages'
import { timeAgo } from '@/lib/format'
import { thumbUrl } from '@/lib/photos'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'messages') }
}

export default async function InboxPage() {
  const { lang } = await getContext()
  const user = await requireUser('/minu/sonumid')
  const rows = await inbox(user.id)
  return (
    <div className="k-narrow k-narrow--wide k-stack" style={{ gap: 16 }}>
      <nav className="k-crumbs"><Link href="/minu">{t(lang, 'my_account')}</Link><span aria-hidden>›</span><span>{t(lang, 'messages')}</span></nav>
      <h1 className="k-page-title">{t(lang, 'messages')}</h1>
      {rows.length === 0 ? (
        <div className="k-panel k-empty">{t(lang, 'no_messages')}</div>
      ) : (
        <ul className="k-inbox">
          {rows.map(r => (
            <li key={r.id}>
              <Link href={`/minu/sonumid/${r.id}`} className={`k-panel k-inbox-row${r.unread ? ' is-unread' : ''}`}>
                <span className="k-myrow-ph">{r.photo_url ? <img src={thumbUrl(r.photo_url)} alt="" /> : null}</span>
                <span className="k-inbox-main">
                  <span className="k-inbox-top">
                    <b>{r.other_name}</b>
                    <span className="k-muted">{t(lang, r.i_am_seller ? 'selling' : 'buying')} · {timeAgo(lang, r.last_at)}</span>
                  </span>
                  <span className="k-inbox-title">{r.listing_title}</span>
                  <span className="k-inbox-last">{r.last_mine ? `${t(lang, 'you')}: ` : ''}{r.last_body}</span>
                </span>
                {r.unread > 0 && <span className="k-count" aria-label={`${r.unread}`}>{r.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
