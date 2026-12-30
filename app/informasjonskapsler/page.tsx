import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Informasjonskapsler (cookies)',
  description: 'Slik bruker DealRadar informasjonskapsler, lokal lagring, Vercel Web Analytics og annonselenker fra Partner-ads, Daisycon og Awin.',
  alternates: { canonical: '/informasjonskapsler' },
  openGraph: {
    title: 'Informasjonskapsler (cookies)',
    description: 'Hva DealRadar lagrer i nettleseren, og hva partnerne kan sette etter at du klikker deg videre.',
    url: '/informasjonskapsler',
    locale: 'nb_NO',
  },
}

export default function CookiePolicyPage() {
  return (
    <ContentPage>
      <h1>Informasjonskapsler (cookies)</h1>
      <p>Denne siden forklarer hvordan DealRadar bruker informasjonskapsler og lignende lagring i nettleseren. Den beskriver det nettstedet faktisk gjør. Mer om personopplysninger står på <Link href="/personvern">Personvern</Link>.</p>
      <h2>Hva DealRadar selv lagrer</h2>
      <p>DealRadar setter ikke egne sporingskapsler. Nettstedet bruker heller ikke localStorage eller sessionStorage. Du trenger ikke et cookie-banner for å se deals, fordi vi ikke legger igjen slike spor i nettleseren din.</p>
      <p>Du trenger ikke konto. Melder du deg på Ukens beste deals, lagrer vi e-postadressen på serveren etter at du har samtykket. Det skjer uten informasjonskapsel.</p>
      <h2>Analyse</h2>
      <p>DealRadar bruker Vercel Web Analytics for å se samlet trafikk på nettstedet. Verktøyet er satt opp uten reklameinformasjonskapsler. Vercel oppgir at Web Analytics ikke bruker tredjeparts informasjonskapsler, og at besøk skilles med en hash laget fra forespørselen. Tallene brukes samlet, og de brukes ikke til å følge deg på tvers av andre nettsteder.</p>
      <h2>Klikk til butikken</h2>
      <p>Når du trykker «Til butikken», går klikket først via DealRadar og deretter til partnerens sporingslenke. Vi kan lagre tidspunkt, butikk, produkt-id, partnerens uid og henvisende side, slik at trafikken kan dokumenteres overfor affiliate-nettverk. Vi lagrer ikke navn eller e-post for dette klikket, og vi setter ingen informasjonskapsel for det.</p>
      <h2>Annonselenker og partnere</h2>
      <p>Publiserte deals kommer fra partnerfeeder hos Partner-ads, Daisycon og Awin. Lenkene er merket som annonselenker. Når du forlater DealRadar, kan Partner-ads, Daisycon, Awin eller nettbutikken sette egne informasjonskapsler for å registrere klikk og kjøp. Det skjer på deres sider, etter deres egne regler. DealRadar styrer ikke de kapslene.</p>
      <p>Tradedoubler brukes ikke som sporingsnettverk på DealRadar i dag. Skulle et slikt nettverk bli tatt i bruk senere, vil klikket fortsatt gå via DealRadar før du sendes videre, og partneren kan da sette egne kapsler etter at du har forlatt siden.</p>
      <p>Provisjon endrer ikke prisen du betaler. Mer om merkingen står på <Link href="/affiliate">Om annonselenker</Link>.</p>
      <h2>Slik styrer du informasjonskapsler</h2>
      <p>Du kan slette eller blokkere informasjonskapsler i nettleseren. Da kan innlogging eller handlekurv hos en nettbutikk slutte å virke som før. DealRadar selv trenger ingen informasjonskapsler for å vise tilbudene.</p>
      <h2>Kontakt</h2>
      <p>Spørsmål kan sendes til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>. Se også <Link href="/kontakt">kontaktsiden</Link> og <Link href="/om-oss">Om oss</Link>.</p>
    </ContentPage>
  )
}
