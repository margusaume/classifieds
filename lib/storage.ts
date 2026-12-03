import 'server-only'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

/** Photo storage: the Railway bucket (S3 API) when S3_* is set, else a local `.uploads/` folder. */
const g = globalThis as unknown as { __s3?: S3Client }
const bucket = process.env.S3_BUCKET
const s3 = bucket
  ? (g.__s3 ??= new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || 'auto',
      forcePathStyle: process.env.S3_PATH_STYLE === '1',
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID!, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY! },
    }))
  : null
const LOCAL = path.join(process.cwd(), '.uploads')

export const storageKind = () => (s3 ? 's3' : 'local')

export async function putObject(key: string, body: Buffer, contentType: string) {
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }))
    return
  }
  await mkdir(LOCAL, { recursive: true })
  await writeFile(path.join(LOCAL, key), body)
}

/** Returns the bytes, or null when the object does not exist. */
export async function getObject(key: string): Promise<Buffer | null> {
  try {
    if (s3) {
      const r = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
      return r.Body ? Buffer.from(await r.Body.transformToByteArray()) : null
    }
    return await readFile(path.join(LOCAL, key))
  } catch (e) {
    const name = (e as { name?: string; code?: string }).name ?? (e as { code?: string }).code
    if (name === 'NoSuchKey' || name === 'NotFound' || name === 'ENOENT') return null
    throw e
  }
}
