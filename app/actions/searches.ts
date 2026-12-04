'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getContext } from '@/lib/site'
import { getUser, newToken } from '@/lib/auth'
import { q } from '@/lib/db'
import { getCategories } from '@/lib/categories'
import { categorySearch, searchLabel } from '@/lib/search'

const MAX_PER_USER = 20

/** Saves the category page's current filters as an alert (the params are re-normalised here,
 *  so only real filters of that category are stored). */
export async function saveSearch(fd: FormData) {
  const { site, lang } = await getContext()
  const user = await getUser()
  if (!user || user.blocked_at) return
  const cats = await getCategories(site)
  const category = cats.byId.get(Number(fd.get('category_id')))
  if (!category || !cats.byPath.has(category.path)) return
  let raw: Record<string, string> = {}
  try { raw = JSON.parse(String(fd.get('params') ?? '{}')) } catch { return }
  const search = categorySearch(category, raw)
  if (!search.active) return
  const [{ n }] = await q<{ n: number }>('select count(*)::int n from saved_searches where user_id = $1', [user.id])
  if (n >= MAX_PER_USER) redirect('/minu/otsingud')
  await q(`insert into saved_searches (user_id, site_id, category_id, params, label, unsub_token)
           values ($1, $2, $3, $4, $5, $6) on conflict (user_id, category_id, params) do nothing`,
    [user.id, site.id, category.id, JSON.stringify(search.params), searchLabel(category, search.params, lang), newToken()])
  revalidatePath(`/${category.path}`)
}

export async function deleteSearch(fd: FormData) {
  const user = await getUser()
  if (!user) return
  await q('delete from saved_searches where id = $1 and user_id = $2', [String(fd.get('id') ?? '0'), user.id])
  revalidatePath('/minu/otsingud')
}

/** One-click stop from the e-mail (POST from a confirm page, so link scanners can't trigger it). */
export async function stopSearch(fd: FormData) {
  const t = String(fd.get('t') ?? '')
  if (t) await q('delete from saved_searches where unsub_token = $1', [t])
  redirect('/otsing/loobu?ok=1')
}
