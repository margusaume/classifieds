'use client'
import { startTransition, useActionState } from 'react'
import { saveName, type FormState } from '@/app/actions/auth'

export function NameForm({ name, l }: { name: string; l: { name: string; save: string; saved: string } }) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(saveName, {})
  return (
    <form className="k-inline-form" onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => dispatch(fd)) }}>
      <label className="k-field" style={{ flex: 1 }}>
        <span>{l.name}</span>
        <input className="k-input" name="name" required minLength={2} maxLength={60} defaultValue={name} autoComplete="name" />
      </label>
      <button className="k-btn" disabled={pending}>{l.save}</button>
      {state.error && <p className="k-error" role="alert">{state.error}</p>}
      {state.ok && <p className="k-muted" role="status">{l.saved}</p>}
    </form>
  )
}
