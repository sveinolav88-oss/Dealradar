import type { Metadata } from 'next'
import { getPublishedCatalog } from '../../../src/lib/published-catalog'
import { PREVIEW_UNSUBSCRIBE_TOKEN, renderDigest, selectDigestDeals } from '../../../src/lib/newsletter-mail'
import { resendConfigured } from '../../../src/lib/resend'
import { TRADEDOUBLER_SITE_ID } from '../../../src/lib/site'

export const metadata: Metadata = {
  title: 'Forhåndsvisning av ukens e-post',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function NewsletterPreview() {
  const catalog = await getPublishedCatalog()
  const deals = selectDigestDeals(catalog.deals.length > 0 ? catalog.deals : catalog.catalog)
  const rendered = renderDigest(deals, PREVIEW_UNSUBSCRIBE_TOKEN)

  return (
    <main style={{ minHeight: '100vh', background: '#07100e', color: '#eef8f4', padding: '32px 16px 64px', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <p style={{ color: '#7df5c5', fontSize: 13, fontWeight: 800, letterSpacing: '.14em', textTransform: 'uppercase', margin: 0 }}>Forhåndsvisning</p>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 48px)', lineHeight: 1.05, margin: '10px 0 12px' }}>Ukens beste deals</h1>
        <p style={{ margin: '0 0 8px', color: '#d5e6e0', fontSize: 18 }}>Emne: {rendered.subject}</p>
        <p style={{ margin: '0 0 20px', color: '#91a7a0', fontSize: 16 }}>
          {resendConfigured()
            ? 'E-postutsending er konfigurert. Denne siden sender ingenting.'
            : 'RESEND_API_KEY eller NEWSLETTER_FROM er ikke satt. Påmeldinger lagres likevel, og utsendingen venter.'}
          {' '}Lenkene under er en forhåndsvisning, ikke en ekte avmelding.
        </p>
        <div style={{ background: '#eef6f3', borderRadius: 20, padding: 16 }}>
          <div style={{ background: '#ffffff', borderRadius: 20, padding: '28px 22px', fontFamily: 'Arial, Helvetica, sans-serif' }} dangerouslySetInnerHTML={{ __html: rendered.inner }} />
        </div>
        <p style={{ margin: '28px 0 0', color: '#91a7a0', fontSize: 13 }}>{`Tradedoubler site ID: ${TRADEDOUBLER_SITE_ID}`}</p>
      </div>
    </main>
  )
}
