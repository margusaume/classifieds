import type { Lang } from './i18n'

/** The owner's network of sites, shown in the top strip on every site.
 *  Spec (same list and behaviour on every site): docs/modules/network-bar.md */
export type NetworkSite = { id: string; url: string; label: Record<Lang, string> }

export const NETWORK: NetworkSite[] = [
  { id: 'kava', url: 'https://kava.ee', label: { et: 'TV-kava', ru: 'Телепрограмма', en: 'TV guide' } },
  { id: 'foorumid', url: 'https://foorumid.ee', label: { et: 'Foorumid', ru: 'Форумы', en: 'Forums' } },
  { id: 'sport', url: 'https://sport.kava.ee', label: { et: 'Sport', ru: 'Спорт', en: 'Sport' } },
  { id: 'kuuluta', url: 'https://kuuluta.ee', label: { et: 'Kuulutused', ru: 'Объявления', en: 'Classifieds' } },
  { id: 'toidukompass', url: 'https://nutriscore.hei.ee', label: { et: 'Toidukompass', ru: 'Пищевой компас', en: 'Food compass' } },
  { id: 'apps', url: 'https://app.tvstart.com', label: { et: 'Äpid', ru: 'Приложения', en: 'Apps' } },
]

/** Which network item is "here" for a classifieds site view (kava turg belongs to kava.ee). */
export const networkIdForSite = (siteId: string) => (siteId === 'kava-ee' ? 'kava' : 'kuuluta')
