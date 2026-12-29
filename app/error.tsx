'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { TRADEDOUBLER_SITE_ID } from '../src/lib/site'
import { SiteHeader } from './components/site-header'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('DealRadar page error', error.digest ?? error.name)
  }, [error])

  return (
    <main className="status-page">
      <SiteHeader />
      <div className="status-card">
        <p>500</p>
        <h1>Noe gikk galt</h1>
        <p>Vi fikk ikke lastet siden. Prøv igjen, eller gå videre til deals og kategorier.</p>
        <div className="status-actions">
          <button type="button" onClick={() => reset()}>Prøv igjen</button>
          <Link href="/deals">Se deals</Link>
          <Link href="/kategorier">Kategorier</Link>
        </div>
        <p className="tradedoubler-id">{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
      </div>
    </main>
  )
}
