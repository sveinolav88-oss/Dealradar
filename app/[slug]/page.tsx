import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import DealStyles from '../deals/deal-styles'
import { DealCard } from '../deals/deal-card'
import { Breadcrumbs } from '../components/breadcrumbs'
import { DealExplorer } from '../components/deal-explorer'
import { SiteFooter } from '../components/site-footer'
import { SiteHeaderSlot } from '../components/site-header-slot'
import { campaignDeals } from '../../src/lib/campaign-deals'
import {
  CAMPAIGN_METHOD,
  campaignBySlug,
  campaignMetadata,
  campaignPath,
  campaignStatusNote,
  campaigns,
  isCampaignActive,
} from '../../src/lib/campaigns'
import { getPublishedCatalog } from '../../src/lib/published-catalog'
import { collectionPageJsonLd, faqJsonLd, itemListJsonLd } from '../../src/lib/seo'

export const revalidate = 300
export const dynamicParams = false

export function generateStaticParams() {
  return campaigns.map((campaign) => ({ slug: campaign.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const campaign = campaignBySlug(slug)
  if (!campaign) return { title: 'Sesong' }
  return campaignMetadata(campaign, new Date())
}

export default async function CampaignPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const campaign = campaignBySlug(slug)
  if (!campaign) notFound()

  const now = new Date()
  const active = isCampaignActive(campaign, now)
  const result = await getPublishedCatalog()
  const { listing, sections } = campaignDeals(result.catalog)
  const description = active ? campaign.description : campaign.offSeasonDescription
  const path = campaignPath(campaign)
  const crumbs = [
    { name: 'DealRadar', path: '/' },
    { name: campaign.navLabel, path },
  ]
  const others = campaigns.filter((item) => item.slug !== campaign.slug)

  return (
    <>
      <DealStyles />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(campaign.h1, listing.deals)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionPageJsonLd(campaign.h1, description, path)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(campaign.faqs)) }} />
      <main className="deals-page">
        <SiteHeaderSlot />
        <section className="deal-list-wrap">
          <Breadcrumbs items={crumbs} />
          <div className="deal-list-head">
            <div>
              <span className="section-kicker">SESONG</span>
              <h1>{campaign.h1}</h1>
            </div>
          </div>
          <div className="listing-intro">
            <p>{active ? campaign.intro : campaign.offSeasonIntro}</p>
            <p className="season-note">{campaignStatusNote(campaign, now)}</p>
            <p>{CAMPAIGN_METHOD}</p>
          </div>
          {sections.length > 0 ? (
            <nav className="season-jumps" aria-label="Kategorier på siden">
              {sections.map((section) => (
                <a key={section.anchor} href={`#${section.anchor}`}>{section.category}</a>
              ))}
            </nav>
          ) : null}
          {listing.matched === 0 ? (
            <div className="data-note">
              <div className="data-note-icon">✦</div>
              <div>
                <h2>Ingen tilbud å vise akkurat nå.</h2>
                <p>Siden blir stående. Når katalogen har tilbud som holder mål, vises de her.</p>
              </div>
            </div>
          ) : (
            <DealExplorer
              initialDeals={listing.deals}
              initialMatched={listing.matched}
              initialCapped={listing.capped}
              initialFacets={listing.facets}
            />
          )}
          {sections.map((section) => (
            <section key={section.anchor} id={section.anchor} className="season-section" aria-labelledby={`${section.anchor}-tittel`}>
              <h2 id={`${section.anchor}-tittel`}>{section.category}</h2>
              <div className="deal-grid">
                {section.deals.map((deal) => (
                  <DealCard deal={deal} key={`${section.anchor}-${deal.merchant}-${deal.id}`} />
                ))}
              </div>
              <Link className="season-more" href={section.href}>Se alle i {section.category}</Link>
            </section>
          ))}
          <section className="faq campaign-faq" aria-labelledby="sesong-sporsmal">
            <h2 id="sesong-sporsmal">Vanlige spørsmål</h2>
            <div className="faq-grid">
              {campaign.faqs.map((faq) => (
                <details key={faq.question}>
                  <summary>{faq.question}<span>+</span></summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
          {others.length > 0 ? (
            <nav className="season-others" aria-label="Andre sesonger">
              <h2>Andre sesonger</h2>
              <ul>
                {others.map((item) => (
                  <li key={item.slug}><Link href={campaignPath(item)}>{item.navLabel}</Link></li>
                ))}
              </ul>
            </nav>
          ) : null}
        </section>
        <SiteFooter />
      </main>
    </>
  )
}
