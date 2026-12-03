import { NETWORK } from '@/lib/network'
import type { Lang } from '@/lib/i18n'

/** The network strip above every site's own header: site links only (no login).
 *  Spec: docs/modules/network-bar.md */
export function NetworkBar({ current, lang, label }: { current: string; lang: Lang; label: string }) {
  return (
    <div className="k-net">
      <div className="k-net-wrap">
        <nav className="k-net-sites" aria-label={label}>
          {NETWORK.map(s => (
            <a key={s.id} href={s.url} aria-current={s.id === current ? 'page' : undefined}>{s.label[lang]}</a>
          ))}
        </nav>
      </div>
    </div>
  )
}
