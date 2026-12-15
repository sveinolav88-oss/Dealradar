import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import DealStyles from '../../deals/deal-styles';
import { DealCard } from '../../deals/deal-card';
import { getPublishedCatalog } from '../../../src/lib/published-catalog';
import { Breadcrumbs } from '../../components/breadcrumbs';
import { CATALOG_CATEGORIES, categoryFromSlug } from '../../../src/lib/categories';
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
  return {
    title: `${name} på tilbud`,
    description: `Se ${name.toLowerCase()} som passerer DealRadar Score hos godkjente nettbutikker.`,
    alternates: { canonical: categoryPath(name) },
    openGraph: { title: `${name} på tilbud`, description: `Publiserte DealRadar-tilbud i kategorien ${name}.`, url: categoryPath(name), locale: 'nb_NO' },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublishedCatalog();
  const name = categoryFromSlug(slug);
  if (!name) notFound();
  const matches = result.catalog.filter((deal) => deal.category === name);
  const deals = matches.slice(0, 100);

  return <><DealStyles /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(name, deals)) }} /><main className="deals-page">
    <header className="deals-header"><Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link><div className="deals-nav"><Link href="/deals">Alle deals</Link><Link href="/dagens-beste-tilbud">Dagens beste</Link><Link href="/kategorier">Kategorier</Link></div></header>
    <section className="deal-list-wrap">
      <Breadcrumbs items={[{ name: 'DealRadar', path: '/' }, { name: 'Kategorier', path: '/kategorier' }, { name, path: categoryPath(name) }]} />
      <div className="deal-list-head"><div><span className="section-kicker">KATEGORI</span><h2>{name}</h2></div><span className="demo-badge">{matches.length} deals</span></div>
      {deals.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen deals i {name} akkurat nå.</h2><p>Kategorien finnes, men ingen publiserte tilbud landet her i denne runden.</p></div></div> : <div className="deal-grid">{deals.map((deal) => <DealCard deal={deal} key={`${deal.merchant}-${deal.id}`} />)}</div>}
    </section>
  </main></>;
}
