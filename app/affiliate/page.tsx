import type { Metadata } from 'next'
import Link from 'next/link'
import { ContentPage } from '../components/content-page'

export const metadata: Metadata = {
  title: 'Om annonselenker',
  description: 'DealRadar bruker annonselenker. Provisjon endrer ikke prisen du betaler, og den gjør ikke et tilbud godt i seg selv.',
  alternates: { canonical: '/affiliate' },
}

export default function Affiliate() {
  return (
    <ContentPage>
      <h1>Om annonselenker</h1>
      <p>DealRadar bruker annonselenker, også kalt affiliate-lenker, til nettbutikker vi har avtale med.</p>
      <p>Hvis du klikker på «Til butikken» og handler, kan DealRadar få provisjon. Det koster ikke ekstra for deg. Lenken er merket med «Annonselenke».</p>
      <h2>Vårt prinsipp</h2>
      <p>Provisjon gjør ikke en deal god. Vi vurderer tilbud ut fra pris og, når vi har den, egen prishistorikk. Uten nok historikk viser vi ikke et score-tall, bare rabatten mot butikkens oppgitte førpris.</p>
      <h2>Hva som publiseres</h2>
      <p>Publiserte deals kommer fra partnerfeeder. En vare vises bare når den har en ekte sporingslenke og passerer terskelen vår. Mer om prosjektet står på <Link href="/om-oss">Om oss</Link>.</p>
    </ContentPage>
  )
}
