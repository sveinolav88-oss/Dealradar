import type { Metadata } from 'next'
import Link from 'next/link'
import DealStyles from '../deals/deal-styles'
import { SiteFooter } from '../components/site-footer'
import { SiteHeaderSlot } from '../components/site-header-slot'
import { getPublishedCatalog } from '../../src/lib/published-catalog'
import { activePartnerPrograms } from '../../src/lib/partners/registry'
import { merchantSlug, shopPath } from '../../src/lib/urls'

export const metadata: Metadata = {
  title: 'Butikker',
  description: 'Nettbutikkene DealRadar følger, med antall tilbud som er publisert nå.',
  alternates: { canonical: '/butikker' },
  openGraph: {
    title: 'Butikker på DealRadar',
    description: 'Se partnerbutikkene og tilbudene som ligger ute nå.',
    url: '/butikker',
    locale: 'nb_NO',
  },
}

export const revalidate = 300

export default async function ShopsPage() {
  const result = await getPublishedCatalog()
  const counts = new Map<string, number>()
  for (const deal of result.catalog) counts.set(deal.merchant, (counts.get(deal.merchant) ?? 0) + 1)

  const shops = [...new Map(activePartnerPrograms().map((program) => {
    const slug = merchantSlug(program.merchant)
    return [slug, {
      merchant: program.merchant,
      slug,
      count: counts.get(program.merchant) ?? 0,
    }] as const
  })).values()]
    .sort((a, b) => b.count - a.count || a.merchant.localeCompare(b.merchant, 'nb'))

  return (
    <>
      <DealStyles />
      <main className="deals-page">
        <SiteHeaderSlot />
        <section className="deal-list-wrap">
          <div className="deal-list-head">
            <div>
              <span className="section-kicker">PARTNERE</span>
              <h1>Butikker vi følger</h1>
            </div>
          </div>
          <p className="listing-intro">Dette er nettbutikkene DealRadar henter tilbud fra. Antallet er varer som er publisert nå. Lenken fra et tilbud og videre til butikken er en annonselenke.</p>
          {shops.length === 0 ? (
            <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen butikker er aktive.</h2><p>Når partneravtalene er på, vises de her.</p></div></div>
          ) : (
            <div className="deal-grid">
              {shops.map((shop) => (
                <Link className="deal-card" href={shopPath(shop.merchant)} key={shop.slug}>
                  <div className="deal-body">
                    <div className="deal-meta"><span>Butikk</span><strong>{shop.count}</strong></div>
                    <h3>{shop.merchant}</h3>
                    <div className="deal-footer">
                      <span>{shop.count === 0 ? 'Ingen tilbud nå' : shop.count === 1 ? '1 tilbud' : `${shop.count} tilbud`}</span>
                      <span>Se butikk →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
        <SiteFooter />
      </main>
    </>
  )
}
