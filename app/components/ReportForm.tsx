'use client'
import { startTransition, useActionState } from 'react'
import { Flag } from 'lucide-react'
import { reportListing, type ReportState } from '@/app/actions/reports'

export function ReportForm({ listingId, reasons, l }: {
  listingId: string; reasons: { v: string; label: string }[]
  l: { report: string; title: string; note: string; send: string; thanks: string }
}) {
  const [state, dispatch, pending] = useActionState<ReportState, FormData>(reportListing, {})
  return (
    <details className="k-report">
      <summary><Flag size={14} aria-hidden />{l.report}</summary>
      {state.ok ? (
        <p className="k-note k-note--ok" role="status">{l.thanks}</p>
      ) : (
        <form className="k-stack" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)) }}>
          <input type="hidden" name="listing_id" value={listingId} />
          <fieldset className="k-report-reasons">
            <legend>{l.title}</legend>
            {reasons.map(r => (
              <label key={r.v}><input type="radio" name="reason" value={r.v} required />{r.label}</label>
            ))}
          </fieldset>
          <textarea className="k-input k-textarea k-textarea--sm" name="note" maxLength={1000} rows={2} placeholder={l.note} aria-label={l.note} />
          {state.error && <p className="k-error" role="alert">{state.error}</p>}
          <button className="k-btn k-btn--sm" disabled={pending}>{l.send}</button>
        </form>
      )}
    </details>
  )
}
