import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getAllPartnerDeals } from '../../src/lib/all-partner-deals'

export const metadata: Metadata = {
  title: 'Dagens beste tilbud',
  description: 'De ti høyest rangerte tilbudene på DealRadar i dag, sortert etter Deal Score.',
  alternates: { canonical: '/dagens-beste-tilbud' },
  openGraph: {
    title: 'Dagens beste tilbud',
    description: 'De ti høyest rangerte tilbudene på DealRadar i dag.',
    url: '/dagens-beste-tilbud',
    locale: 'nb_NO',
  },
}

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export default async function BestTodayPage() {
  const result = await getAllPartnerDeals()
  const deals = result.catalog.slice(0, 10)
  return (
    <OfferListing
      eyebrow="I DAG"
      h1="Dagens beste tilbud"
      intro="Dette er de ti høyest rangerte tilbudene på DealRadar akkurat nå, etter Deal Score og hvor stort prisfallet er mot butikkens oppgitte førpris. Listen følger feedene og kan endre seg i løpet av dagen. Vi tar bare med produkter som har en ekte affiliate-lenke."
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Dagens beste tilbud', path: '/dagens-beste-tilbud' }]}
      deals={deals}
    />
  )
}
