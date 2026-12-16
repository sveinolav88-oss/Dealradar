import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../../components/site-footer'
import { SiteHeader } from '../../components/site-header'
import { confirmSubscriber } from '../../../src/lib/newsletter-store'

export const metadata: Metadata = {
  title: 'Bekreft e-post',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function ConfirmNewsletter({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  const result = token ? await confirmSubscriber(token) : 'invalid'
  const title = result === 'confirmed' ? 'Du er med' : result === 'unavailable' ? 'Prøv igjen' : 'Lenken virket ikke'
  const message = result === 'confirmed'
    ? 'E-posten er bekreftet. Ukens beste deals kommer på torsdag.'
    : result === 'unavailable'
      ? 'Vi fikk ikke bekreftet adressen akkurat nå. Vent litt og trykk på lenken i e-posten på nytt.'
      : 'Lenken er ugyldig eller allerede brukt. Hvis du har bekreftet, er du påmeldt. Hvis ikke, kan du melde deg på igjen fra forsiden.'

  return (
    <div className="status-page">
      <SiteHeader />
      <main className="status-card newsletter-status">
        <span className="section-kicker">UKENS BESTE DEALS</span>
        <h1>{title}</h1>
        <p>{message}</p>
        <div className="status-actions">
          <Link href="/">Til forsiden</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
