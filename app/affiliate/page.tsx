import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Affiliate-merking',
  description: 'DealRadar bruker affiliate-lenker. Provisjon endrer ikke prisen du betaler, og den gjør ikke et tilbud godt i seg selv.',
  alternates: { canonical: '/affiliate' },
};

export default function Affiliate() {
  return <main style={{maxWidth:800,margin:'80px auto',padding:'0 24px',fontFamily:'Arial,sans-serif',lineHeight:1.7}}>
    <Link href="/">← Til DealRadar</Link>
    <h1>Affiliate-disclosure</h1>
    <p>DealRadar bruker affiliate-lenker til godkjente nettbutikker og partnerprogrammer.</p>
    <p>Hvis du klikker på en affiliate-lenke og handler hos partneren, kan DealRadar motta en provisjon. Det koster ikke ekstra for deg.</p>
    <h2>Vårt prinsipp</h2>
    <p>En provisjon skal ikke i seg selv gjøre en deal god. DealRadar skal vurdere tilbud basert på prisdata, historikk og andre relevante signaler. Affiliate-forhold skal være tydelig merket.</p>
    <h2>Status</h2>
    <p>Publiserte deals kommer fra godkjente Partner-ads-feeds. En deal vises bare når den har en ekte sporingslenke og passerer Deal Score.</p>
  </main>;
}
