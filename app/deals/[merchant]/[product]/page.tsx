import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { DealView } from '../../deal-view';
import { getAllPartnerDeals } from '../../../../src/lib/all-partner-deals';
import { findPublishedDeal, productPath } from '../../../../src/lib/urls';

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 });

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function generateMetadata({ params }: { params: Promise<{ merchant: string; product: string }> }): Promise<Metadata> {
  const { merchant, product } = await params;
  const result = await getAllPartnerDeals();
  const deal = findPublishedDeal(result.catalog, { merchant, product });
  if (!deal) return { title: 'Deal ikke funnet | DealRadar' };

  const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
    ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
    : 0;
  const title = `${deal.name} – ${money.format(deal.currentPrice)}`;
  const description = discount > 0
    ? `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}, ${discount}% under oppgitt referansepris. DealRadar Score ${deal.score.score}/100.`
    : `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}. DealRadar Score ${deal.score.score}/100.`;
  const canonical = productPath(deal);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      images: deal.imageUrl ? [{ url: deal.imageUrl, alt: deal.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ merchant: string; product: string }> }) {
  const { merchant, product } = await params;
  const result = await getAllPartnerDeals();
  const deal = findPublishedDeal(result.catalog, { merchant, product });
  if (!deal) notFound();

  const canonical = productPath(deal);
  if (canonical !== `/deals/${merchant}/${product}`) permanentRedirect(canonical);

  const related = result.catalog.filter((item) => item.id !== deal.id && item.category === deal.category).slice(0, 3);
  return <DealView deal={deal} related={related} />;
}
