import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Script from 'next/script'
import { getContext } from '@/lib/site'

export const metadata: Metadata = { title: 'Add-on demo' }

/** Shows how a host site (here: a TV guide article) embeds the marketplace. */
export default async function Demo() {
  const { lang } = await getContext()
  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('x-forwarded-host') ?? h.get('host')}`
  const snippet = `<script src="${origin}/embed.js"\n        data-site="kava-ee"\n        data-category="elektroonika/telerid"\n        data-limit="6" async></script>`
  const et = lang === 'et'
  return (
    <div className="k-demo-article k-stack" style={{ gap: 24 }}>
      <p className="k-muted">{et ? 'Näidis: nii näeb turg välja teise saidi artiklis (kava.ee teleartikkel).' : 'Example: how the marketplace looks inside another site’s article (a kava.ee TV article).'}</p>
      <article className="k-panel">
        <p className="k-muted" style={{ margin: 0 }}>kava.ee · {et ? 'Tehnika' : 'Tech'}</p>
        <h1 className="k-page-title" style={{ marginTop: 8 }}>{et ? 'Milline teler osta 2026. aastal?' : 'Which TV to buy in 2026?'}</h1>
        <p>{et
          ? 'OLED, QLED või Mini-LED? Selgitame, mis vahe neil on ja millise ekraani suurus sobib sinu elutuppa. Kui uus teler on liiga kallis, tasub vaadata ka kasutatud pakkumisi — paljud mullused mudelid on peaaegu uued.'
          : 'OLED, QLED or Mini-LED? We explain the difference and which screen size suits your living room. If a new TV is too expensive, used offers are worth a look — many last-year models are almost new.'}</p>
        <div className="kuuluta-widget" data-site="kava-ee" data-category="elektroonika/telerid" data-limit="6" />
        <Script src="/embed.js" strategy="afterInteractive" />
        <p>{et ? 'Artikkel jätkub…' : 'The article continues…'}</p>
      </article>
      <section className="k-panel k-stack">
        <h2 style={{ font: 'var(--k-tile-title)', margin: 0 }}>{et ? 'Kuidas lisada oma saidile' : 'How to add it to a site'}</h2>
        <p className="k-muted" style={{ margin: 0 }}>{et ? 'Variant B (vidin) — üks rida HTML-i:' : 'Option B (widget) — one line of HTML:'}</p>
        <pre className="k-code">{snippet}</pre>
        <p className="k-muted" style={{ margin: 0 }}>{et ? 'Variant C (API) — oma kujundusega:' : 'Option C (API) — render it yourself:'}</p>
        <pre className="k-code">{`GET ${origin}/api/v1/listings?site=kava-ee&category=elektroonika&limit=10`}</pre>
        <p className="k-muted" style={{ margin: 0 }}>{et
          ? 'Variant A (alamdomeen, nt turg.kava.ee) — sama rakendus kava.ee kujunduses. Proovi ülal ribal „Vaade: kava turg“.'
          : 'Option A (subdomain, e.g. turg.kava.ee) — the same app in kava.ee’s skin. Try “View: kava turg” in the bar above.'}</p>
      </section>
    </div>
  )
}
