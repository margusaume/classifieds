// Seeds sites + categories (upsert, safe on every deploy) and DEMO listings (only when there
// are no listings yet). Runs after migrate in `npm start`.
import pg from 'pg'
import { sites, categories, users, listings, DEMO_ATTRS } from './seed-data.mjs'

if (!process.env.DATABASE_URL) { console.error('[seed] DATABASE_URL is not set'); process.exit(1) }
const db = new pg.Client({ connectionString: process.env.DATABASE_URL })
await db.connect()

try {
  await db.query('begin')
  for (const s of sites) {
    await db.query(`insert into sites(id, name, domains, country, default_lang, category_paths, skin)
      values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (id) do update set name=excluded.name, domains=excluded.domains, country=excluded.country,
        default_lang=excluded.default_lang, category_paths=excluded.category_paths, skin=excluded.skin`,
      [s.id, s.name, s.domains, s.country, s.default_lang, s.category_paths, s.skin])
  }

  const upsertCat = async (parentId, path, slug, names, icon, tint, fields, sort, card = null) => {
    const r = await db.query(`insert into categories(parent_id, slug, path, names, icon, tint, fields, sort, card)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      on conflict (path) do update set names=excluded.names, icon=excluded.icon, tint=excluded.tint,
        fields=excluded.fields, sort=excluded.sort, card=excluded.card
      returning id`, [parentId, slug, path, names, icon, tint, JSON.stringify(fields ?? []), sort, card])
    return r.rows[0].id
  }
  let i = 0
  for (const [slug, names, icon, tint, fields, children] of categories) {
    const id = await upsertCat(null, slug, slug, names, icon, tint, fields, i++)
    let j = 0
    for (const [cslug, cnames, cfields, ccard] of children) {
      await upsertCat(id, `${slug}/${cslug}`, cslug, cnames, null, null, cfields, j++, ccard ?? null)
    }
  }

  // 2026-12-04: "Rehvid ja veljed" was split (migration 006 renamed it to Rehvid): rim listings move
  // to Veljed, and the demo listings in the focus categories get their field values. Idempotent.
  await db.query(`update listings set category_id = (select id from categories where path = 'soidukid/veljed')
                   where category_id = (select id from categories where path = 'soidukid/rehvid')
                     and (title ilike '%velje%' or title ilike '%velg%') and title not ilike '%rehv%'`)
  for (const [title, attrs] of Object.entries(DEMO_ATTRS)) {
    await db.query(`update listings set attrs = $2 where title = $1 and attrs = '{}'::jsonb`, [title, attrs])
  }

  const { rows: [{ n }] } = await db.query('select count(*)::int n from listings')
  if (n === 0) {
    const userIds = []
    for (const [name, phone] of users) {
      const r = await db.query('insert into users(name, phone, phone_verified_at) values ($1,$2,now()) returning id', [name, phone])
      userIds.push(r.rows[0].id)
    }
    const catIds = Object.fromEntries((await db.query('select path, id from categories')).rows.map(r => [r.path, r.id]))
    const now = Date.now()
    for (const [k, [path, title, price, priceType, city, condition, attrs, description]] of listings.entries()) {
      if (!catIds[path]) throw new Error(`unknown category ${path}`)
      // Spread over the last 14 days, newest first in the list order, deterministic.
      const rank = (k * 17) % listings.length // mixes categories in "newest"
      const created = new Date(now - (rank * 4.7 + (k % 5) * 1.3) * 3600_000)
      const site = path.startsWith('elektroonika') && k % 3 === 0 ? 'kava-ee' : 'kuuluta-ee'
      await db.query(`insert into listings(user_id, site_id, category_id, title, description, price_cents, price_type,
          condition, city, attrs, created_at, updated_at, expires_at, views)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$11::timestamptz + interval '30 days',$12)`,
        [userIds[k % userIds.length], site, catIds[path], title, description,
         price == null ? null : Math.round(price * 100), priceType, condition, city, attrs, created, (k * 37) % 400 + 12])
    }
    console.log(`[seed] inserted ${listings.length} demo listings`)
  }
  await db.query('commit')
  console.log('[seed] done')
} catch (e) {
  await db.query('rollback')
  throw e
} finally {
  await db.end()
}
