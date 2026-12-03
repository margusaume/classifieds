import { cache } from 'react'
import { q } from './db'
import type { Names } from './i18n'
import type { Site } from './site'

export type Field = {
  key: string; type: 'select' | 'number' | 'text'; unit?: string
  label: Names; options?: ({ v: string } & Names)[]
}
export type Category = {
  id: number; parent_id: number | null; slug: string; path: string; names: Names
  icon: string | null; tint: string | null; fields: Field[]; sort: number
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
export function fieldsOf(c: Category): Field[] {
  for (let x: Category | undefined = c; x; x = x.parent) if (x.fields?.length) return x.fields
  return []
}
