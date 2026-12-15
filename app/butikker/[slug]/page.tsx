import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OfferListing } from '../../components/offer-listing'
import { getPublishedCatalog } from '../../../src/lib/published-catalog'
import { activePartnerPrograms } from '../../../src/lib/partners/registry'
import { rankDeals } from '../../../src/lib/present-deals'
import { merchantSlug, shopPath } from '../../../src/lib/urls'

export const revalidate = 300

function knownMerchants(catalog: { merchant: string }[]) {
  const known = new Map<string, string>()
  for (const program of activePartnerPrograms()) known.set(merchantSlug(program.merchant), program.merchant)
  for (const deal of catalog) {
    const slug = merchantSlug(deal.merchant)
    if (!known.has(slug)) known.set(slug, deal.merchant)
  }
  return known
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const result = await getPublishedCatalog()
  const merchant = knownMerchants(result.catalog).get(slug)
  if (!merchant) return { title: 'Butikk ikke funnet' }
  const count = result.catalog.filter((deal) => merchantSlug(deal.merchant) === slug).length
  const title = `Tilbud hos ${merchant}`
  const description = count > 0
    ? `Aktuelle tilbud fra ${merchant} på DealRadar. Prisene kommer fra butikkens feed, og lenken videre er en annonselenke.`
    : `${merchant} er en butikk DealRadar følger. Akkurat nå er ingen tilbud publisert.`
  return {
    title,
    description,
    alternates: { canonical: shopPath(merchant) },
    robots: { index: count > 0, follow: true },
    openGraph: { title, description, url: shopPath(merchant), locale: 'nb_NO' },
  }
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const result = await getPublishedCatalog()
  const merchant = knownMerchants(result.catalog).get(slug)
  if (!merchant) notFound()
  const deals = rankDeals(result.catalog.filter((deal) => merchantSlug(deal.merchant) === slug)).slice(0, 100)
  return (
    <OfferListing
      eyebrow="BUTIKK"
      h1={`Tilbud hos ${merchant}`}
      intro={`Dette er tilbudene fra ${merchant} som er publisert nå. Prisen er butikkens egen. Knappen «Til butikken» er en annonselenke, og du kan også åpne produktsiden på DealRadar.`}
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Butikker', path: '/butikker' }, { name: merchant, path: shopPath(merchant) }]}
      deals={deals}
      empty={`${merchant} har ingen publiserte tilbud akkurat nå.`}
    />
  )
}
