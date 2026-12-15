import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Personvern',
  description: 'Slik behandler DealRadar klikk, analyse og affiliate-lenker. Vi ber ikke om konto for å bruke siden.',
  alternates: { canonical: '/personvern' },
};

export default function Personvern() {
  return <main style={{maxWidth:800,margin:'80px auto',padding:'0 24px',fontFamily:'Arial,sans-serif',lineHeight:1.7}}>
    <Link href="/">← Til DealRadar</Link>
    <h1>Personvern</h1>
    <p>DealRadar viser deals fra godkjente partnerprogrammer. Vi ber ikke om konto, navn eller e-post for å bruke siden.</p>
    <h2>Affiliate-lenker</h2>
    <p>Lenker til butikkene er affiliate-lenker. Klikk og kjøp kan spores av partnernettverket slik at DealRadar kan motta provisjon. Dette påvirker ikke prisen du betaler.</p>
    <h2>Analyse</h2>
    <p>DealRadar bruker Vercel Web Analytics for å se samlet trafikk på nettstedet. Verktøyet er satt opp uten reklameinformasjonskapsler.</p>
    <h2>Affiliate-klikk</h2>
    <p>Når du går videre til en butikk, går klikket først via DealRadar og deretter til partnerens sporingslenke. Vi kan lagre tidspunkt, butikk, produkt-id, partnerens uid og referer, slik at trafikken kan dokumenteres overfor affiliate-nettverk. Vi lagrer ikke navn eller e-post for dette. Partneren kan sette egne informasjonskapsler etter at du har forlatt DealRadar.</p>
    <h2>Informasjonskapsler</h2>
    <p>Selve nettstedet bruker ikke egne sporingskapsler. Affiliate-partnere kan gjøre det etter at du klikker deg videre.</p>
    <h2>Kontakt</h2>
    <p>Spørsmål om personvern kan sendes til <a href="mailto:hei@dealradar.no">hei@dealradar.no</a>.</p>
  </main>;
}
