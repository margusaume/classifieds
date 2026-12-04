import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, Bell, LogOut, MessageCircle, Plus, ShieldCheck } from 'lucide-react'
import { getContext } from '@/lib/site'
import { phoneLabels, t, type Key } from '@/lib/i18n'
import { isAuthDemo, requireUser } from '@/lib/auth'
import { smsConfigured } from '@/lib/sms'
import { q } from '@/lib/db'
import { formatDate, formatPrice } from '@/lib/format'
import { listingUrl } from '@/lib/listings'
import { thumbUrl } from '@/lib/photos'
import { unreadCount } from '@/lib/messages'
import { logout } from '@/app/actions/auth'
import { listingAction } from '@/app/actions/listings'
import { NameForm } from '../../components/NameForm'
import { PhoneVerify } from '../../components/PhoneVerify'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'my_account') }
}

type Row = {
  id: string; title: string; category_path: string; price_cents: number | null; price_type: string
  status: string; views: number; created_at: string; expires_at: string; photo_url: string | null
  moderation_note: string | null
}

export default async function AccountPage() {
  const { lang, isDemoHost } = await getContext()
  const user = await requireUser('/minu')
  // Phone check is optional; offer it only where a code can actually reach the user.
  const canVerifyPhone = smsConfigured() || (isAuthDemo() && isDemoHost)
  const rows = await q<Row>(
    `select l.id::text, l.title, c.path category_path, l.price_cents, l.price_type, l.views, l.created_at, l.expires_at, l.moderation_note,
            case when l.status = 'active' and l.expires_at <= now() then 'expired' else l.status end status,
            (select url from listing_photos p where p.listing_id = l.id order by sort limit 1) photo_url
       from listings l join categories c on c.id = l.category_id
      where l.user_id = $1 order by (l.status in ('removed', 'blocked')), l.created_at desc`, [user.id])
  const unread = await unreadCount(user.id)

  return (
    <div className="k-narrow k-narrow--wide k-stack" style={{ gap: 24 }}>
      <div className="k-quick">
        <Link href="/minu/sonumid" className="k-panel k-quick-item">
          <MessageCircle size={20} aria-hidden /><span>{t(lang, 'messages')}</span>
          {unread > 0 && <span className="k-count">{unread}</span>}
        </Link>
        <Link href="/minu/otsingud" className="k-panel k-quick-item"><Bell size={20} aria-hidden /><span>{t(lang, 'saved_searches')}</span></Link>
        {user.is_admin && (
          <Link href="/adm1n" className="k-panel k-quick-item"><ShieldCheck size={20} aria-hidden /><span>Admin</span></Link>
        )}
      </div>
      <div className="k-section-head" style={{ margin: 0 }}>
        <h1 className="k-page-title" style={{ margin: 0 }}>{t(lang, 'my_listings')}</h1>
        <Link href="/lisa" className="k-btn k-btn--accent"><Plus size={18} aria-hidden />{t(lang, 'post')}</Link>
      </div>

      {rows.length === 0 ? (
        <div className="k-panel k-empty">{t(lang, 'no_listings_yet')}</div>
      ) : (
        <ul className="k-mylist">
          {rows.map(r => (
            <li key={r.id} className={`k-panel k-myrow${['removed', 'blocked'].includes(r.status) ? ' is-off' : ''}`}>
              <a href={listingUrl(r)} className="k-myrow-ph" tabIndex={-1} aria-hidden>
                {r.photo_url ? <img src={thumbUrl(r.photo_url)} alt="" /> : null}
              </a>
              <div className="k-myrow-main">
                <a href={listingUrl(r)} className="k-myrow-title">{r.title}</a>
                <div className="k-meta">
                  <span className={`k-status k-status--${r.status}`} title={t(lang, `st_${r.status}` as Key)}>{t(lang, `st_${r.status}` as Key)}</span>
                  <span>{formatPrice(lang, r.price_cents, r.price_type)}</span>
                  <span>{t(lang, 'views', { n: r.views })}</span>
                  {r.status === 'active' && <span>{t(lang, 'expires')} {formatDate(lang, r.expires_at)}</span>}
                </div>
              </div>
              <div className="k-myrow-actions">
                {!['removed', 'blocked'].includes(r.status) && <Link className="k-btn k-btn--sm" href={`/lisa?id=${r.id}`}>{t(lang, 'edit')}</Link>}
                {['active', 'expired'].includes(r.status) && <Op id={r.id} op="renew" label={t(lang, 'renew')} />}
                {['active', 'expired', 'held'].includes(r.status) && <Op id={r.id} op="remove" label={t(lang, 'take_down')} />}
                {r.status === 'removed' && !r.moderation_note && <Op id={r.id} op="republish" label={t(lang, 'republish')} />}
              </div>
            </li>
          ))}
        </ul>
      )}

      <section className="k-panel k-stack">
        <h2 style={{ font: 'var(--k-tile-title)', margin: 0 }}>{t(lang, 'account_details')}</h2>
        <div className="k-muted">{t(lang, 'email')}: <b className="k-text">{user.email}</b></div>
        <NameForm name={user.name} l={{ name: t(lang, 'your_name'), save: t(lang, 'save'), saved: t(lang, 'saved') }} />
        {user.phone_verified_at ? (
          <div className="k-muted">{t(lang, 'phone')}: <b className="k-text">{user.phone}</b> <BadgeCheck size={16} className="k-ok-icon" aria-label={t(lang, 'verified')} /></div>
        ) : canVerifyPhone && (
          <>
            <div className="k-muted">{t(lang, 'phone_sub')}</div>
            <PhoneVerify name={user.name} askName={false} l={phoneLabels(lang)} />
          </>
        )}
        <form action={logout}>
          <button className="k-btn k-btn--sm"><LogOut size={16} aria-hidden />{t(lang, 'logout')}</button>
        </form>
      </section>
    </div>
  )
}

function Op({ id, op, label }: { id: string; op: string; label: string }) {
  return (
    <form action={listingAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="op" value={op} />
      <button className="k-btn k-btn--sm">{label}</button>
    </form>
  )
}
