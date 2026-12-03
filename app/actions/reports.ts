'use server'
import { q } from '@/lib/db'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { clientIp, getUser } from '@/lib/auth'
import { allow } from '@/lib/rate'
import { holdIfReported } from '@/lib/moderation'
import { REASONS } from '@/lib/report-reasons'

export type ReportState = { error?: string; ok?: boolean }

export async function reportListing(_prev: ReportState, fd: FormData): Promise<ReportState> {
  const { lang } = await getContext()
  const listingId = String(fd.get('listing_id') ?? '')
  const reason = String(fd.get('reason') ?? '')
  if (!/^\d{1,18}$/.test(listingId) || !(REASONS as readonly string[]).includes(reason)) return { error: t(lang, 'err_report') }
  const note = String(fd.get('note') ?? '').trim().slice(0, 1000) || null
  const user = await getUser()
  const ip = await clientIp()
  const who = user?.id ?? ip ?? 'anon'
  if (!(await allow(`report:${who}`, 10, 3600))) return { error: t(lang, 'err_rate') }
  // One open report per person per listing: a repeat click only updates the reason.
  const [dupe] = await q<{ id: string }>(
    `select id::text from reports where listing_id = $1 and handled_at is null
        and (($2::uuid is not null and reporter_id = $2) or ($2::uuid is null and reporter_id is null and reporter_ip = $3::inet))`,
    [listingId, user?.id ?? null, ip])
  if (dupe) {
    await q('update reports set reason = $2, note = coalesce($3, note) where id = $1', [dupe.id, reason, note])
  } else {
    await q(`insert into reports (listing_id, reason, note, reporter_ip, reporter_id)
             select id, $2, $3, $4, $5 from listings where id = $1 and status = 'active'`,
      [listingId, reason, note, ip, user?.id ?? null])
  }
  await holdIfReported(listingId)
  return { ok: true }
}
