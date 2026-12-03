import { q } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** The seller's number, only on request (POST), so it is never in page HTML for scrapers.
 *  TODO before launch: rate limit per IP and count reveals per listing. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,18}$/.test(id)) return Response.json({ error: 'not found' }, { status: 404 })
  const [row] = await q<{ phone: string | null }>(
    `select u.phone from listings l join users u on u.id = l.user_id where l.id = $1 and u.phone_verified_at is not null and l.status = 'active' and l.expires_at > now()`, [id])
  if (!row?.phone) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ phone: row.phone }, { headers: { 'Cache-Control': 'no-store' } })
}
