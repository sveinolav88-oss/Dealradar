import { permanentRedirect } from 'next/navigation';
import DealStyles from '../deal-styles';
import { DealCard } from '../deal-card';
import { NewsletterSignup } from '../../components/newsletter-signup';
import { SiteFooter } from '../../components/site-footer';
import { SiteHeaderSlot } from '../../components/site-header-slot';
import { getPublishedCatalog } from '../../../src/lib/published-catalog';
import { findPublishedDeal, merchantSlug, productPath } from '../../../src/lib/urls';

export const revalidate = 300;

export default async function LegacyDealRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ merchant: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const [{ merchant }, { id }] = await Promise.all([params, searchParams]);
  const result = await getPublishedCatalog();
  const deal = findPublishedDeal(result.catalog, { legacySlug: merchant, id, merchant });
  if (deal) permanentRedirect(productPath(deal));

  const storeDeals = result.catalog.filter((item) => merchantSlug(item.merchant) === merchant).slice(0, 48);
  if (storeDeals.length === 0) permanentRedirect('/deals');

  return <><DealStyles /><main className="deals-page">
    <SiteHeaderSlot />
    <section className="deal-list-wrap"><div className="deal-list-head"><div><span className="section-kicker">{storeDeals[0].merchant}</span><h1>Tilbud hos {storeDeals[0].merchant}</h1></div></div>
      <div className="deal-grid">{storeDeals.map((item) => <DealCard deal={item} key={`${item.merchant}-${item.id}`} />)}</div>
    </section>
    <NewsletterSignup />
    <SiteFooter />
  </main></>;
}
