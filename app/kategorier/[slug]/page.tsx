import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import DealStyles from '../../deals/deal-styles';
import { DealCard } from '../../deals/deal-card';
import { getAllPartnerDeals } from '../../../src/lib/all-partner-deals';
import { categoryPath, categorySlug } from '../../../src/lib/urls';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getAllPartnerDeals();
  const name = result.deals.find((deal) => categorySlug(deal.category) === slug)?.category;
  if (!name) return { title: 'Kategori ikke funnet' };
  return {
    title: `${name} deals`,
    description: `Publiserte DealRadar-deals i kategorien ${name}.`,
    alternates: { canonical: categoryPath(name) },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getAllPartnerDeals();
  const deals = result.deals.filter((deal) => categorySlug(deal.category) === slug);
  if (deals.length === 0) notFound();
  const name = deals[0].category;

  return <><DealStyles /><main className="deals-page">
    <header className="deals-header"><Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link><div className="deals-nav"><Link href="/deals">Alle deals</Link><Link href="/kategorier">Kategorier</Link></div></header>
    <section className="deal-list-wrap">
      <div className="deal-list-head"><div><span className="section-kicker">KATEGORI</span><h2>{name}</h2></div><span className="demo-badge">{deals.length} deals</span></div>
      <div className="deal-grid">{deals.map((deal) => <DealCard deal={deal} key={`${deal.merchant}-${deal.id}`} />)}</div>
    </section>
  </main></>;
}
