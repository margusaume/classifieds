import { Inter } from 'next/font/google'
import '@/styles/skins/default.css'
import '@/styles/skins/kava.css'
import '../../globals.css'
import { ThemeScript } from '../../components/Theme'

const inter = Inter({ subsets: ['latin', 'latin-ext', 'cyrillic'], variable: '--font-k', display: 'swap' })

export const dynamic = 'force-dynamic'
export const metadata = { robots: { index: false } }

/** Bare root layout for the iframe widget (public/embed.js): no header, transparent page. */
export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="et" data-skin="default" className={inter.variable} suppressHydrationWarning>
      <head><ThemeScript embed /></head>
      <body className="k-embed">{children}</body>
    </html>
  )
}
