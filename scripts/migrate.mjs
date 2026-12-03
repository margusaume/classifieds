// Applies migrations/*.sql in name order, each once, inside a transaction.
// Runs before `next start` on every deploy; already-applied files are skipped.
import { readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations')
if (!process.env.DATABASE_URL) { console.error('[migrate] DATABASE_URL is not set'); process.exit(1) }
const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  await client.query('select pg_advisory_lock(727001)')
  await client.query(`create table if not exists schema_migrations (
    name text primary key, applied_at timestamptz not null default now())`)
  const done = new Set((await client.query('select name from schema_migrations')).rows.map(r => r.name))
  for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue
    await client.query('begin')
    try {
      await client.query(readFileSync(join(dir, file), 'utf8'))
      await client.query('insert into schema_migrations(name) values ($1)', [file])
      await client.query('commit')
      console.log(`[migrate] applied ${file}`)
    } catch (e) {
      await client.query('rollback')
      throw new Error(`${file}: ${e.message}`)
    }
  }
  console.log('[migrate] up to date')
} finally {
  await client.end()
}
