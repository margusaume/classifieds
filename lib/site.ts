import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { q } from './db'
import { isLang, type Lang } from './i18n'

export type Site = {
  id: string; name: string; domains: string[]; country: string
  default_lang: string; category_paths: string[]; skin: string
}

/** Resolves the site from the Host header. On hosts that are not a configured domain
 *  (the Railway test URL, localhost) the `site` cookie may pick one, for demos. */
export const getContext = cache(async (): Promise<{ site: Site; lang: Lang; sites: Site[]; isDemoHost: boolean }> => {
  const h = await headers()
  const c = await cookies()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(':')[0].toLowerCase()
  const sites = await q<Site>('select * from sites order by id')
  const byDomain = sites.find(s => s.domains.includes(host))
  const isDemoHost = !byDomain
  const site = byDomain ?? sites.find(s => s.id === c.get('site')?.value) ?? sites.find(s => s.id === 'kuuluta-ee') ?? sites[0]
  const cl = c.get('lang')?.value
  const lang: Lang = isLang(cl) ? cl : isLang(site.default_lang) ? site.default_lang : 'et'
  return { site, lang, sites, isDemoHost }
})
