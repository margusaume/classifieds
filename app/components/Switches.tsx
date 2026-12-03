'use client'
import { useRouter } from 'next/navigation'
import { LANGS, type Lang } from '@/lib/i18n'

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`
}

export function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter()
  return (
    <div className="k-lang" role="group" aria-label="Language">
      {LANGS.map(l => (
        <button key={l} type="button" aria-pressed={l === lang} lang={l}
          onClick={() => { setCookie('lang', l); router.refresh() }}>{l}</button>
      ))}
    </div>
  )
}

/** Only on the test host: shows the same pool through another site's view and skin. */
export function SiteSwitch({ sites, current, label }: { sites: { id: string; name: string }[]; current: string; label: string }) {
  const router = useRouter()
  return (
    <div className="k-site-switch" role="group" aria-label={label}>
      <span>{label}:</span>
      {sites.map(s => (
        <button key={s.id} type="button" aria-pressed={s.id === current}
          onClick={() => { setCookie('site', s.id); router.push('/'); router.refresh() }}>{s.name}</button>
      ))}
    </div>
  )
}
