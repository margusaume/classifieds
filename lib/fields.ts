import type { Field } from './categories'
import { formatNumber } from './format'
import { pick, type Lang } from './i18n'

/** Category fields (listings.attrs): how they filter, display and summarise on cards. */

export const FIELD_KEY = /^[a-z][a-z0-9_]{0,40}$/

/** eq = exact match (selects), range = min/max (numbers); text fields do not filter unless asked. */
export function filterKind(f: Field): 'eq' | 'range' | null {
  if (f.filter === false || f.private || !FIELD_KEY.test(f.key)) return null
  return f.filter ?? (f.type === 'select' ? 'eq' : f.type === 'number' ? 'range' : null)
}

export type AttrFilter = { key: string; eq?: string; min?: number; max?: number }

const num = (v: string) => {
  const s = v.trim().replace(/\s/g, '').replace(',', '.')
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : undefined
}

/** Reads ?a_<key>=… (eq) and ?a_<key>_min / _max (range) for this category's fields only. */
export function parseAttrFilters(fields: Field[], sp: Record<string, string | string[] | undefined>): AttrFilter[] {
  const get = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? '' }
  const out: AttrFilter[] = []
  for (const f of fields) {
    const kind = filterKind(f)
    if (kind === 'eq') {
      const v = get(`a_${f.key}`)
      if (v && (f.type !== 'select' || f.options?.some(o => o.v === v))) out.push({ key: f.key, eq: v })
    } else if (kind === 'range') {
      const min = num(get(`a_${f.key}_min`)), max = num(get(`a_${f.key}_max`))
      if (min != null || max != null) out.push({ key: f.key, min, max })
    }
  }
  return out
}

/** The same filters back as query-string pairs (for pagination and sort links). */
export function attrParams(filters: AttrFilter[]): Record<string, string> {
  const p: Record<string, string> = {}
  for (const f of filters) {
    if (f.eq != null) p[`a_${f.key}`] = f.eq
    if (f.min != null) p[`a_${f.key}_min`] = String(f.min)
    if (f.max != null) p[`a_${f.key}_max`] = String(f.max)
  }
  return p
}

/** Whether a conditional field applies, given the other values of the listing. */
export const fieldApplies = (f: Field, values: Record<string, unknown>) =>
  !f.showIf || f.showIf.in.includes(String(values[f.showIf.key] ?? ''))

/** IMEI: 15 digits with a valid Luhn check digit. */
export function imeiOk(s: string) {
  if (!/^\d{15}$/.test(s)) return false
  let sum = 0
  for (let i = 0; i < 15; i++) {
    let d = Number(s[14 - i])
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9 }
    sum += d
  }
  return sum % 10 === 0
}

/** A stored value as people read it: the select option's label, a number with its unit. */
export function showValue(f: Field, v: unknown, lang: Lang): string {
  if (v == null || v === '') return ''
  if (f.type === 'select') return pick(f.options?.find(o => o.v === String(v)) ?? { et: String(v) }, lang)
  if (f.type === 'number') return `${formatNumber(lang, Number(v))}${f.unit ? ' ' + f.unit : ''}`
  return String(v)
}

/** Fills a category's card template, e.g. '{width}/{profile} R{rim} · {season}'. Parts separated
 *  by ' · ' whose placeholders have no value are dropped. Placeholders show the bare value
 *  (option label for selects, number without unit), so the template controls the punctuation. */
export function cardSummary(template: string | null | undefined, fields: Field[], attrs: Record<string, unknown> | null, lang: Lang): string {
  if (!template || !attrs) return ''
  const byKey = new Map(fields.map(f => [f.key, f]))
  return template.split(' · ').flatMap(part => {
    let missing = false
    const s = part.replace(/\{([a-z0-9_]+)\}/g, (_, k: string) => {
      const v = attrs[k]
      if (v == null || v === '') { missing = true; return '' }
      const f = byKey.get(k)
      if (!f) return String(v)
      if (f.type === 'select') return pick(f.options?.find(o => o.v === String(v)) ?? { et: String(v) }, lang)
      if (f.type === 'number') return formatNumber(lang, Number(v))
      return String(v)
    })
    return missing ? [] : [s]
  }).join(' · ')
}
