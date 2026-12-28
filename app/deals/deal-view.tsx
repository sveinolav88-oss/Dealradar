import Image from 'next/image';
import Link from 'next/link';
import DealStyles from './deal-styles';
import { Breadcrumbs } from '../components/breadcrumbs';
import { NewsletterSignup } from '../components/newsletter-signup';
import { SiteFooter } from '../components/site-footer';
import { SiteHeaderSlot } from '../components/site-header-slot';
import { outboundHref } from '../../src/lib/outbound';
import { publicReasons, scoreLabelNb, showsNumericScore } from '../../src/lib/score-copy';
import { absoluteUrl } from '../../src/lib/site';
import { categoryPath, productPath } from '../../src/lib/urls';

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 });

type DealViewDeal = {
  id: string;
  name: string;
  merchant: string;
  category: string;
  imageUrl?: string;
  currentPrice: number;
  referencePrice?: number | null;
  inStock?: boolean;
  affiliateUrl?: string | null;
  scoreSource?: 'history' | 'feed';
  historyDays?: number | null;
  score: { score: number; label: string; reasons: string[] };
  variantCount?: number;
  shopCount?: number;
};

export function DealView({ deal, related }: { deal: DealViewDeal; related: DealViewDeal[] }) {
  const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
    ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
    : 0;
  const score = deal.score.score;
  const scored = showsNumericScore(deal.scoreSource, deal.historyDays);
  const reasons = publicReasons(deal.score.reasons);
  const canonicalPath = productPath(deal);
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: deal.name,
    category: deal.category,
    image: deal.imageUrl ? [deal.imageUrl] : undefined,
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(canonicalPath),
      priceCurrency: 'NOK',
      price: deal.currentPrice,
      availability: deal.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: deal.merchant },
    },
  };
  return <><DealStyles /><main className="detail-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }} />
    <SiteHeaderSlot />
    <div className="detail-wrap">
      <div className={deal.imageUrl?.startsWith('https://') ? 'detail-art has-image' : 'detail-art'}>
        {deal.imageUrl?.startsWith('https://') ? <Image src={deal.imageUrl} alt={deal.name} fill unoptimized sizes="(max-width: 900px) 92vw, 480px" style={{ objectFit: 'contain' }} /> : <b>◉</b>}
        <span>{deal.category}</span>
      </div>
      <article className="detail-content">
        <Link href="/deals" className="back-link">← Alle deals</Link>
        <Breadcrumbs items={[{ name: 'DealRadar', path: '/' }, { name: 'Deals', path: '/deals' }, { name: deal.category, path: categoryPath(deal.category) }, { name: deal.name, path: canonicalPath }]} />
        <div className="live-detail-badges"><span className="live-badge">LIVE DEAL</span><span className="merchant-badge">{deal.merchant}</span></div>
        <p className="detail-brand">{deal.merchant}</p>
        <h1>{deal.name}</h1>
        <p className="detail-description">Vi har funnet dette produktet i en aktiv partnerfeed. DealRadar vurderer prisen ut fra tilgjengelig prisinformasjon og publiserer bare produkter som passerer terskelen vår.</p>
        <div className="score-panel">
          {scored ? <div><span>DEALRADAR SCORE</span><strong>{score}<em>/100</em></strong><b>{scoreLabelNb(deal.score.label)}</b></div> : <div><span>UTEN PRISHISTORIKK</span><strong>Ny</strong><b>Rabatt mot oppgitt førpris</b></div>}
          <div className="score-bars">
            <label><span>Rabatt mot oppgitt førpris</span><i><u style={{ width: `${Math.min(100, Math.max(0, discount * 2))}%` }} /></i></label>
            {scored ? <label><span>Samlet vurdering</span><i><u style={{ width: `${Math.min(100, Math.max(0, score))}%` }} /></i></label> : null}
            <label><span>Tilgjengelighet</span><i><u style={{ width: deal.inStock ? '100%' : '0%' }} /></i></label>
          </div>
        </div>
        <div className="price-summary">
          <div><small>Nå</small><strong>{money.format(deal.currentPrice)}</strong></div>
          {deal.referencePrice ? <div><small>Oppgitt referanse</small><del>{money.format(deal.referencePrice)}</del></div> : null}
          {discount > 0 ? <mark>−{discount}%</mark> : null}
        </div>
        <div className="why-good">
          <h2>{scored ? `Hvorfor får den ${score}/100?` : 'Hva vet vi om prisen?'}</h2>
          <p>✓ {scored ? 'Scoren bruker priser vi selv har lagret over minst tre dager.' : 'Vi viser ikke et tall før vi har sett prisen på minst tre dager. Prosenten under er rabatt mot butikkens oppgitte førpris.'}</p>
          {reasons.map((reason) => <p key={reason}>✓ {reason}</p>)}
          {(deal.variantCount ?? 0) > 1 ? <p>✓ Flere størrelser eller farger er samlet på dette kortet.</p> : null}
          {(deal.shopCount ?? 0) > 1 ? <p>✓ Dette er laveste pris vi fant hos {deal.shopCount} butikker.</p> : null}
          <p>✓ {deal.inStock ? 'Produktet er registrert som tilgjengelig.' : 'Produktet er ikke registrert som tilgjengelig.'}</p>
        </div>
        <div className="purchase-box">
          <div><span className="section-kicker">AKTIV PARTNER</span><strong>{deal.merchant}</strong><small>Prisen kan endres hos butikken. Sjekk alltid pris og lagerstatus før kjøp.</small></div>
          {deal.affiliateUrl ? <a className="buy-cta" href={outboundHref({ affiliateUrl: deal.affiliateUrl, merchant: deal.merchant, productId: deal.id })} target="_blank" rel="sponsored nofollow noopener">Til butikken <small>Annonselenke</small></a> : null}
        </div>
        <div className="affiliate-note"><strong>Annonselenke</strong><span>DealRadar kan få provisjon hvis du handler via denne lenken. Det koster ikke ekstra for deg.</span></div>
      </article>
    </div>
    {related.length > 0 && <section className="related-deals"><div><span className="section-kicker">FLERE FRA SAMME KATEGORI</span><h2>Andre deals du kanskje liker</h2></div><div className="related-grid">{related.map((item) => <Link href={productPath(item)} key={`${item.merchant}-${item.id}`}><span>{item.merchant}</span><strong>{item.name}</strong><b>{money.format(item.currentPrice)}</b><em>{showsNumericScore(item.scoreSource, item.historyDays) ? `${item.score.score}/100` : 'Ny'} →</em></Link>)}</div></section>}
    <NewsletterSignup />
  </main>
  <SiteFooter /></>;
}
