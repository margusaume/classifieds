import type { Metadata } from 'next'
import Link from 'next/link'
import { Camera, LayoutGrid, ShieldCheck } from 'lucide-react'
import { getContext } from '@/lib/site'
import { t } from '@/lib/i18n'

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getContext()
  return { title: t(lang, 'post') }
}

export default async function PostPage() {
  const { lang } = await getContext()
  const steps = [
    [LayoutGrid, t(lang, 'step1')],
    [Camera, t(lang, 'step2')],
    [ShieldCheck, t(lang, 'step3')],
  ] as const
  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <h1 className="k-page-title">{t(lang, 'post')}</h1>
      <p className="k-sub" style={{ marginBottom: 24 }}>{t(lang, 'post_soon')}</p>
      <div className="k-panel k-stack">
        <h2 style={{ font: 'var(--k-tile-title)', margin: 0 }}>{t(lang, 'steps')}</h2>
        {steps.map(([Icon, label], i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="k-icon-box" style={{ background: 'var(--k-accent-soft)', color: 'var(--k-accent)' }}><Icon size={22} strokeWidth={1.5} aria-hidden /></span>
            <span><b>{i + 1}.</b> {label}</span>
          </div>
        ))}
      </div>
      <p style={{ marginTop: 24 }}><Link href="/" className="k-link">← {t(lang, 'back_home')}</Link></p>
    </div>
  )
}
