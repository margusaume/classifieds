import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { NETWORK } from '@/lib/network'
import type { Lang } from '@/lib/i18n'
import { logout } from '@/app/actions/auth'
import { NetLoginLink } from './NetLoginLink'

/** The network strip above every site's own header: all sites + one login.
 *  Spec: docs/modules/network-bar.md */
export function NetworkBar({ current, lang, user, l }: {
  current: string; lang: Lang
  user: { name: string; picture: string | null; unread: number; isAdmin: boolean } | null
  l: { network: string; login: string; my_listings: string; my_account: string; logout: string; messages: string }
}) {
  const initials = user?.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div className="k-net">
      <div className="k-wrap">
        <nav className="k-net-sites" aria-label={l.network}>
          {NETWORK.map(s => (
            <a key={s.id} href={s.url} aria-current={s.id === current ? 'page' : undefined}>{s.label[lang]}</a>
          ))}
        </nav>
        <div className="k-net-user">
          {user ? (
            <details className="k-net-menu">
              <summary aria-label={l.my_account}>
                {user.picture
                  ? <img className="k-net-avatar" src={user.picture} alt="" referrerPolicy="no-referrer" />
                  : <span className="k-net-avatar" aria-hidden>{initials}</span>}
                <span className="k-net-name">{user.name.split(' ')[0]}</span>
                {user.unread > 0 && <span className="k-net-dot" aria-label={`${l.messages}: ${user.unread}`}>{user.unread}</span>}
                <ChevronDown size={12} aria-hidden />
              </summary>
              <div className="k-net-pop">
                <Link href="/minu/sonumid">{l.messages}{user.unread > 0 ? ` (${user.unread})` : ''}</Link>
                <Link href="/minu">{l.my_listings}</Link>
                {user.isAdmin && <Link href="/adm1n">Admin</Link>}
                <form action={logout}><button>{l.logout}</button></form>
              </div>
            </details>
          ) : (
            <NetLoginLink label={l.login} />
          )}
        </div>
      </div>
    </div>
  )
}
