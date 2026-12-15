import Link from 'next/link'
import { topicLandings } from '../../src/lib/landings'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <strong>DealRadar</strong>
        <p>Tilbud vurdert med prisdata. Affiliate-lenker er merket.</p>
      </div>
      <nav aria-label="Bunntekst">
        <Link href="/deals">Alle deals</Link>
        <Link href="/dagens-beste-tilbud">Dagens beste</Link>
        <Link href="/kategorier">Kategorier</Link>
        <Link href="/romjulssalg">Romjulssalg</Link>
        <Link href="/januarsalg">Januarsalg</Link>
        {topicLandings.map((landing) => <Link key={landing.slug} href={`/tilbud/${landing.slug}`}>{landing.h1}</Link>)}
        <Link href="/personvern">Personvern</Link>
        <Link href="/affiliate">Affiliate</Link>
      </nav>
    </footer>
  )
}
