import type { Metadata } from 'next'
import Link from 'next/link'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { q } from '@/lib/db'
import { stopSearch } from '@/app/actions/searches'

export const metadata: Metadata = { robots: { index: false } }

/** "Stop this alert" from the e-mail: a confirm button (POST), so mail scanners opening the link change nothing. */
export default async function StopAlert({ searchParams }: { searchParams: Promise<{ t?: string; ok?: string }> }) {
  const { lang } = await getContext()
  const sp = await searchParams
  const [s] = sp.t ? await q<{ label: string }>('select label from saved_searches where unsub_token = $1', [sp.t]) : []
  return (
    <div className="k-narrow k-panel k-stack" style={{ marginTop: 24 }}>
      {sp.ok ? <p>{t(lang, 'alert_stopped')}</p> : s ? (
        <form action={stopSearch} className="k-stack">
          <input type="hidden" name="t" value={sp.t} />
          <p>„{s.label}“</p>
          <button className="k-btn k-btn--accent">{t(lang, 'alert_stop')}</button>
        </form>
      ) : <p>{t(lang, 'alert_stopped')}</p>}
      <Link href="/minu/otsingud" className="k-link">{t(lang, 'saved_searches')}</Link>
    </div>
  )
}
