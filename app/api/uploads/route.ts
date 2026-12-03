import sharp from 'sharp'
import { headers } from 'next/headers'
import { q } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { allow } from '@/lib/rate'
import { putObject } from '@/lib/storage'
import { photoUrl } from '@/lib/photos'
import { dhash } from '@/lib/moderation'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BYTES = 15 * 1024 * 1024
const bad = (error: string, status = 400) => Response.json({ error }, { status })

/** One photo per request (multipart field `file`). Re-encoded to WebP, so EXIF/GPS data is dropped. */
export async function POST(req: Request) {
  const h = await headers()
  const o = h.get('origin')
  const host = h.get('x-forwarded-host') ?? h.get('host')
  if (o && host && new URL(o).host !== host) return bad('origin', 403)
  const user = await getUser()
  if (!user) return bad('login', 401)
  if (user.blocked_at) return bad('blocked', 403)
  if (!(await allow(`upload:${user.id}`, 120, 3600))) return bad('rate', 429)

  const fd = await req.formData().catch(() => null)
  const file = fd?.get('file')
  if (!(file instanceof File)) return bad('file')
  if (file.size > MAX_BYTES) return bad('size', 413)

  let large: { data: Buffer; info: { width: number; height: number } }, small: Buffer, hash: string
  try {
    const input = Buffer.from(await file.arrayBuffer())
    const base = () => sharp(input, { limitInputPixels: 60_000_000 }).rotate()
    large = await base().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true })
    small = await base().resize(480, 360, { fit: 'cover' }).webp({ quality: 72 }).toBuffer()
    hash = await dhash(base())
  } catch {
    return bad('image')
  }
  const [{ id }] = await q<{ id: string }>(
    'insert into uploads (user_id, width, height, bytes, dhash) values ($1, $2, $3, $4, $5) returning id',
    [user.id, large.info.width, large.info.height, large.data.length, hash])
  await Promise.all([
    putObject(`${id}-l.webp`, large.data, 'image/webp'),
    putObject(`${id}-s.webp`, small, 'image/webp'),
  ])
  return Response.json({ id, url: photoUrl(id, 's') })
}
