import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { getUser, safeNext } from '@/lib/auth'
import { firebaseConfig } from '@/lib/firebase'
import { NetworkLogin } from '../../components/NetworkLogin'
import { LoginForm } from './LoginForm'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'login') }
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; viga?: string }> }) {
  const { lang } = await getContext()
  const sp = await searchParams
  const next = safeNext(sp.next)
  if (await getUser()) redirect(next)
  const fb = firebaseConfig()
  const error = sp.viga === 'link' ? t(lang, 'link_invalid') : sp.viga === 'google' ? t(lang, 'err_google') : null
  return (
    <div className="k-narrow">
      <h1 className="k-page-title">{t(lang, 'login_title')}</h1>
      <p className="k-sub" style={{ marginBottom: 24 }}>{t(lang, 'login_sub')}</p>
      <div className="k-panel k-stack">
        {error && <p className="k-error" role="alert">{error}</p>}
        {fb && (
          <>
            <NetworkLogin config={fb} next={next} label={t(lang, 'google')} error={t(lang, 'err_google')} className="k-btn k-btn--block">
              <GoogleMark />
            </NetworkLogin>
            <p className="k-muted" style={{ margin: 0, textAlign: 'center' }}>{t(lang, 'network_login_note')}</p>
            <div className="k-or"><span>{t(lang, 'or')}</span></div>
          </>
        )}
        <LoginForm next={next} labels={{
          email: t(lang, 'email'), send: t(lang, 'send_link'), sent: t(lang, 'link_sent'),
          demo: t(lang, 'demo_link'), open: t(lang, 'open_link'),
        }} />
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
