import { fieldsOf, type Category } from './categories'
import { attrParams, filterKind, parseAttrFilters, showValue } from './fields'
import { pick, t, type Lang } from './i18n'
import { findPlace, placesWithin, RADII } from './places'
import type { Filter } from './listings'

/** One place that turns a category page's query string into a listing filter. The category
 *  page and saved-search alerts both use it, so an alert matches exactly what the page showed. */

export type Params = Record<string, string | string[] | undefined>
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const num = (v: string) => {
  const s = v.trim().replace(',', '.')
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : undefined
}

export function categorySearch(category: Category, sp: Params) {
  const min = num(str(sp.min)), max = num(str(sp.max))
  const city = str(sp.linn) || undefined
  // "Within N km of <town>": the towns in range; an unknown town or no radius = that town only.
  const radius = RADII.find(r => String(r) === str(sp.r))
  const center = findPlace(city)
  const near = radius && center ? placesWithin(center, radius) : undefined
  // Field filters only where the fields apply: a leaf category, or one that defines its own fields.
  const fields = !category.children.length || category.fields?.length ? fieldsOf(category).filter(f => filterKind(f)) : []
  const attrs = parseAttrFilters(fields, sp)
  const filter: Filter = { priceMin: min, priceMax: max, city: near ? undefined : city, cities: near, attrs }
  /** The normalised query string (no paging/sort): what a saved search stores. */
  const params: Record<string, string> = { ...attrParams(attrs) }
  if (min != null) params.min = String(min)
  if (max != null) params.max = String(max)
  if (city) params.linn = city
  if (near) params.r = String(radius)
  return { min, max, city, radius: near ? radius : undefined, fields, attrs, filter, params, active: Object.keys(params).length > 0 }
}

/** "Rehvid · 205 · Naastrehv · Tartu +25 km · kuni 200 €" — a readable name for a saved search. */
export function searchLabel(category: Category, sp: Params, lang: Lang): string {
  const s = categorySearch(category, sp)
  const parts = [pick(category.names, lang)]
  for (const a of s.attrs) {
    const f = s.fields.find(x => x.key === a.key)!
    if (a.eq != null) parts.push(showValue(f, a.eq, lang))
    else parts.push(`${pick(f.label, lang)} ${a.min ?? ''}–${a.max ?? ''}${f.unit ? ' ' + f.unit : ''}`)
  }
  if (s.city) parts.push(s.radius ? `${s.city} +${s.radius} km` : s.city)
  if (s.min != null || s.max != null) parts.push(`${t(lang, 'price')} ${s.min ?? ''}–${s.max ?? ''} €`)
  return parts.join(' · ').slice(0, 200)
}
