import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Personvern',
  description: 'Slik behandler DealRadar klikk, analyse, annonselenker og e-postlisten Ukens beste deals.',
  alternates: { canonical: '/personvern' },
}

export default function Personvern() {
  return (
    <ContentPage>
      <h1>Personvern</h1>
      <p>DealRadar viser deals fra partnerbutikker. Du trenger ikke konto for å bruke siden. E-post ber vi bare om hvis du selv melder deg på Ukens beste deals.</p>
      <h2>Ukens beste deals</h2>
      <p>Påmeldingen er frivillig. Vi sender ikke e-posten før du har trykket på lenken i bekreftelsesmeldingen. Du kan melde deg av med lenken i hver e-post, uten å logge inn.</p>
      <p>Når du melder deg på, lagrer vi e-postadressen, status (venter på bekreftelse, bekreftet eller avmeldt), tidspunkt for påmelding, samtykke, bekreftelse og avmelding, teksten og versjonen av samtykket du sa ja til, og tilfeldige koder som bare brukes i bekreftelses- og avmeldingslenken.</p>
      <p>Etter avmelding beholder vi e-postadressen med status avmeldt, slik at vi ikke sender på nytt. Vil du at vi sletter den, skriv til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>. Vi bruker Resend til å sende e-posten. Vi selger ikke adressen.</p>
      <h2>Annonselenker</h2>
      <p>Lenker til butikkene er annonselenker. Klikk og kjøp kan spores av partnernettverket slik at DealRadar kan motta provisjon. Dette påvirker ikke prisen du betaler.</p>
      <h2>Analyse</h2>
      <p>DealRadar bruker Vercel Web Analytics for å se samlet trafikk på nettstedet. Verktøyet er satt opp uten reklameinformasjonskapsler.</p>
      <h2>Klikk til butikken</h2>
      <p>Når du går videre til en butikk, går klikket først via DealRadar og deretter til partnerens sporingslenke. Vi kan lagre tidspunkt, butikk, produkt-id, partnerens uid og referer, slik at trafikken kan dokumenteres overfor affiliate-nettverk. Vi lagrer ikke navn eller e-post for dette. Partneren kan sette egne informasjonskapsler etter at du har forlatt DealRadar.</p>
      <h2>Informasjonskapsler</h2>
      <p>Selve nettstedet bruker ikke egne sporingskapsler, og det lagrer heller ikke noe i localStorage eller sessionStorage. Vercel Web Analytics er satt opp uten reklameinformasjonskapsler. Partnere kan sette egne kapsler etter at du klikker deg videre via Partner-ads, Daisycon eller Awin. Mer om dette står på siden <Link href="/informasjonskapsler">Informasjonskapsler (cookies)</Link>.</p>
      <h2>Kontakt</h2>
      <p>Spørsmål om personvern kan sendes til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>. Se også <Link href="/kontakt">kontaktsiden</Link>.</p>
    </ContentPage>
  )
}
