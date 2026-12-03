import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [r] = await q<{ listings: number; migrations: number }>(
      `select (select count(*)::int from listings where status = 'active') listings,
              (select count(*)::int from schema_migrations) migrations`)
    return Response.json({ ok: true, db: 'connected', ...r })
  } catch (e) {
    return Response.json({ ok: false, db: 'error', error: (e as Error).message }, { status: 503 })
  }
}
