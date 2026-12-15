import Link from 'next/link';
import { permanentRedirect } from 'next/navigation';
import DealStyles from '../deal-styles';
import { DealCard } from '../deal-card';
import { getAllPartnerDeals } from '../../../src/lib/all-partner-deals';
import { findPublishedDeal, merchantSlug, productPath } from '../../../src/lib/urls';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function LegacyDealRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ merchant: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const [{ merchant }, { id }] = await Promise.all([params, searchParams]);
  const result = await getAllPartnerDeals();
  const deal = findPublishedDeal(result.catalog, { legacySlug: merchant, id, merchant });
  if (deal) permanentRedirect(productPath(deal));

  const storeDeals = result.catalog.filter((item) => merchantSlug(item.merchant) === merchant).slice(0, 48);
  if (storeDeals.length === 0) permanentRedirect('/deals');

  return <><DealStyles /><main className="deals-page">
    <header className="deals-header"><Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link><div className="deals-nav"><Link href="/deals">Alle deals</Link><Link href="/kategorier">Kategorier</Link></div></header>
    <section className="deal-list-wrap"><div className="deal-list-head"><div><span className="section-kicker">{storeDeals[0].merchant}</span><h2>Deals fra denne butikken</h2></div></div>
      <div className="deal-grid">{storeDeals.map((item) => <DealCard deal={item} key={`${item.merchant}-${item.id}`} />)}</div>
    </section>
  </main></>;
}
