import 'server-only'
import { q } from './db'

/** Records a hit and says whether the bucket is still under `limit` hits per `seconds`. */
export async function allow(bucket: string, limit: number, seconds: number): Promise<boolean> {
  const [{ n }] = await q<{ n: number }>(
    `select count(*)::int n from rate_events where bucket = $1 and created_at > now() - make_interval(secs => $2)`,
    [bucket, seconds])
  if (n >= limit) return false
  await q('insert into rate_events (bucket) values ($1)', [bucket])
  // Housekeeping: drop events older than a day now and then.
  if (Math.random() < 0.02) await q(`delete from rate_events where created_at < now() - interval '1 day'`)
  return true
}
