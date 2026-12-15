import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getAllPartnerDeals } from '../../src/lib/all-partner-deals'

export const metadata: Metadata = {
  title: 'Januarsalg',
  description: 'Tilbud i januarsalget fra DealRadar, vurdert med pris og historikk.',
  alternates: { canonical: '/januarsalg' },
  openGraph: { title: 'Januarsalg', description: 'Tilbud i januarsalget som passerer DealRadar Score.', url: '/januarsalg', locale: 'nb_NO' },
}

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function JanuarPage() {
  const result = await getAllPartnerDeals()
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
