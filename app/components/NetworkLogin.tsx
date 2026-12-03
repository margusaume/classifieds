'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Auth } from 'firebase/auth'

type Config = { apiKey: string; authDomain: string; projectId: string }

let authP: Promise<{ auth: Auth; fa: typeof import('firebase/auth') }> | null = null

/** Firebase is loaded only on click, so pages stay light. In-memory persistence: our own session
 *  cookie is the login, Firebase keeps nothing in the browser. */
function getAuthOnce(config: Config) {
  authP ??= Promise.all([import('firebase/app'), import('firebase/auth')]).then(([{ initializeApp, getApps }, fa]) => {
    const app = getApps()[0] ?? initializeApp(config)
    const auth = fa.initializeAuth(app, { persistence: fa.inMemoryPersistence, popupRedirectResolver: fa.browserPopupRedirectResolver })
    return { auth, fa }
  })
  return authP
}

/** Google sign-in through the network's shared Firebase project → POST the ID token → our session. */
export function NetworkLogin({ config, next, label, error, className, children }: {
  config: Config; next: string; label: string; error: string; className?: string; children?: React.ReactNode
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={async () => {
        setBusy(true); setFailed(null)
        try {
          const { auth, fa } = await getAuthOnce(config)
          const provider = new fa.GoogleAuthProvider()
          provider.setCustomParameters({ prompt: 'select_account' })
          const cred = await fa.signInWithPopup(auth, provider)
          const idToken = await cred.user.getIdToken()
          await fa.signOut(auth)
          const r = await fetch('/api/auth/firebase', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }),
          })
          if (!r.ok) throw Object.assign(new Error('session'), { code: `session/${r.status}` })
          router.replace(next)
          router.refresh()
        } catch (e) {
          const code = (e as { code?: string }).code ?? 'unknown'
          if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setFailed(code)
        } finally { setBusy(false) }
      }}>
        {children}{label}
      </button>
      {failed && <p className="k-error" role="alert">{error} <small>({failed})</small></p>}
    </>
  )
}
