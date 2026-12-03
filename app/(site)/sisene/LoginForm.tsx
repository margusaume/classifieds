'use client'
import { useActionState } from 'react'
import { Mail, MailCheck } from 'lucide-react'
import { requestLogin, type LoginState } from '@/app/actions/auth'

export function LoginForm({ next, labels }: {
  next: string
  labels: { email: string; send: string; sent: string; demo: string; open: string }
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(requestLogin, {})
  if (state.sentTo) {
    return (
      <div className="k-stack" role="status">
        <p className="k-note k-note--ok"><MailCheck size={20} aria-hidden />{labels.sent.replace('{e}', state.sentTo)}</p>
        {state.demoUrl && (
          <p className="k-note k-note--demo">
            {labels.demo} <a className="k-link" href={state.demoUrl}>{labels.open}</a>
          </p>
        )}
      </div>
    )
  }
  return (
    <form action={action} className="k-stack">
      <input type="hidden" name="next" value={next} />
      <label className="k-field">
        <span>{labels.email}</span>
        <input className="k-input" type="email" name="email" required autoComplete="email" inputMode="email" placeholder="nimi@näide.ee" />
      </label>
      {state.error && <p className="k-error" role="alert">{state.error}</p>}
      <button className="k-btn k-btn--accent k-btn--block" disabled={pending}><Mail size={18} aria-hidden />{labels.send}</button>
    </form>
  )
}
