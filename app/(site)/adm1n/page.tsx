import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdmin } from '@/lib/admin'
import { q } from '@/lib/db'
import { listingUrl } from '@/lib/listings'
import { thumbUrl } from '@/lib/photos'
import { approveListing, blockListing, dismissReports, setUserBlocked } from '@/app/actions/admin'
import { AdminNav } from './AdminNav'

export const metadata: Metadata = { title: 'Admin · queue' }

type Item = {
  id: string; title: string; category_path: string; status: string; moderation_note: string | null; created_at: string
  photo_url: string | null; user_id: string; seller: string; seller_email: string | null; seller_since: string
  seller_listings: number; seller_blocked: boolean
  reports: { reason: string; note: string | null; at: string }[] | null
}

const fmt = (d: string) => new Date(d).toLocaleString('et-EE', { timeZone: 'Europe/Tallinn', dateStyle: 'short', timeStyle: 'short' })

export default async function AdminQueue() {
  await requireAdmin()
  const [items, [stats], log] = await Promise.all([
    q<Item>(
      `select l.id::text, l.title, c.path category_path, l.status, l.moderation_note, l.created_at,
              (select url from listing_photos p where p.listing_id = l.id order by sort limit 1) photo_url,
              u.id user_id, u.name seller, u.email seller_email, u.created_at seller_since, u.blocked_at is not null seller_blocked,
              (select count(*)::int from listings x where x.user_id = u.id) seller_listings,
              (select json_agg(json_build_object('reason', r.reason, 'note', r.note, 'at', r.created_at) order by r.created_at)
                 from reports r where r.listing_id = l.id and r.handled_at is null) reports
         from listings l join categories c on c.id = l.category_id join users u on u.id = l.user_id
        where l.status = 'held'
           or (l.status = 'active' and exists (select 1 from reports r where r.listing_id = l.id and r.handled_at is null))
        order by (l.status = 'held') desc, l.created_at
        limit 100`),
    q<Record<string, number>>(
      `select (select count(*)::int from listings where status = 'active' and expires_at > now()) active,
              (select count(*)::int from listings where status = 'held') held,
              (select count(*)::int from listings where created_at > date_trunc('day', now() at time zone 'Europe/Tallinn') at time zone 'Europe/Tallinn') new_today,
              (select count(*)::int from reports where handled_at is null) open_reports,
              (select count(*)::int from users) users,
              (select count(*)::int from users where created_at > now() - interval '24 hours') users_24h,
              (select count(*)::int from messages where created_at > now() - interval '24 hours') messages_24h`),
    q<{ action: string; target_type: string; target_id: string; note: string | null; created_at: string; admin: string }>(
      `select a.action, a.target_type, a.target_id, a.note, a.created_at, u.name admin
         from admin_actions a join users u on u.id = a.admin_id order by a.created_at desc limit 20`),
  ])

  const tiles: [string, number][] = [
    ['Live listings', stats.active], ['Held', stats.held], ['New today', stats.new_today], ['Open reports', stats.open_reports],
    ['Users', stats.users], ['New users 24 h', stats.users_24h], ['Messages 24 h', stats.messages_24h],
  ]
  return (
    <div className="k-stack" style={{ gap: 24 }}>
      <AdminNav current="queue" />
      <div className="k-stats">
        {tiles.map(([k, v]) => <div key={k} className="k-panel k-stat"><span className="k-muted">{k}</span><b>{v}</b></div>)}
      </div>

      <section className="k-stack">
        <h2 className="k-h2">Queue <span className="k-muted">({items.length})</span></h2>
        {items.length === 0 && <div className="k-panel k-empty">Nothing to review.</div>}
        {items.map(it => (
          <article key={it.id} className="k-panel k-mod">
            <a href={listingUrl(it)} className="k-myrow-ph" target="_blank" rel="noreferrer">{it.photo_url ? <img src={thumbUrl(it.photo_url)} alt="" /> : null}</a>
            <div className="k-stack" style={{ gap: 6, minWidth: 0 }}>
              <div className="k-mod-title">
                <span className={`k-dot k-dot--${it.status}`} title={it.status} aria-label={it.status} />
                <a href={listingUrl(it)} target="_blank" rel="noreferrer"><b>{it.title}</b></a>
                <span className="k-muted">#{it.id} · {fmt(it.created_at)}</span>
              </div>
              {it.moderation_note && <div className="k-mod-why">Held: {it.moderation_note}</div>}
              {it.reports?.map((r, i) => (
                <div key={i} className="k-mod-why k-mod-why--report">Report: <b>{r.reason}</b>{r.note ? ` — “${r.note}”` : ''} <span className="k-muted">{fmt(r.at)}</span></div>
              ))}
              <div className="k-muted">
                Seller: <Link href={`/adm1n/kasutajad?q=${encodeURIComponent(it.seller_email ?? it.user_id)}`}>{it.seller}</Link>
                {it.seller_email ? ` · ${it.seller_email}` : ''} · since {fmt(it.seller_since)} · {it.seller_listings} listings
                {it.seller_blocked && <> · <span className="k-dot k-dot--blocked" title="blocked" /> blocked</>}
              </div>
              <div className="k-mod-actions">
                <form action={approveListing}><input type="hidden" name="id" value={it.id} />
                  <button className="k-btn k-btn--sm k-btn--accent">{it.status === 'held' ? 'Approve & publish' : 'Keep listing'}</button></form>
                {it.reports && it.status !== 'held' && (
                  <form action={dismissReports}><input type="hidden" name="id" value={it.id} /><button className="k-btn k-btn--sm">Dismiss reports</button></form>
                )}
                <form action={blockListing} className="k-inline-form">
                  <input type="hidden" name="id" value={it.id} />
                  <input className="k-input k-input--sm" name="note" placeholder="Reason (shown to seller)" maxLength={500} />
                  <button className="k-btn k-btn--sm">Remove listing</button>
                </form>
                {!it.seller_blocked && (
                  <form action={setUserBlocked} className="k-inline-form">
                    <input type="hidden" name="user_id" value={it.user_id} />
                    <input type="hidden" name="op" value="block" />
                    <input type="hidden" name="note" value={`listing #${it.id}`} />
                    <button className="k-btn k-btn--sm k-btn--danger">Block seller</button>
                  </form>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="k-stack">
        <h2 className="k-h2">Recent actions</h2>
        <div className="k-panel">
          {log.length === 0 ? <span className="k-muted">None yet.</span> : (
            <table className="k-table">
              <tbody>
                {log.map((a, i) => (
                  <tr key={i}><td className="k-muted">{fmt(a.created_at)}</td><td>{a.admin}</td><td><b>{a.action}</b></td>
                    <td>{a.target_type} {a.target_type === 'user' ? a.target_id.slice(0, 8) : a.target_id}</td><td className="k-muted">{a.note}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
