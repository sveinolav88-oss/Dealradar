import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteFooter } from '../../components/site-footer'
import { SiteHeader } from '../../components/site-header'
import { signupMessages } from '../../../src/lib/newsletter-copy'

export const metadata: Metadata = {
  title: 'Påmelding',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

const copy: Record<string, string> = {
  sent: signupMessages.confirm_sent,
  queued: signupMessages.confirm_queued,
  already: signupMessages.already_confirmed,
  invalid: signupMessages.invalid_email,
  consent: signupMessages.consent_required,
  unavailable: signupMessages.unavailable,
}

export default async function NewsletterThanks({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams
  const message = copy[status || ''] || signupMessages.unavailable
  const ok = status === 'sent' || status === 'queued' || status === 'already'
  return (
    <div className="status-page">
      <SiteHeader />
      <main className="status-card newsletter-status">
        <span className="section-kicker">UKENS BESTE DEALS</span>
        <h1>{ok ? 'Takk' : 'Vi kunne ikke melde deg på'}</h1>
        <p>{message}</p>
        <div className="status-actions">
          <Link href="/">Til forsiden</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
