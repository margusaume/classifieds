import { networkLabel, type NetworkItem } from '@/lib/network'
import type { Lang } from '@/lib/i18n'

/** The network strip above every site's own header: site links only (no login).
 *  `items` is loaded server-side by the layout (lib/network-bar-loader.mjs); never fetched in the browser.
 *  Spec: docs/modules/network-bar.md */
export function NetworkBar({ items, current, lang, label }: { items: NetworkItem[]; current: string; lang: Lang; label: string }) {
  return (
    <div className="k-net">
      <div className="k-net-wrap">
        <nav className="k-net-sites" aria-label={label}>
          {items.map(s => (
            <a key={s.id} href={s.url} aria-current={s.id === current ? 'page' : undefined}>{networkLabel(s, lang)}</a>
          ))}
        </nav>
        <span className="k-net-test" title="Test version">TEST</span>
      </div>
    </div>
  )
}
