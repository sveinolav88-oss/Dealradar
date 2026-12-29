import Link from 'next/link'
import { TRADEDOUBLER_SITE_ID } from '../src/lib/site'
import { SiteHeaderSlot } from './components/site-header-slot'

export default function NotFound() {
  return (
    <main className="status-page">
      <SiteHeaderSlot />
      <div className="status-card">
        <p>404</p>
        <h1>Siden finnes ikke</h1>
        <p>Lenken er feil, eller siden er flyttet. Gå til deals eller bla i kategoriene.</p>
        <div className="status-actions">
          <Link href="/deals">Se deals</Link>
          <Link href="/kategorier">Kategorier</Link>
          <Link href="/">Forsiden</Link>
        </div>
        <p className="tradedoubler-id">{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
      </div>
    </main>
  )
}
