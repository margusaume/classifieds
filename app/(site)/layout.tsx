import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { Inter } from 'next/font/google'
import { Plus, Tag } from 'lucide-react'
import '@/styles/skins/default.css'
import '@/styles/skins/kava.css'
import '../globals.css'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { getUser } from '@/lib/auth'
import { SearchBox } from '../components/SearchBox'
import { LangSwitch, SiteSwitch } from '../components/Switches'
import { TabBar } from '../components/TabBar'
import { NetworkBar } from '../components/NetworkBar'
import { AccountControl } from '../components/AccountControl'
import { ThemeScript, ThemeToggle } from '../components/Theme'
import { NETWORK, networkIdForSite, type NetworkItem } from '@/lib/network'
import { loadNetworkBar, loadNetworkNotice, noticeText } from '@/lib/network-bar-loader.mjs'
import { unreadCount } from '@/lib/messages'
import { measureScript, countServerPage } from '@/lib/network-measure.mjs'

const inter = Inter({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-k', display: 'swap' })

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { site, lang } = await getContext()
  return {
    title: { default: `${site.name} — ${t(lang, 'hero_title')}`, template: `%s · ${site.name}` },
    description: t(lang, 'hero_title'),
    robots: { index: false, follow: false }, // test version: keep out of search engines
    // One icon set per skin (public/icons/<skin>.*), so a host site's marketplace gets its own colour.
    icons: {
      icon: [
        { url: `/icons/${site.skin}.svg`, type: 'image/svg+xml' },
        { url: `/icons/${site.skin}-32.png`, sizes: '32x32', type: 'image/png' },
      ],
      apple: `/icons/${site.skin}-180.png`,
    },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { site, lang, sites, isDemoHost } = await getContext()
  const netId = networkIdForSite(site.id) // 'kuuluta', or 'kava' for the kava.ee add-on
  // Network measuring (lib/network-measure.mjs): one served page, bots flagged by user agent.
  countServerPage(netId, (await headers()).get('user-agent'))
  // Network bar list + test notice from the tvguide admin (cached a day in memory; list falls back to the
  // built-in copy, the notice fails hidden). kuuluta shows the notice text in its own .k-banner row.
  const [user, network, notice] = await Promise.all([getUser(), loadNetworkBar(NETWORK) as Promise<NetworkItem[]>, loadNetworkNotice()])
  const noticeLine: string | null = noticeText(notice, netId, lang)
  const unread = user ? await unreadCount(user.id) : 0
  const isAddon = site.category_paths.length > 0
  return (
    <html lang={lang} data-skin={site.skin} className={inter.variable} suppressHydrationWarning>
      <head><ThemeScript /></head>
      <body>
        <NetworkBar items={network} current={netId} lang={lang} label={t(lang, 'network')} />
        {/* Network measuring: page views + group navigation clicks, cookie-free (lib/network-measure.mjs). */}
        <script dangerouslySetInnerHTML={{ __html: measureScript(netId) }} />
        {(noticeLine || isDemoHost) && (
          <div className="k-banner" role={noticeLine ? 'note' : undefined}>
            <div className="k-wrap">
              {noticeLine && <span>{noticeLine}</span>}
              {isDemoHost && (
                <span style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                  <SiteSwitch sites={sites.map(s => ({ id: s.id, name: s.name }))} current={site.id} label={t(lang, 'site_switch')} />
                  <Link href="/demo">{t(lang, 'addon_demo')}</Link>
                </span>
              )}
            </div>
          </div>
        )}
        <header className="k-header">
          <div className="k-wrap">
            <Link href="/" className="k-brand" aria-label={site.name}>
              <span className="k-brand-mark"><Tag size={18} strokeWidth={2.2} aria-hidden /></span>
              <span>{site.name}</span>
              {!isAddon && <small>.ee</small>}
            </Link>
            <div className="k-header-search">
              <SearchBox placeholder={t(lang, 'search_placeholder')} />
            </div>
            <div className="k-header-actions">
              <span className="k-hide-phone"><LangSwitch lang={lang} /></span>
              <Link href="/lisa" className="k-btn k-btn--accent k-hide-mobile"><Plus size={18} strokeWidth={2} aria-hidden />{t(lang, 'post')}</Link>
              <ThemeToggle l={{ dark: t(lang, 'dark_mode'), light: t(lang, 'light_mode') }} />
              <AccountControl
                user={user ? { name: user.name, picture: user.picture, unread, isAdmin: user.is_admin } : null}
                l={{ login: t(lang, 'login'), my_listings: t(lang, 'my_listings'), my_account: t(lang, 'my_account'), logout: t(lang, 'logout'), messages: t(lang, 'messages') }} />
            </div>
          </div>
        </header>
        <main className="k-main"><div className="k-wrap">{children}</div></main>
        <footer className="k-footer">
          <div className="k-wrap">
            <span>© 2026 {site.name}</span>
            <span className="k-show-phone"><LangSwitch lang={lang} /></span>
            <nav>
              <Link href="/kategooriad">{t(lang, 'all_categories')}</Link>
              <Link href="/lisa">{t(lang, 'post')}</Link>
              <Link href="/demo">{t(lang, 'addon_demo')}</Link>
              <a href="/api/v1/listings?limit=5">API v1</a>
            </nav>
          </div>
        </footer>
        <TabBar unread={unread} labels={{ home: t(lang, 'home'), categories: t(lang, 'categories'), post: t(lang, 'post_short'), search: t(lang, 'search'), account: user ? t(lang, 'my_account') : t(lang, 'login') }} />
      </body>
    </html>
  )
}
