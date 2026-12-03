import Link from 'next/link'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'

export default async function NotFound() {
  const { lang } = await getContext()
  return (
    <div className="k-empty">
      <h1 className="k-page-title">{t(lang, 'not_found')}</h1>
      <p><Link href="/" className="k-link">{t(lang, 'back_home')}</Link></p>
    </div>
  )
}
