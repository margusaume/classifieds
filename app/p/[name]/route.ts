import { getObject } from '@/lib/storage'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Serves photos from the bucket. Names are random ids and never change, so they cache forever. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params
  if (!/^[0-9a-f-]{36}-[sl]\.webp$/.test(name)) return new Response('Not found', { status: 404 })
  const body = await getObject(name)
  if (!body) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(body), {
    headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' },
  })
}
