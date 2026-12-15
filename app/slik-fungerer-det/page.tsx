import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Slik fungerer det',
  description: 'Slik vurderer DealRadar tilbud: Deal Score vises først når vi har prishistorikk. Før det er rabatten mot butikkens oppgitte førpris.',
  alternates: { canonical: '/slik-fungerer-det' },
  openGraph: {
    title: 'Slik fungerer DealRadar',
    description: 'Ærlig forklaring av Deal Score, prishistorikk og annonselenker.',
    url: '/slik-fungerer-det',
    locale: 'nb_NO',
  },
}

export default function MethodPage() {
  return (
    <ContentPage>
      <h1>Slik fungerer det</h1>
      <p>DealRadar leser produktfeeder fra butikker vi har avtale med via Partner-ads. En vare kommer med bare når den har en ekte annonselenke, er på lager, og prisen ser ut som et reelt avslag. Vi viser ikke eksempelvarer.</p>
      <h2>Deal Score</h2>
      <p>Scoren er et tall fra 0 til 100. Den vises bare når vi har sett prisen på minst tre ulike dager. Da kan vi sammenligne dagens pris med det produktet faktisk har kostet i våre observasjoner, ikke bare med tallet butikken kaller førpris.</p>
      <p>Jo mer historikk, jo mer vekt får den. En vare vi nettopp har sett, kan ikke få en score som om prisfallet er dokumentert over tid.</p>
      <h2>Når vi ikke har historikk</h2>
      <p>Nye varer merkes med «Ny». Da viser vi rabatten mot oppgitt førpris, for eksempel «−30 %». Det er butikkens eget tall. Vi bruker det som opplysning, men vi later ikke som om det er en dokumentert lavpris. Førpriser som er mange ganger høyere enn dagens pris, regnes som feil i feeden og tas ikke med.</p>
      <p>Forklaringen står én gang på listesidene, ikke som en advarsel på hvert kort.</p>
      <h2>Flere varianter og butikker</h2>
      <p>Størrelse og farge av samme vare i samme butikk samles på ett kort, merket «flere størrelser/farger». Står samme vare hos flere butikker, og vi kan kjenne den igjen på en gyldig strekkode og et navn som stemmer, viser vi kortet med lavest pris. Er vi usikre, lar vi kortene stå hver for seg.</p>
      <h2>Slik tjener vi penger</h2>
      <p>Knappen «Til butikken» er en annonselenke. Handler du etter å ha klikket, kan DealRadar få provisjon. Prisen er den samme. Vi merker lenken. Mer om det står på <Link href="/affiliate">Om annonselenker</Link>.</p>
      <h2>Hva vi ikke gjør</h2>
      <p>Vi finner ikke på eksempeldeals, og vi setter ikke et høyt tall på kortet bare for at siden skal se ferdig ut. Når vi ikke vet nok, står det «Ny».</p>
    </ContentPage>
  )
}
