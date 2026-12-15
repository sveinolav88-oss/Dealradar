import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Om oss',
  description: 'DealRadar er et uavhengig norsk prosjekt som viser tilbud fra nettbutikker og tjener penger på merkede annonselenker.',
  alternates: { canonical: '/om-oss' },
  openGraph: {
    title: 'Om DealRadar',
    description: 'Hva DealRadar er, hvordan tilbudene velges, og hvordan siden tjener penger.',
    url: '/om-oss',
    locale: 'nb_NO',
  },
}

export default function AboutPage() {
  return (
    <ContentPage>
      <h1>Om DealRadar</h1>
      <p>DealRadar er et uavhengig norsk prosjekt. Vi viser tilbud fra nettbutikker vi følger, og prøver å gjøre det tydelig når en førpris ikke er nok til å kalle noe en god deal.</p>
      <h2>Slik velger vi deals</h2>
      <p>Prisene kommer fra produktfeeder hos partnere vi har avtale med. En vare publiseres bare når den har en ekte annonselenke og er på lager. Størrelse og farge av samme vare i samme butikk samles på ett kort. Står samme vare hos flere butikker, og vi kan kjenne den igjen på strekkode og navn, viser vi den laveste prisen.</p>
      <p>Deal Score, et tall fra 0 til 100, vises bare når vi har sett prisen på minst tre dager. Før det merkes kortet med «Ny», og rabatten er mot butikkens oppgitte førpris. Les mer på siden <Link href="/slik-fungerer-det">Slik fungerer det</Link>.</p>
      <h2>Slik tjener vi penger</h2>
      <p>DealRadar har ingen abonnement og tar ikke betalt av deg. Inntekten kommer fra annonselenker via Partner-ads. Hvis du handler etter å ha klikket «Til butikken», kan vi få provisjon. Prisen er den samme som om du gikk direkte til butikken. Lenkene er merket som annonselenke. Mer om det står på <Link href="/affiliate">Om annonselenker</Link>.</p>
      <h2>Kontakt</h2>
      <p>Spørsmål, feil priser og samarbeid: <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>. Du kan også bruke <Link href="/kontakt">kontaktsiden</Link>.</p>
    </ContentPage>
  )
}
