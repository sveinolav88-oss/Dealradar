import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Kontakt',
  description: 'Kontakt DealRadar på hei@dealradar.no. DealRadar er et uavhengig norsk prosjekt.',
  alternates: { canonical: '/kontakt' },
  openGraph: {
    title: 'Kontakt DealRadar',
    description: 'Skriv til hei@dealradar.no om feil, spørsmål eller samarbeid.',
    url: '/kontakt',
    locale: 'nb_NO',
  },
}

export default function ContactPage() {
  return (
    <ContentPage>
      <h1>Kontakt</h1>
      <p>DealRadar er et uavhengig norsk prosjekt. Skriv til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a> hvis du ser en feil pris, lurer på hvordan siden virker, eller vil ta kontakt om samarbeid.</p>
      <p>Vi ber ikke om konto for å bruke siden. Ikke send passord eller betalingsinformasjon på e-post.</p>
      <p>Mer om prosjektet står på <Link href="/om-oss">Om oss</Link>. Slik annonselenkene virker, står på <Link href="/affiliate">Om annonselenker</Link>.</p>
    </ContentPage>
  )
}
