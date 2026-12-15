import type { Metadata } from 'next';
import Link from 'next/link';
import DealStyles from '../deals/deal-styles';
import { getAllPartnerDeals } from '../../src/lib/all-partner-deals';
import { CATALOG_CATEGORIES } from '../../src/lib/categories';
import { categoryPath } from '../../src/lib/urls';

export const metadata: Metadata = {
  title: 'Kategorier',
  description: 'Bla i deal-kategorier fra aktive partnerfeeds.',
  alternates: { canonical: '/kategorier' },
  openGraph: { title: 'Kategorier', description: 'Bla i deal-kategorier hos DealRadar.', url: '/kategorier', locale: 'nb_NO' },
};

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function CategoriesPage() {
  const result = await getAllPartnerDeals();
  const counts = new Map<string, number>(CATALOG_CATEGORIES.map((category) => [category, 0]));
  for (const deal of result.catalog) counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1);
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'nb'));

  return <><DealStyles /><main className="deals-page">
    <header className="deals-header"><Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link><div className="deals-nav"><Link href="/deals">Alle deals</Link><Link href="/kategorier">Kategorier</Link></div></header>
    <section className="deal-list-wrap">
      <div className="deal-list-head"><div><span className="section-kicker">LIVE</span><h2>Kategorier akkurat nå</h2></div></div>
      <p style={{ color: '#687586', maxWidth: 640 }}>Kategoriene er faste grupper. Når en feed sender produktnavnet som kategori, plasseres varen ut fra navn, merke og butikk.</p>
      {categories.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen kategorier ennå.</h2><p>Når feeds har publiserbare deals, vises kategoriene her.</p></div></div> : <div className="deal-grid">{categories.map(([name, count]) => <Link className="deal-card" href={categoryPath(name)} key={name}><div className="deal-body"><div className="deal-meta"><span>Kategori</span><strong>{count}</strong></div><h3>{name}</h3><div className="deal-footer"><span>{count === 1 ? '1 deal' : `${count} deals`}</span><span>Se kategori →</span></div></div></Link>)}</div>}
    </section>
  </main></>;
}
