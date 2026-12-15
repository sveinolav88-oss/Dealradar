import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getPublishedCatalog } from '../../src/lib/published-catalog'

export const metadata: Metadata = {
  title: 'Januarsalg',
  description: 'Tilbud i januarsalget fra DealRadar, vurdert med pris og historikk.',
  alternates: { canonical: '/januarsalg' },
  openGraph: { title: 'Januarsalg', description: 'Tilbud i januarsalget som passerer DealRadar Score.', url: '/januarsalg', locale: 'nb_NO' },
}

export const revalidate = 300

export default async function JanuarPage() {
  const result = await getPublishedCatalog()
  return (
    <OfferListing
      eyebrow="SESONG"
      h1="Januarsalg"
      intro="Januarsalget er tiden da vinterutstyr og klær ofte settes ned etter høysesongen. Listen er de sterkeste tilbudene i feedene nå, ikke en reklamekampanje vi har skrevet selv. Et høyt prosenttall er ikke nok alene: produktet må også passere DealRadar Score."
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Januarsalg', path: '/januarsalg' }]}
      deals={result.deals.slice(0, 48)}
    />
  )
}
