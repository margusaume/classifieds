// Local development database: a real Postgres run from the embedded-postgres
// dev dependency (no Docker needed), kept in .devdb/. Leave it running in one
// terminal, then in another:  npm run migrate && npm run dev
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import EmbeddedPostgres from 'embedded-postgres'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', '.devdb')
const port = Number(process.env.DEV_DB_PORT || 54330)
const server = new EmbeddedPostgres({
  databaseDir: dir, user: 'postgres', password: 'postgres', port, persistent: true,
  // The seed data is Estonian/Latvian/Lithuanian; a Windows default encoding cannot store it.
  initdbFlags: ['--encoding=UTF8', '--locale=C'], onLog: () => {},
})
if (!existsSync(join(dir, 'PG_VERSION'))) await server.initialise()
await server.start()
try { await server.createDatabase('classifieds') } catch (e) { if (!/exists/.test(e.message)) throw e }
console.log(`[dev-db] ready: DATABASE_URL=postgres://postgres:postgres@localhost:${port}/classifieds`)

const stop = async () => { await server.stop(); process.exit(0) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
setInterval(() => {}, 1 << 30)
