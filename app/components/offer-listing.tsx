import DealStyles from '../deals/deal-styles'
import { DealCard, type DealCardDeal } from '../deals/deal-card'
import { Breadcrumbs } from './breadcrumbs'
import { NewsletterSignup } from './newsletter-signup'
import { SiteFooter } from './site-footer'
import { SiteHeaderSlot } from './site-header-slot'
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
        <SiteHeaderSlot />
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
          {deals.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen treff akkurat nå.</h2><p>{empty ?? 'Når partnerfeedene har tilbud som passer, vises de her.'}</p></div></div> : <div className="deal-grid">{deals.map((deal, index) => <DealCard deal={deal} priority={index < 4} key={`${deal.merchant}-${deal.id}`} />)}</div>}
        </section>
        <NewsletterSignup />
        <SiteFooter />
      </main>
    </>
  )
}
