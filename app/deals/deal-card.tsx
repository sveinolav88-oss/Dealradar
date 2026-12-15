import Image from 'next/image';
import Link from 'next/link';
import { productPath } from '../../src/lib/urls';

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 });

export type DealCardDeal = {
  id: string;
  name: string;
  merchant: string;
  category: string;
  imageUrl?: string;
  currentPrice: number;
  referencePrice?: number | null;
  score: { score: number; label: string; reasons: string[] };
  variantCount?: number;
};

export function DealCard({ deal }: { deal: DealCardDeal }) {
  const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
    ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
    : 0;
  return (
    <Link className="deal-card" href={productPath(deal)}>
      <div className={deal.imageUrl?.startsWith('https://') ? 'deal-art has-image' : 'deal-art'}>
        {deal.imageUrl?.startsWith('https://') ? <Image src={deal.imageUrl} alt={deal.name} fill sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 280px" style={{ objectFit: 'contain' }} /> : <b>◉</b>}
        <span>{deal.category}</span>
      </div>
      <div className="deal-body">
        <div className="deal-meta"><span>{deal.merchant}</span><strong>{deal.score.score}/100</strong></div>
        <h3>{deal.name}</h3>
        <div className="deal-price"><b>{money.format(deal.currentPrice)}</b>{deal.referencePrice ? <del>{money.format(deal.referencePrice)}</del> : null}{discount > 0 ? <mark>−{discount}%</mark> : null}</div>
        <div className="deal-reasons">{deal.score.reasons.slice(0, 2).map((reason) => <span key={reason}>✓ {reason}</span>)}</div>
        <div className="deal-footer"><span>{deal.variantCount && deal.variantCount > 1 ? 'flere størrelser' : deal.score.label}</span><span>Se deal →</span></div>
      </div>
    </Link>
  );
}
