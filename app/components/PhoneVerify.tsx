'use client'
import { startTransition, useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquareText, ShieldCheck } from 'lucide-react'
import { saveName, sendPhoneCode, verifyPhoneCode, type FormState } from '@/app/actions/auth'

type L = Record<'name' | 'phone' | 'send_code' | 'code' | 'verify' | 'code_sent' | 'demo_code' | 'change_phone', string>

const submit = (dispatch: (fd: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  const fd = new FormData(e.currentTarget)
  startTransition(() => dispatch(fd))
}

/** Name (optional) + phone → SMS code → verified. Refreshes the page when done. */
export function PhoneVerify({ name, askName, l }: { name: string; askName: boolean; l: L }) {
  const router = useRouter()
  const [sent, send, sending] = useActionState<FormState, FormData>(sendPhoneCode, {})
  const [checked, check, checking] = useActionState<FormState, FormData>(verifyPhoneCode, {})
  const [nameState, saveN] = useActionState<FormState, FormData>(saveName, {})
  const [editing, setEditing] = useState(true)

  useEffect(() => { if (sent.codeSentTo && !sent.error) setEditing(false) }, [sent])
  useEffect(() => { if (checked.ok) router.refresh() }, [checked, router])

  return (
    <div className="k-stack">
      {editing ? (
        <form className="k-stack" onSubmit={e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          startTransition(() => { if (askName) saveN(fd); send(fd) })
        }}>
          {askName && (
            <label className="k-field">
              <span>{l.name}</span>
              <input className="k-input" name="name" required minLength={2} maxLength={60} defaultValue={name} autoComplete="name" />
            </label>
          )}
          <label className="k-field">
            <span>{l.phone}</span>
            <input className="k-input" name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="+372 5123 4567" />
          </label>
          {(nameState.error || sent.error) && <p className="k-error" role="alert">{nameState.error ?? sent.error}</p>}
          <button className="k-btn k-btn--accent k-btn--block" disabled={sending}><MessageSquareText size={18} aria-hidden />{l.send_code}</button>
        </form>
      ) : (
        <form className="k-stack" onSubmit={submit(check)}>
          <p className="k-note k-note--ok">{l.code_sent.replace('{p}', sent.codeSentTo ?? '')}</p>
          {sent.demoCode && <p className="k-note k-note--demo">{l.demo_code.replace('{c}', sent.demoCode)}</p>}
          <label className="k-field">
            <span>{l.code}</span>
            <input className="k-input k-code" name="code" required inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" autoFocus />
          </label>
          {checked.error && <p className="k-error" role="alert">{checked.error}</p>}
          <button className="k-btn k-btn--accent k-btn--block" disabled={checking}><ShieldCheck size={18} aria-hidden />{l.verify}</button>
          <button type="button" className="k-link k-link-btn" onClick={() => setEditing(true)}>{l.change_phone}</button>
        </form>
      )}
    </div>
  )
}
