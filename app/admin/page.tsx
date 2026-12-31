import Link from 'next/link'
import { loadClickSummary } from '@/src/lib/clicks'
import { databaseConfigured } from '@/src/lib/db'
import { getPublishedCatalog } from '@/src/lib/published-catalog'
import { TRADEDOUBLER_SITE_ID } from '@/src/lib/site'

export const metadata = {
  title: 'Control Center | DealRadar',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const [result, clicks] = await Promise.all([getPublishedCatalog(), loadClickSummary()])
  const publishable = result.publishableCount
  const parsed = result.successfulFeeds.reduce((sum, feed) => sum + feed.products, 0)

  return (
    <main style={{ minHeight: '100vh', background: '#07100e', color: '#eef8f4', padding: '48px 24px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 28 }}>
          <div style={{ color: '#7df5c5', fontSize: 13, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase' }}>DealRadar</div>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 58px)', lineHeight: .98, margin: '10px 0 12px', letterSpacing: '-.04em' }}>Control Center</h1>
          <p style={{ margin: '0 0 12px', color: '#91a7a0', maxWidth: 720 }}>Kataloget er et øyeblikksbilde av partnerfeedene, oppdatert når siden bygges og av den daglige cron-jobben. Siden krever ADMIN_PASSWORD.</p>
          <p style={{ margin: 0 }}><Link href="/admin/nyhetsbrev" style={{ color: '#7df5c5', fontWeight: 700 }}>Forhåndsvis ukens e-post</Link></p>
        </div>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 12, marginBottom: 28 }}>
          <Card label="Feeds oppe" value={`${result.successfulFeeds.length}/${result.partnerCount}`} />
          <Card label="Produkter lest" value={parsed} />
          <Card label="Publiserbare" value={publishable} />
          <Card label="Vises på /deals" value={result.deals.length} />
          <Card label="Prishistorikk" value={result.priceHistory === 'database' ? 'database' : 'av'} />
          <Card label="Klikk 30d" value={clicks ? clicks.total : '—'} />
        </section>

        <section style={{ overflowX: 'auto', border: '1px solid #1d3630', borderRadius: 18, marginBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ color: '#809891', textAlign: 'left' }}>
                <th style={{ padding: 14 }}>Butikk</th>
                <th style={{ padding: 14 }}>Produkter</th>
                <th style={{ padding: 14 }}>Publiserbare</th>
                <th style={{ padding: 14 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {(result.feedStatus && result.feedStatus.length > 0 ? result.feedStatus : result.successfulFeeds.map((feed) => ({ ...feed, status: 'complete' as const, seen: feed.products, rejections: null }))).map((feed) => (
                <tr key={feed.merchant} style={{ borderTop: '1px solid #142a24' }}>
                  <td style={{ padding: 14 }}>{feed.merchant}</td>
                  <td style={{ padding: 14 }}>{feed.products}{feed.seen && feed.seen !== feed.products ? ` / ${feed.seen}` : ''}</td>
                  <td style={{ padding: 14 }}>{feed.publishable}</td>
                  <td style={{ padding: 14, color: feed.status === 'complete' ? '#7df5c5' : '#ffb4a8' }}>{feed.status}{'error' in feed && feed.error ? `: ${feed.error}` : ''}</td>
                </tr>
              ))}
              {(!result.feedStatus || result.feedStatus.length === 0) && result.errors.map((error) => (
                <tr key={error.merchant} style={{ borderTop: '1px solid #142a24' }}>
                  <td style={{ padding: 14 }}>{error.merchant}</td>
                  <td colSpan={3} style={{ padding: 14, color: '#ffb4a8' }}>{error.error}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 16, marginTop: 20 }}>
          <Panel title="Klikk siste 30 dager" items={clicks ? clicks.rows.map((row) => [row.merchant, String(row.clicks)] as [string, string]) : [['Database', databaseConfigured() ? 'tabell utilgjengelig' : 'DATABASE_URL er ikke satt']]} />
          <Panel title="Publiseringsregler" items={[
            ['Minimum score', '65 / 100, eller 25 % førpris-rabatt'],
            ['Lagerstatus', 'Må være på lager'],
            ['Affiliate URL', 'Må være gyldig HTTPS'],
            ['Uten historikk', 'Minst 25 % mot gyldig førpris'],
          ]} />
        </section>
        <p style={{ margin: '28px 0 0', color: '#91a7a0', fontSize: 13 }}>{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
      </div>
    </main>
  )
}

function Card({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{ border: '1px solid #1d3630', background: 'linear-gradient(145deg,#0d1b17,#09130f)', borderRadius: 18, padding: 20 }}>
      <div style={{ color: '#809891', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.08em' }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, marginTop: 8 }}>{value}</div>
    </div>
  )
}

function Panel({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <section style={{ border: '1px solid #1d3630', background: '#0b1714', borderRadius: 20, padding: 22 }}>
      <h2 style={{ margin: '0 0 18px', fontSize: 19 }}>{title}</h2>
      <div style={{ display: 'grid', gap: 12 }}>
        {items.map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 18, paddingBottom: 12, borderBottom: '1px solid #142a24' }}>
            <span style={{ color: '#718981', fontSize: 13 }}>{label}</span>
            <span style={{ color: '#d9eee7', fontSize: 13, textAlign: 'right' }}>{value}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
