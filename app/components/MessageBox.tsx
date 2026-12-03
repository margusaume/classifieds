'use client'
import { startTransition, useActionState, useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { startConversation, type MsgState } from '@/app/actions/messages'

/** "Write to the seller" on a listing: opens a small box, the first message starts the conversation. */
export function MessageBox({ listingId, l }: { listingId: string; l: { write: string; placeholder: string; send: string } }) {
  const [open, setOpen] = useState(false)
  const [state, dispatch, pending] = useActionState<MsgState, FormData>(startConversation, {})
  if (!open) {
    return (
      <button type="button" className="k-btn k-btn--block" onClick={() => setOpen(true)}>
        <MessageCircle size={18} aria-hidden />{l.write}
      </button>
    )
  }
  return (
    <form className="k-stack k-msgbox" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)) }}>
      <input type="hidden" name="listing_id" value={listingId} />
      <textarea className="k-input k-textarea k-textarea--sm" name="body" required minLength={2} maxLength={2000} rows={4}
        defaultValue={l.placeholder} autoFocus aria-label={l.write} />
      {state.error && <p className="k-error" role="alert">{state.error}</p>}
      <button className="k-btn k-btn--accent k-btn--block" disabled={pending}><Send size={18} aria-hidden />{l.send}</button>
    </form>
  )
}
