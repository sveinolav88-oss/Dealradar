'use client'

import Link from 'next/link'
import { TRADEDOUBLER_SITE_ID } from '../src/lib/site'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  console.error('DealRadar global error', error.digest ?? error.name)
  return (
    <html lang="nb">
      <body style={{ margin: 0, fontFamily: 'Arial, sans-serif', background: '#f7f9fc', color: '#0b1420' }}>
        <main style={{ maxWidth: 640, margin: '12vh auto', padding: '0 24px' }}>
          <p style={{ letterSpacing: '0.08em', fontSize: 12, fontWeight: 700 }}>500</p>
          <h1 style={{ fontSize: 40, lineHeight: 1.1 }}>Noe gikk galt</h1>
          <p>DealRadar fikk ikke lastet siden. Prøv igjen, eller gå til deals og kategorier.</p>
          <p style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => reset()}>Prøv igjen</button>
            <Link href="/deals">Se deals</Link>
            <Link href="/kategorier">Kategorier</Link>
          </p>
          <p>{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
        </main>
      </body>
    </html>
  )
}
