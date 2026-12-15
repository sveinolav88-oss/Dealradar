import type { Metadata } from 'next'
import { OfferListing } from '../components/offer-listing'
import { getPublishedCatalog } from '../../src/lib/published-catalog'
import { selectWeeklyDeals } from '../../src/lib/weekly'

export const metadata: Metadata = {
  title: 'Ukens beste deals',
  description: 'De sterkeste tilbudene DealRadar har sett den siste uken. Del siden hvis du vil sende listen videre.',
  alternates: { canonical: '/ukens-beste' },
  openGraph: {
    title: 'Ukens beste deals',
    description: 'Tilbudene som har falt i pris den siste uken, eller de sterkeste akkurat nå når historikken er tynn.',
    url: '/ukens-beste',
    locale: 'nb_NO',
  },
}

export const revalidate = 300

export default async function WeeklyPage() {
  const result = await getPublishedCatalog()
  const weekly = selectWeeklyDeals(result.catalog)
  const intro = weekly.basis === 'week'
    ? 'Dette er tilbud der dagens pris er lavere enn det vi registrerte før de siste sju dagene, pluss nye varer med tydelig rabatt mot oppgitt førpris. Listen kan deles videre.'
    : 'Vi har ikke nok prishistorikk til å si hva som falt denne uken. Her er de sterkeste tilbudene akkurat nå, i samme rekkefølge som på deals-siden. Når observasjonene fyller en uke, blir listen mer presis.'
  return (
    <OfferListing
      eyebrow="SISTE 7 DAGER"
      h1="Ukens beste"
      intro={intro}
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Ukens beste', path: '/ukens-beste' }]}
      deals={weekly.deals}
      empty="Ingen tilbud å vise denne uken."
    />
  )
}
