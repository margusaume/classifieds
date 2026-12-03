import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { q } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { claimAdmin } from '@/app/actions/admin'

export const metadata: Metadata = { title: 'Admin', referrer: 'no-referrer' }

/** One-time: makes the logged-in user the first admin. Gone (404) once any admin exists. */
export default async function Claim({ searchParams }: { searchParams: Promise<{ t?: string; viga?: string }> }) {
  const sp = await searchParams
  const [{ any }] = await q<{ any: boolean }>('select exists (select 1 from users where is_admin) any')
  if (any || !process.env.ADMIN_CLAIM_TOKEN) notFound()
  await requireUser(`/adm1n/claim?t=${encodeURIComponent(sp.t ?? '')}`)
  return (
    <div className="k-narrow">
      <h1 className="k-page-title">Become the first admin</h1>
      <form action={claimAdmin} className="k-panel k-stack">
        <input type="hidden" name="token" value={sp.t ?? ''} />
        {sp.viga && <p className="k-error" role="alert">The link is not valid.</p>}
        <p style={{ margin: 0 }}>You will be able to review reported and held listings and block users. This works once.</p>
        <button className="k-btn k-btn--accent k-btn--block">Make me admin</button>
      </form>
    </div>
  )
}
