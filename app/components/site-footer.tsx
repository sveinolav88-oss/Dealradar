import Link from 'next/link'
import { topicLandings } from '../../src/lib/landings'
import { NewsletterSignup } from './newsletter-signup'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <NewsletterSignup variant="footer" />
      <div>
        <strong>DealRadar</strong>
        <p>Et uavhengig norsk prosjekt. Tilbud vurdert med prisdata. Annonselenker er merket.</p>
      </div>
      <nav aria-label="Bunntekst">
        <Link href="/deals">Alle deals</Link>
        <Link href="/dagens-beste-tilbud">Dagens beste</Link>
        <Link href="/ukens-beste">Ukens beste</Link>
        <Link href="/kategorier">Kategorier</Link>
        <Link href="/butikker">Butikker</Link>
        <Link href="/romjulssalg">Romjulssalg</Link>
        <Link href="/januarsalg">Januarsalg</Link>
        <Link href="/black-friday">Black Friday</Link>
        {topicLandings.map((landing) => <Link key={landing.slug} href={`/tilbud/${landing.slug}`}>{landing.h1}</Link>)}
        <Link href="/slik-fungerer-det">Slik fungerer det</Link>
        <Link href="/om-oss">Om oss</Link>
        <Link href="/kontakt">Kontakt</Link>
        <Link href="/personvern">Personvern</Link>
        <Link href="/affiliate">Om annonselenker</Link>
      </nav>
    </footer>
  )
}
