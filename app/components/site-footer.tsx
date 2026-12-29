import Link from 'next/link'
import { campaignPath, campaigns } from '../../src/lib/campaigns'
import { topicLandings } from '../../src/lib/landings'
import { TRADEDOUBLER_SITE_ID } from '../../src/lib/site'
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
        {campaigns.map((campaign) => <Link key={campaign.slug} href={campaignPath(campaign)}>{campaign.navLabel}</Link>)}
        {topicLandings.map((landing) => <Link key={landing.slug} href={`/tilbud/${landing.slug}`}>{landing.h1}</Link>)}
        <Link href="/slik-fungerer-det">Slik fungerer det</Link>
        <Link href="/om-oss">Om oss</Link>
        <Link href="/kontakt">Kontakt</Link>
        <Link href="/personvern">Personvern</Link>
        <Link href="/informasjonskapsler">Informasjonskapsler</Link>
        <Link href="/affiliate">Om annonselenker</Link>
      </nav>
      <p className="tradedoubler-id">{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
    </footer>
  )
}
