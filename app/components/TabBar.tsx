'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, LayoutGrid, Plus, Search, UserRound } from 'lucide-react'

export function TabBar({ labels, unread = 0 }: {
  unread?: number; labels: { home: string; categories: string; post: string; search: string; account: string } }) {
  const path = usePathname()
  const cur = (href: string) => (href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined
  return (
    <nav className="k-tabbar" aria-label="Menu">
      <Link href="/" aria-current={cur('/')}><Home size={22} strokeWidth={1.5} aria-hidden /><span>{labels.home}</span></Link>
      <Link href="/kategooriad" aria-current={cur('/kategooriad')}><LayoutGrid size={22} strokeWidth={1.5} aria-hidden /><span>{labels.categories}</span></Link>
      <Link href="/lisa" className="k-tab-post" aria-current={cur('/lisa')}><span><Plus size={20} strokeWidth={2} aria-hidden /></span><span>{labels.post}</span></Link>
      <Link href="/otsi" aria-current={cur('/otsi')}><Search size={22} strokeWidth={1.5} aria-hidden /><span>{labels.search}</span></Link>
      <Link href="/minu" aria-current={cur('/minu') ?? cur('/sisene')}><span className="k-tab-icon"><UserRound size={22} strokeWidth={1.5} aria-hidden />{unread > 0 && <i className="k-tab-dot" aria-label={String(unread)} />}</span><span>{labels.account}</span></Link>
    </nav>
  )
}
