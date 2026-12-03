'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions/auth'

/** Login button / user menu in the site header (same look on every network site).
 *  Spec: docs/modules/network-bar.md, "Account control". */
export function AccountControl({ user, l }: {
  user: { name: string; picture: string | null; unread: number; isAdmin: boolean } | null
  l: { login: string; my_listings: string; my_account: string; logout: string; messages: string }
}) {
  const path = usePathname()
  const ref = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onDown = (e: PointerEvent) => { if (el.open && !el.contains(e.target as Node)) el.open = false }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && el.open) { el.open = false; el.querySelector('summary')?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [user])

  // Close the menu after navigating to one of its links.
  useEffect(() => { if (ref.current) ref.current.open = false }, [path])

  if (!user) {
    const next = path && !path.startsWith('/sisene') ? `?next=${encodeURIComponent(path)}` : ''
    return <Link href={`/sisene${next}`} className="k-acct-login">{l.login}</Link>
  }

  const words = user.name.trim().split(/\s+/).filter(Boolean)
  const initials = words.slice(0, 2).map(w => w[0]).join('').toUpperCase()
  const badge = user.unread > 99 ? '99+' : String(user.unread)
  return (
    <details className="k-acct" ref={ref}>
      <summary aria-label={l.my_account}>
        <span className="k-acct-avatar">
          {user.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : initials}
          {user.unread > 0 && <span className="k-acct-badge" aria-label={`${l.messages}: ${user.unread}`}>{badge}</span>}
        </span>
        <span className="k-acct-name">{words[0]}</span>
        <svg className="k-acct-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className="k-acct-pop">
        <Link href="/minu/sonumid">{l.messages}{user.unread > 0 ? ` (${user.unread})` : ''}</Link>
        <Link href="/minu">{l.my_listings}</Link>
        {user.isAdmin && <Link href="/adm1n">Admin</Link>}
        <hr />
        <form action={logout}><button type="submit">{l.logout}</button></form>
      </div>
    </details>
  )
}
