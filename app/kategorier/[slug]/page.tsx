import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DealStyles from '../../deals/deal-styles';
import { DealCard } from '../../deals/deal-card';
import { SiteFooter } from '../../components/site-footer';
import { SiteHeader } from '../../components/site-header';
import { getPublishedCatalog } from '../../../src/lib/published-catalog';
import { Breadcrumbs } from '../../components/breadcrumbs';
import { categoryCopy } from '../../../src/lib/category-copy';
import { CATALOG_CATEGORIES, categoryFromSlug } from '../../../src/lib/categories';
import { prepareCatalog } from '../../../src/lib/present-deals';
import { selectDiverseDeals } from '../../../src/lib/ranking';
import { itemListJsonLd } from '../../../src/lib/seo';
import { categoryPath, categorySlug } from '../../../src/lib/urls';

export const revalidate = 300;

export function generateStaticParams() {
  return CATALOG_CATEGORIES.map((category) => ({ slug: categorySlug(category) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = categoryFromSlug(slug);
  if (!name) return { title: 'Kategori ikke funnet' };
  const result = await getPublishedCatalog();
  const count = prepareCatalog(result.catalog).filter((deal) => deal.category === name).length;
  const copy = categoryCopy(name);
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: categoryPath(name) },
    robots: { index: count > 0, follow: true },
    openGraph: { title: copy.title, description: copy.description, url: categoryPath(name), locale: 'nb_NO' },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublishedCatalog();
  const name = categoryFromSlug(slug);
  if (!name) notFound();
  const copy = categoryCopy(name);
  const matches = prepareCatalog(result.catalog).filter((deal) => deal.category === name);
  const deals = selectDiverseDeals(matches, 100);

  return <><DealStyles /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(copy.title, deals)) }} /><main className="deals-page">
    <SiteHeader />
    <section className="deal-list-wrap">
      <Breadcrumbs items={[{ name: 'DealRadar', path: '/' }, { name: 'Kategorier', path: '/kategorier' }, { name, path: categoryPath(name) }]} />
      <div className="deal-list-head"><div><span className="section-kicker">KATEGORI</span><h1>{copy.title}</h1></div><span className="demo-badge">{matches.length} deals</span></div>
      <p className="listing-intro">{copy.intro} Deal Score vises bare når vi har egen prishistorikk. Ellers er prosenten rabatt mot oppgitt førpris.</p>
      {deals.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen deals i {name} akkurat nå.</h2><p>Kategorien finnes, men ingen publiserte tilbud landet her i denne runden. Se de andre kategoriene mens vi venter på nye varer.</p></div></div> : <div className="deal-grid">{deals.map((deal, index) => <DealCard deal={deal} priority={index < 4} key={`${deal.merchant}-${deal.id}`} />)}</div>}
    </section>
    <SiteFooter />
  </main></>;
}
