import { t, type Lang } from './i18n'

const locale = (lang: Lang) => (lang === 'et' ? 'et-EE' : lang === 'ru' ? 'ru-RU' : 'en-GB')

export function formatPrice(lang: Lang, cents: number | null, type: string) {
  if (type === 'free') return t(lang, 'free')
  if (type === 'swap' && cents == null) return t(lang, 'swap')
  if (cents == null) return t(lang, 'by_agreement')
  return new Intl.NumberFormat(locale(lang), {
    style: 'currency', currency: 'EUR', maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100)
}

const TZ = 'Europe/Tallinn'
const dayKey = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: TZ })

export function timeAgo(lang: Lang, date: Date | string) {
  const d = new Date(date)
  const now = new Date()
  const time = d.toLocaleTimeString(locale(lang), { hour: '2-digit', minute: '2-digit', timeZone: TZ })
  if (dayKey(d) === dayKey(now)) return `${t(lang, 'today')} ${time}`
  if (dayKey(d) === dayKey(new Date(now.getTime() - 86400_000))) return `${t(lang, 'yesterday')} ${time}`
  return d.toLocaleDateString(locale(lang), { day: 'numeric', month: 'short', timeZone: TZ })
}

export function formatDate(lang: Lang, date: Date | string) {
  return new Date(date).toLocaleDateString(locale(lang), { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ })
}

export function formatNumber(lang: Lang, n: number) {
  return new Intl.NumberFormat(locale(lang)).format(n)
}

export function slugify(s: string) {
  return s.toLowerCase()
    .replace(/[õö]/g, 'o').replace(/ä/g, 'a').replace(/ü/g, 'u').replace(/š/g, 's').replace(/ž/g, 'z')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'kuulutus'
}
