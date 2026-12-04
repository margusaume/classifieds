import { cache } from 'react'
import { q } from './db'
import type { Names } from './i18n'
import type { Site } from './site'

export type Field = {
  key: string; type: 'select' | 'number' | 'text'; unit?: string
  /** `for`: the option belongs to this value of the `optionsBy` field (phone model → brand). */
  label: Names; options?: ({ v: string; for?: string } & Names)[]
  /** The options list depends on another field's value (e.g. model on brand). */
  optionsBy?: string
  /** Show (and validate) the field only when another field has one of these values. */
  showIf?: { key: string; in: string[] }
  /** Stored in listings.private_attrs, never shown publicly (e.g. IMEI). */
  private?: boolean
  /** Extra validation: 'imei' = 15 digits with a valid Luhn check digit. */
  check?: 'imei'
  required?: boolean
  /** Number limits and step (e.g. tread depth 0–12 mm, step 0.5). */
  min?: number; max?: number; step?: number
  /** Short help under the input in the post form (e.g. where to read the DOT date). */
  hint?: Names
  /** Heading shown above this field in the post form (groups rim and tyre fields of a wheel set). */
  section?: Names
  /** Search filter: default eq for selects, range for numbers, none for text. false = no filter. */
  filter?: 'eq' | 'range' | false
}
export type Category = {
  id: number; parent_id: number | null; slug: string; path: string; names: Names
  icon: string | null; tint: string | null; fields: Field[]; sort: number
  /** Card summary template from the category's own fields, e.g. '{width}/{profile} R{rim} · {season}'. */
  card: string | null
  children: Category[]; count: number; parent?: Category
}

/** The whole tree, the part visible on this site, with active-listing counts (descendants included). */
export const getCategories = cache(async (site: Site) => {
  const rows = await q<Omit<Category, 'children' | 'count'>>('select * from categories order by sort, id')
  const counts = await q<{ category_id: number; n: number }>(
    `select category_id, count(*)::int n from listings
      where status = 'active' and expires_at > now() and (not site_only or site_id = $1) group by category_id`, [site.id])
  const byId = new Map<number, Category>(rows.map(r => [r.id, { ...r, children: [], count: 0 }]))
  for (const c of byId.values()) {
    if (c.parent_id != null) {
      const p = byId.get(c.parent_id)!
      c.parent = p
      p.children.push(c)
    }
  }
  for (const { category_id, n } of counts) {
    for (let c = byId.get(category_id); c; c = c.parent) c.count += n
  }
  const all = [...byId.values()]
  const roots = site.category_paths.length
    ? site.category_paths.map(p => all.find(c => c.path === p)).filter((c): c is Category => !!c)
    : all.filter(c => c.parent_id == null)
  const visible = (c: Category) => roots.some(r => c.path === r.path || c.path.startsWith(r.path + '/'))
  const shown = all.filter(visible)
  const byPath = new Map(shown.map(c => [c.path, c]))
  return { roots, byPath, byId, visibleIds: shown.map(c => c.id) }
})

/** The category itself and all its descendants. */
export function subtreeIds(c: Category): number[] {
  return [c.id, ...c.children.flatMap(subtreeIds)]
}

/** Top-level ancestor, for the icon and tint. */
export function topOf(c: Category): Category {
  let x = c
  while (x.parent) x = x.parent
  return x
}

export function trail(c: Category): Category[] {
  const out: Category[] = []
  for (let x: Category | undefined = c; x; x = x.parent) out.unshift(x)
  return out
}

/** Fields of the category, inherited from the nearest ancestor that has any. */
/** The card summary template: the category's own, else the nearest parent's. */
export function cardOf(c: Category): string | null {
  for (let x: Category | undefined = c; x; x = x.parent) if (x.card) return x.card
  return null
}

export function fieldsOf(c: Category): Field[] {
  for (let x: Category | undefined = c; x; x = x.parent) if (x.fields?.length) return x.fields
  return []
}
