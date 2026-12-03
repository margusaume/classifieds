import type { Metadata } from 'next'
import Link from 'next/link'
import { LogIn } from 'lucide-react'
import { q } from '@/lib/db'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'
import { sha256 } from '@/lib/auth'
import { confirmLogin } from '@/app/actions/auth'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'confirm_login'), referrer: 'no-referrer' }
}

/** The e-mailed link lands here. Opening it does not log in; the button does (POST),
 *  so mail scanners that prefetch links cannot use up the one-time token. */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { lang } = await getContext()
  const token = (await searchParams).t ?? ''
  const [row] = token
    ? await q<{ email: string }>(
        'select email from login_tokens where token_hash = $1 and used_at is null and expires_at > now()', [sha256(token)])
    : []
  return (
    <div className="k-narrow">
      <h1 className="k-page-title">{t(lang, 'confirm_login')}</h1>
      <div className="k-panel k-stack">
        {row ? (
          <form action={confirmLogin} className="k-stack">
            <input type="hidden" name="t" value={token} />
            <p>{t(lang, 'confirm_login_sub', { e: row.email })}</p>
            <button className="k-btn k-btn--accent k-btn--block" autoFocus><LogIn size={18} aria-hidden />{t(lang, 'login')}</button>
          </form>
        ) : (
          <>
            <p className="k-error" role="alert">{t(lang, 'link_invalid')}</p>
            <Link className="k-btn k-btn--block" href="/sisene">{t(lang, 'login')}</Link>
          </>
        )}
      </div>
    </div>
  )
}
