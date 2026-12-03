import type { Metadata } from 'next'
import Link from 'next/link'
import { getContext } from '@/lib/site'
import { getCategories, topOf } from '@/lib/categories'
import { pick, t } from '@/lib/i18n'
import { CategoryIcon } from '../../components/CategoryIcon'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'all_categories') }
}

/** The ss.lv idea, modernised: every category on one page, with counts. */
export default async function Categories() {
  const { site, lang } = await getContext()
  const { roots } = await getCategories(site)
  return (
    <>
      <h1 className="k-page-title" style={{ marginBottom: 24 }}>{t(lang, 'all_categories')}</h1>
      <div className="k-index">
        {roots.map(r => {
          const top = topOf(r)
          return (
            <section key={r.id} className="k-panel">
              <h2>
                <span className={`k-icon-box t-${top.tint}`}><CategoryIcon name={top.icon} /></span>
                <Link href={`/${r.path}`}>{pick(r.names, lang)}</Link>
              </h2>
              <ul>
                {(r.children.length ? r.children : [r]).map(c => (
                  <li key={c.id}><Link href={`/${c.path}`}><span>{pick(c.names, lang)}</span><small>{c.count}</small></Link></li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}
