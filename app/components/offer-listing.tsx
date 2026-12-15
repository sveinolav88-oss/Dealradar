import Link from 'next/link'
import DealStyles from '../deals/deal-styles'
import { DealCard, type DealCardDeal } from '../deals/deal-card'
import { Breadcrumbs } from './breadcrumbs'
import { SiteFooter } from './site-footer'
import { itemListJsonLd } from '../../src/lib/seo'

export function OfferListing({
  eyebrow,
  h1,
  intro,
  crumbs,
  deals,
  empty,
}: {
  eyebrow: string
  h1: string
  intro: string
  crumbs: { name: string; path: string }[]
  deals: DealCardDeal[]
  empty?: string
}) {
  return (
    <>
      <DealStyles />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(h1, deals)) }} />
      <main className="deals-page">
        <header className="deals-header">
          <Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link>
          <div className="deals-nav">
            <Link href="/deals">Alle deals</Link>
            <Link href="/dagens-beste-tilbud">Dagens beste</Link>
            <Link href="/kategorier">Kategorier</Link>
          </div>
        </header>
        <section className="deal-list-wrap">
          <Breadcrumbs items={crumbs} />
          <div className="deal-list-head">
            <div>
              <span className="section-kicker">{eyebrow}</span>
              <h1>{h1}</h1>
            </div>
            <span className="demo-badge">{deals.length} tilbud</span>
          </div>
          <p className="listing-intro">{intro}</p>
          {deals.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen treff akkurat nå.</h2><p>{empty ?? 'Når partnerfeedene har tilbud som passer, vises de her.'}</p></div></div> : <div className="deal-grid">{deals.map((deal) => <DealCard deal={deal} key={`${deal.merchant}-${deal.id}`} />)}</div>}
        </section>
        <SiteFooter />
      </main>
    </>
  )
}
