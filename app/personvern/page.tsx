import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Personvern',
  description: 'Slik behandler DealRadar klikk, analyse og annonselenker. Vi ber ikke om konto for å bruke siden.',
  alternates: { canonical: '/personvern' },
}

export default function Personvern() {
  return (
    <ContentPage>
      <h1>Personvern</h1>
      <p>DealRadar viser deals fra partnerbutikker. Vi ber ikke om konto, navn eller e-post for å bruke siden.</p>
      <h2>Annonselenker</h2>
      <p>Lenker til butikkene er annonselenker. Klikk og kjøp kan spores av partnernettverket slik at DealRadar kan motta provisjon. Dette påvirker ikke prisen du betaler.</p>
      <h2>Analyse</h2>
      <p>DealRadar bruker Vercel Web Analytics for å se samlet trafikk på nettstedet. Verktøyet er satt opp uten reklameinformasjonskapsler.</p>
      <h2>Klikk til butikken</h2>
      <p>Når du går videre til en butikk, går klikket først via DealRadar og deretter til partnerens sporingslenke. Vi kan lagre tidspunkt, butikk, produkt-id, partnerens uid og referer, slik at trafikken kan dokumenteres overfor affiliate-nettverk. Vi lagrer ikke navn eller e-post for dette. Partneren kan sette egne informasjonskapsler etter at du har forlatt DealRadar.</p>
      <h2>Informasjonskapsler</h2>
      <p>Selve nettstedet bruker ikke egne sporingskapsler. Partnere kan gjøre det etter at du klikker deg videre.</p>
      <h2>Kontakt</h2>
      <p>Spørsmål om personvern kan sendes til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>. Se også <Link href="/kontakt">kontaktsiden</Link>.</p>
    </ContentPage>
  )
}
