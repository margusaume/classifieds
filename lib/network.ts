import type { Lang } from './i18n'

/** The owner's network of sites, shown in the top strip on every site (links only;
 *  the login lives in each site's own header). Look and markup: docs/modules/network-bar.md
 *
 *  The LIST is edited in the tvguide admin (Sites → Network bar) and read at request time by
 *  lib/network-bar-loader.mjs (app/(site)/layout.tsx). NETWORK below is only the built-in fallback
 *  for when that file cannot be read: refresh it from https://cdn.tv.ee/data/network/bar.json now
 *  and then, never edit the list here. */
export type NetworkItem = { id: string; url: string; labels: { et: string } & Partial<Record<string, string>> }

export const NETWORK: NetworkItem[] = [
  { id: 'kava', url: 'https://kava.ee',
    labels: { et: 'TV-kava', ru: 'Телепрограмма', en: 'TV guide', lv: 'TV programma', lt: 'TV programa' } },
  { id: 'foorumid', url: 'https://foorumid.ee',
    labels: { et: 'Foorumid', ru: 'Форумы', en: 'Forums', lv: 'Forumi', lt: 'Forumai' } },
  { id: 'sport', url: 'https://sport.kava.ee',
    labels: { et: 'Sport', ru: 'Спорт', en: 'Sport', lv: 'Sports', lt: 'Sportas' } },
  { id: 'kuhuminna', url: 'https://kuhuminna.kanal.ee',
    labels: { et: 'Kuhu minna', ru: 'Куда пойти', en: "What's on", lv: 'Kur doties', lt: 'Kur eiti' } },
  { id: 'kuuluta', url: 'https://kuuluta.ee',
    labels: { et: 'Kuulutused', ru: 'Объявления', en: 'Classifieds', lv: 'Sludinājumi', lt: 'Skelbimai' } },
  { id: 'toidukompass', url: 'https://nutriscore.hei.ee',
    labels: { et: 'Toidukompass', ru: 'Пищевой компас', en: 'Food compass', lv: 'Pārtikas kompass', lt: 'Maisto kompasas' } },
  { id: 'mangud', url: 'https://mangud.hei.ee',
    labels: { et: 'Mängud', ru: 'Игры', en: 'Games', lv: 'Spēles', lt: 'Žaidimai' } },
  { id: 'apps', url: 'https://app.tvstart.com',
    labels: { et: 'Äpid', ru: 'Приложения', en: 'Apps', lv: 'Lietotnes', lt: 'Programėlės' } },
]

/** An item's label in the page language (a label missing from the admin's file falls back to English, then Estonian). */
export const networkLabel = (s: NetworkItem, lang: Lang) => s.labels[lang] ?? s.labels.en ?? s.labels.et

/** Which network item is "here" for a classifieds site view (kava turg belongs to kava.ee). */
export const networkIdForSite = (siteId: string) => (siteId === 'kava-ee' ? 'kava' : 'kuuluta')
