import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getPublishedCatalog } from '../../src/lib/published-catalog'

export const metadata: Metadata = {
  title: 'Romjulssalg',
  description: 'Tilbud i romjulen fra DealRadar. Vi viser produkter som passerer scoren, ikke en generell salgsliste.',
  alternates: { canonical: '/romjulssalg' },
  openGraph: { title: 'Romjulssalg', description: 'Tilbud i romjulen som passerer DealRadar Score.', url: '/romjulssalg', locale: 'nb_NO' },
}

export const revalidate = 300

export default async function RomjulPage() {
  const result = await getPublishedCatalog()
  return (
    <OfferListing
      eyebrow="SESONG"
      h1="Romjulssalg"
      intro="Romjulen er dagene mellom jul og nyttår, når mange butikker setter ned vintervarer. Her er tilbudene som ligger ute nå. Vi viser butikkens egen førpris, og lenken til butikken er en annonselenke."
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Romjulssalg', path: '/romjulssalg' }]}
      deals={result.deals.slice(0, 48)}
    />
  )
}
