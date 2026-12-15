import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { DealView } from '../../deal-view';
import { getPublishedCatalog } from '../../../../src/lib/published-catalog';
import { showsNumericScore } from '../../../../src/lib/score-copy';
import { findPublishedDeal, productPath } from '../../../../src/lib/urls';

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 });

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ merchant: string; product: string }> }): Promise<Metadata> {
  const { merchant, product } = await params;
  const result = await getPublishedCatalog();
  const deal = findPublishedDeal(result.catalog, { merchant, product });
  if (!deal) return { title: 'Deal ikke funnet | DealRadar' };

  const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
    ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
    : 0;
  const title = `${deal.name} – ${money.format(deal.currentPrice)}`;
  const scored = showsNumericScore(deal.scoreSource, deal.historyDays);
  const description = discount > 0
    ? scored
      ? `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}, ${discount} % under oppgitt førpris. DealRadar Score ${deal.score.score}/100.`
      : `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}, ${discount} % rabatt mot oppgitt førpris.`
    : scored
      ? `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}. DealRadar Score ${deal.score.score}/100.`
      : `${deal.name} hos ${deal.merchant}. Nå ${money.format(deal.currentPrice)}.`;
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
  const result = await getPublishedCatalog();
  const deal = findPublishedDeal(result.catalog, { merchant, product });
  if (!deal) notFound();

  const canonical = productPath(deal);
  if (canonical !== `/deals/${merchant}/${product}`) permanentRedirect(canonical);

  const related = result.catalog.filter((item) => item.id !== deal.id && item.category === deal.category).slice(0, 3);
  return <DealView deal={deal} related={related} />;
}
