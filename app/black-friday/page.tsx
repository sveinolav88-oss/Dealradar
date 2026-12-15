import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getPublishedCatalog } from '../../src/lib/published-catalog'
import { prepareCatalog } from '../../src/lib/present-deals'
import { selectDiverseDeals } from '../../src/lib/ranking'

export const metadata: Metadata = {
  title: 'Black Friday',
  description: 'Black Friday 2027 kommer. Frem til da viser DealRadar de sterkeste tilbudene som ligger ute nå.',
  alternates: { canonical: '/black-friday' },
  openGraph: {
    title: 'Black Friday',
    description: 'Black Friday 2027 kommer. Her er de sterkeste tilbudene akkurat nå.',
    url: '/black-friday',
    locale: 'nb_NO',
  },
}

export const revalidate = 300

export default async function BlackFridayPage() {
  const result = await getPublishedCatalog()
  return (
    <OfferListing
      eyebrow="SESONG"
      h1="Black Friday"
      intro="Black Friday 2027 kommer. Frem til da viser vi de sterkeste tilbudene som ligger ute nå, med samme krav som resten av året: ekte annonselenke, pris fra butikkens feed, og ingen oppdiktede eksempelvarer."
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Black Friday', path: '/black-friday' }]}
      deals={selectDiverseDeals(prepareCatalog(result.catalog), 48)}
    />
  )
}
