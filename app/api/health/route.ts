import { q } from '@/lib/db'
import { storageKind } from '@/lib/storage'
import { mailConfigured } from '@/lib/mail'
import { firebaseConfig } from '@/lib/firebase'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [r] = await q<{ listings: number; migrations: number }>(
      `select (select count(*)::int from listings where status = 'active') listings,
              (select count(*)::int from schema_migrations) migrations`)
    return Response.json({
      ok: true, db: 'connected', ...r,
      storage: storageKind(), mail: mailConfigured(), firebase: !!firebaseConfig(), authDemo: process.env.AUTH_DEMO === '1',
    })
  } catch (e) {
    return Response.json({ ok: false, db: 'error', error: (e as Error).message }, { status: 503 })
  }
}
