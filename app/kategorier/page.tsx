import type { Metadata } from 'next';
import Link from 'next/link';
import DealStyles from '../deals/deal-styles';
import { PopularSearches } from '../components/popular-searches';
import { SiteFooter } from '../components/site-footer';
import { SiteHeaderSlot } from '../components/site-header-slot';
import { getPublishedCatalog } from '../../src/lib/published-catalog';
import { categoriesWithDeals, categoryCopy } from '../../src/lib/category-copy';
import { prepareCatalog } from '../../src/lib/present-deals';
import { categoryPath } from '../../src/lib/urls';

export const metadata: Metadata = {
  title: 'Kategorier',
  description: 'Bla i kategorier som har tilbud akkurat nå. Tomme kategorier vises ikke her.',
  alternates: { canonical: '/kategorier' },
  openGraph: { title: 'Kategorier', description: 'Kategorier med publiserte tilbud hos DealRadar.', url: '/kategorier', locale: 'nb_NO' },
};

export const revalidate = 300;

export default async function CategoriesPage() {
  const result = await getPublishedCatalog();
  const catalog = prepareCatalog(result.catalog);
  const categories = categoriesWithDeals(catalog).map((name) => ({
    name,
    count: catalog.filter((deal) => deal.category === name).length,
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'nb'));

  return <><DealStyles /><main className="deals-page">
    <SiteHeaderSlot />
    <section className="deal-list-wrap">
      <div className="deal-list-head"><div><span className="section-kicker">LIVE</span><h1>Kategorier akkurat nå</h1></div></div>
      <p className="listing-intro">Her er kategoriene som har tilbud nå. Tomme kategorier er skjult til det kommer varer, men de gamle adressene virker fortsatt.</p>
      {categories.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen kategorier med deals ennå.</h2><p>Når det finnes publiserte tilbud, vises kategoriene her.</p></div></div> : <div className="deal-grid">{categories.map(({ name, count }) => <Link className="deal-card" href={categoryPath(name)} key={name}><div className="deal-body"><div className="deal-meta"><span>Kategori</span><strong>{count}</strong></div><h3>{categoryCopy(name).title}</h3><div className="deal-footer"><span>{count === 1 ? '1 deal' : `${count} deals`}</span><span>Se kategori →</span></div></div></Link>)}</div>}
      <PopularSearches />
    </section>
    <SiteFooter />
  </main></>;
}
