'use client'
import { startTransition, useActionState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Send } from 'lucide-react'
import { sendMessage, type MsgState } from '@/app/actions/messages'

/** Reply box. Also refreshes the thread every 15 s while the tab is visible, so new replies appear. */
export function ReplyForm({ conversationId, refreshBadge, l }: { conversationId: string; refreshBadge: boolean; l: { send: string; placeholder: string } }) {
  const router = useRouter()
  const ref = useRef<HTMLFormElement>(null)
  const [state, dispatch, pending] = useActionState<MsgState, FormData>(sendMessage, {})

  useEffect(() => { if (state.ok) ref.current?.reset() }, [state])
  useEffect(() => {
    const tick = setInterval(() => { if (document.visibilityState === 'visible') router.refresh() }, 15000)
    return () => clearInterval(tick)
  }, [router])
  useEffect(() => { window.scrollTo({ top: document.body.scrollHeight }) }, [])
  useEffect(() => { if (refreshBadge) router.refresh() }, [refreshBadge, router])

  return (
    <form ref={ref} className="k-panel k-reply" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)) }}>
      <input type="hidden" name="conversation_id" value={conversationId} />
      <textarea className="k-input k-textarea k-textarea--sm" name="body" required maxLength={2000} rows={2} aria-label={l.placeholder}
        onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit() }} />
      <button className="k-btn k-btn--accent" disabled={pending} aria-label={l.send}><Send size={18} aria-hidden /><span className="k-hide-mobile">{l.send}</span></button>
      {state.error && <p className="k-error" role="alert">{state.error}</p>}
    </form>
  )
}
