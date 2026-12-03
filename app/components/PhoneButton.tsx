'use client'
import { useState } from 'react'
import { Phone } from 'lucide-react'

/** The number is fetched only on click, so it is not in the page HTML for scrapers. */
export function PhoneButton({ id, label }: { id: string; label: string }) {
  const [phone, setPhone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (phone) {
    return <a className="k-btn k-btn--accent k-btn--block" href={`tel:${phone.replace(/\s/g, '')}`}><Phone size={18} aria-hidden />{phone}</a>
  }
  return (
    <button className="k-btn k-btn--accent k-btn--block" type="button" disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const r = await fetch(`/api/listings/${id}/phone`, { method: 'POST' })
          if (r.ok) setPhone((await r.json()).phone)
        } finally { setBusy(false) }
      }}>
      <Phone size={18} aria-hidden />{label}
    </button>
  )
}
