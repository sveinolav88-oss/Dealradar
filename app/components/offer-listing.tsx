import Link from 'next/link'
import DealStyles from '../deals/deal-styles'
import { DealCard, type DealCardDeal } from '../deals/deal-card'
import { Breadcrumbs } from './breadcrumbs'
import { NewsletterSignup } from './newsletter-signup'
import { PopularSearches } from './popular-searches'
import { SiteFooter } from './site-footer'
import { SiteHeaderSlot } from './site-header-slot'
import { categoryPath } from '../../src/lib/urls'
import { collectionPageJsonLd, faqJsonLd, itemListJsonLd } from '../../src/lib/seo'
import { topicPath, type TopicFaq, type TopicLanding } from '../../src/lib/landings'

export function OfferListing({
  eyebrow,
  h1,
  intro,
  crumbs,
  deals,
  empty,
  snapshot,
  matchedCount,
  faqs,
  relatedDeals,
  relatedLandings,
  categoryLinks,
  canonicalPath,
  showPopularSearches = false,
  excludeSlug,
}: {
  eyebrow: string
  h1: string
  intro: string
  crumbs: { name: string; path: string }[]
  deals: DealCardDeal[]
  empty?: string
  snapshot?: string
  matchedCount?: number
  faqs?: TopicFaq[]
  relatedDeals?: DealCardDeal[]
  relatedLandings?: TopicLanding[]
  categoryLinks?: string[]
  canonicalPath?: string
  showPopularSearches?: boolean
  excludeSlug?: string
}) {
  return (
    <>
      <DealStyles />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(h1, deals)) }} />
      {canonicalPath ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd(h1, intro, canonicalPath)) }} /> : null}
      {faqs && faqs.length > 0 ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs)) }} /> : null}
      <main className="deals-page">
        <SiteHeaderSlot />
        <section className="deal-list-wrap">
          <Breadcrumbs items={crumbs} />
          <div className="deal-list-head">
            <div>
              <span className="section-kicker">{eyebrow}</span>
              <h1>{h1}</h1>
            </div>
            <span className="demo-badge">{matchedCount ?? deals.length} tilbud</span>
          </div>
          <div className="listing-intro">
            <p>{intro}</p>
            {snapshot ? <p className="topic-snapshot">{snapshot}</p> : null}
            {matchedCount != null && deals.length < matchedCount ? <p>Listen viser de {deals.length} sterkeste treffene, spredt på flere butikker.</p> : null}
          </div>
          {deals.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen treff akkurat nå.</h2><p>{empty ?? 'Når partnerfeedene har tilbud som passer, vises de her.'}</p></div></div> : <div className="deal-grid">{deals.map((deal, index) => <DealCard deal={deal} priority={index < 4} key={`${deal.merchant}-${deal.id}`} />)}</div>}
          {relatedDeals && relatedDeals.length > 0 ? (
            <section className="topic-related" aria-labelledby="relaterte-tilbud">
              <h2 id="relaterte-tilbud">Andre tilbud som kan passe</h2>
              <p>Det er få treff på dette søket akkurat nå. Her er andre publiserte tilbud i nærliggende kategorier.</p>
              <div className="deal-grid">{relatedDeals.map((deal) => <DealCard deal={deal} key={`related-${deal.merchant}-${deal.id}`} />)}</div>
            </section>
          ) : null}
          {faqs && faqs.length > 0 ? (
            <section className="faq campaign-faq" aria-labelledby="tilbud-sporsmal">
              <h2 id="tilbud-sporsmal">Vanlige spørsmål</h2>
              <div className="faq-grid">
                {faqs.map((faq) => (
                  <details key={faq.question}>
                    <summary>{faq.question}<span>+</span></summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
          {(relatedLandings && relatedLandings.length > 0) || (categoryLinks && categoryLinks.length > 0) ? (
            <nav className="season-others" aria-label="Relaterte sider">
              <h2>Se også</h2>
              <ul>
                {relatedLandings?.map((landing) => (
                  <li key={landing.slug}><Link href={topicPath(landing.slug)}>{landing.h1}</Link></li>
                ))}
                {categoryLinks?.map((category) => (
                  <li key={category}><Link href={categoryPath(category)}>{category}</Link></li>
                ))}
              </ul>
            </nav>
          ) : null}
          {showPopularSearches ? <PopularSearches excludeSlug={excludeSlug} /> : null}
        </section>
        <NewsletterSignup />
        <SiteFooter />
      </main>
    </>
  )
}
