import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getAllPartnerDeals } from '../../src/lib/all-partner-deals'

export const metadata: Metadata = {
  title: 'Romjulssalg',
  description: 'Tilbud i romjulen fra DealRadar. Vi viser produkter som passerer scoren, ikke en generell salgsliste.',
  alternates: { canonical: '/romjulssalg' },
  openGraph: { title: 'Romjulssalg', description: 'Tilbud i romjulen som passerer DealRadar Score.', url: '/romjulssalg', locale: 'nb_NO' },
}

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function RomjulPage() {
  const result = await getAllPartnerDeals()
  return (
    <OfferListing
      eyebrow="SESONG"
      h1="Romjulssalg"
      intro="Romjulen er dagene mellom jul og nyttår, når mange butikker setter ned vintervarer. Her er tilbudene som passerer DealRadar Score akkurat nå. Vi viser butikkens egen førpris og krever en ekte affiliate-lenke. Teksten kan byttes når neste sesong starter."
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Romjulssalg', path: '/romjulssalg' }]}
      deals={result.deals.slice(0, 48)}
    />
  )
}
