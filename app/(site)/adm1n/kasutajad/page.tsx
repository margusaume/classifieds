import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/admin'
import { q } from '@/lib/db'
import { listingUrl } from '@/lib/listings'
import { setUserAdmin, setUserBlocked } from '@/app/actions/admin'
import { AdminNav } from '../AdminNav'

export const metadata: Metadata = { title: 'Admin · users' }

type U = {
  id: string; name: string; email: string | null; phone: string | null; phone_verified: boolean; created_at: string
  last_login_at: string | null; is_admin: boolean; blocked_at: string | null; blocked_reason: string | null
  listings: { id: string; title: string; category_path: string; status: string }[] | null; reports_against: number
}
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString('et-EE', { timeZone: 'Europe/Tallinn' }) : '—')

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin()
  const term = ((await searchParams).q ?? '').trim()
  const users = await q<U>(
    `select u.id, u.name, u.email, u.phone, u.phone_verified_at is not null phone_verified, u.created_at, u.last_login_at,
            u.is_admin, u.blocked_at, u.blocked_reason,
            (select json_agg(json_build_object('id', l.id::text, 'title', l.title, 'category_path', c.path, 'status', l.status)
                             order by l.created_at desc)
               from listings l join categories c on c.id = l.category_id where l.user_id = u.id) listings,
            (select count(*)::int from reports r join listings l on l.id = r.listing_id where l.user_id = u.id) reports_against
       from users u
      where $1 = '' or u.id::text = $1 or u.email ilike '%' || $1 || '%' or u.name ilike '%' || $1 || '%' or u.phone ilike '%' || $1 || '%'
      order by u.created_at desc limit 50`, [term])
  return (
    <div className="k-stack" style={{ gap: 24 }}>
      <AdminNav current="users" />
      <form className="k-inline-form">
        <input className="k-input" name="q" defaultValue={term} placeholder="E-mail, name, phone or id" style={{ flex: 1 }} />
        <button className="k-btn">Search</button>
      </form>
      {users.map(u => (
        <article key={u.id} className="k-panel k-stack" style={{ gap: 8 }}>
          <div className="k-mod-title">
            <span className={`k-dot k-dot--${u.blocked_at ? 'blocked' : 'active'}`} title={u.blocked_at ? 'blocked' : 'ok'} />
            <b>{u.name}</b>{u.is_admin && <span className="k-pill">admin</span>}
            <span className="k-muted">{u.email ?? 'no e-mail'} · {u.phone ?? 'no phone'}{u.phone_verified ? ' ✓' : ''}</span>
          </div>
          <div className="k-muted">
            Joined {fmt(u.created_at)} · last login {fmt(u.last_login_at)} · {u.listings?.length ?? 0} listings · {u.reports_against} reports against
            {u.blocked_at && <> · blocked {fmt(u.blocked_at)}: {u.blocked_reason}</>}
          </div>
          {u.listings && (
            <div className="k-chips-sm">
              {u.listings.slice(0, 12).map(l => (
                <a key={l.id} href={listingUrl(l)} target="_blank" rel="noreferrer" className="k-pill">
                  <span className={`k-dot k-dot--${l.status}`} title={l.status} />{l.title}
                </a>
              ))}
            </div>
          )}
          {u.id !== me.id && (
            <div className="k-mod-actions">
              {u.blocked_at ? (
                <form action={setUserBlocked}><input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="op" value="unblock" />
                  <button className="k-btn k-btn--sm">Unblock</button></form>
              ) : (
                <form action={setUserBlocked} className="k-inline-form"><input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="op" value="block" />
                  <input className="k-input k-input--sm" name="note" placeholder="Reason" maxLength={500} />
                  <button className="k-btn k-btn--sm k-btn--danger">Block user</button></form>
              )}
              <form action={setUserAdmin}><input type="hidden" name="user_id" value={u.id} /><input type="hidden" name="op" value={u.is_admin ? 'revoke' : 'grant'} />
                <button className="k-btn k-btn--sm k-btn--ghost">{u.is_admin ? 'Remove admin' : 'Make admin'}</button></form>
            </div>
          )}
        </article>
      ))}
      {users.length === 0 && <div className="k-panel k-empty">No users found.</div>}
    </div>
  )
}
