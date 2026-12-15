import type { Metadata } from 'next';
import Link from 'next/link';
import DealStyles from './deal-styles';
import { DealCard } from './deal-card';
import { getAllPartnerDeals } from '../../src/lib/all-partner-deals';
import { CATALOG_CATEGORIES } from '../../src/lib/categories';
import { itemListJsonLd } from '../../src/lib/seo';

export const metadata: Metadata = {
  title: 'Dagens deals – ekte prisfall og DealRadar Score',
  description: 'Se produkter som passerer DealRadars terskel basert på pris, tilgjengelighet og dokumenterte datapunkter fra aktive partnerfeeds.',
  alternates: { canonical: '/deals' },
  openGraph: {
    title: 'Dagens deals',
    description: 'Se produkter som passerer DealRadar Score hos godkjente norske nettbutikker.',
    url: '/deals',
    locale: 'nb_NO',
  },
};

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function DealsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const [result, params] = await Promise.all([getAllPartnerDeals(), searchParams]);
  const query = (params.q ?? '').trim().toLowerCase();
  const category = (params.category ?? '').trim();
  const sort = params.sort === 'price' ? 'price' : params.sort === 'discount' ? 'discount' : 'score';

  const browsingDefault = sort === 'score' && !query && !category;
  const pool = browsingDefault ? result.deals : result.catalog;
  const matches = (deal: (typeof result.catalog)[number]) => {
    const matchesQuery = !query || `${deal.name} ${deal.merchant} ${deal.category}`.toLowerCase().includes(query);
    const matchesCategory = !category || deal.category === category;
    return matchesQuery && matchesCategory;
  };
  const filtered = pool.filter(matches);
  const ranked = sort === 'price'
    ? [...filtered].sort((a, b) => a.currentPrice - b.currentPrice)
    : sort === 'discount'
      ? [...filtered].sort((a, b) => {
        const ad = a.referencePrice ? 1 - a.currentPrice / a.referencePrice : 0;
        const bd = b.referencePrice ? 1 - b.currentPrice / b.referencePrice : 0;
        return bd - ad;
      })
      : filtered;
  const publishable = ranked.slice(0, 100);
  const matchCount = browsingDefault ? result.publishableCount : result.catalog.filter(matches).length;

  return <><DealStyles /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd('Dagens deals', publishable)) }} /><main className="deals-page">
    <header className="deals-header"><Link href="/" className="deals-brand"><span className="brandmark">◉</span>DealRadar</Link><div className="deals-nav"><Link href="/">Forsiden</Link><Link href="/dagens-beste-tilbud">Dagens beste</Link><Link href="/deals">Alle deals</Link><Link href="/kategorier">Kategorier</Link></div></header>

    <section className="deals-hero"><div><span className="eyebrow light">DEALRADAR · LIVE</span><h1>Deals som tåler et nærmere blikk.</h1><p>Vi analyserer ekte produktdata fra {result.partnerCount} aktive partnerprogrammer og løfter frem produktene som faktisk passerer DealRadar-motoren.</p></div><div className="method-card"><span>SCORING</span><strong>Pris + referanse + tilgjengelighet</strong><small>Kun produkter fra godkjente partnerprogrammer med gyldig tracking kan publiseres som affiliate-deals.</small></div></section>

    <section className="deal-list-wrap"><div className="deal-list-head"><div><span className="section-kicker">LIVE PARTNERFEEDS</span><h2>{publishable.length ? 'De sterkeste dealene akkurat nå' : 'Ingen treff akkurat nå'}</h2></div><span className="demo-badge">{result.successfulFeeds.length}/{result.partnerCount} feeds aktive</span></div>
      <form className="deal-filters" action="/deals">
        <div className="deal-search"><span>⌕</span><input name="q" defaultValue={params.q ?? ''} placeholder="Søk etter produkt, butikk eller kategori…" aria-label="Søk i deals" /></div>
        <select name="category" defaultValue={category} aria-label="Velg kategori"><option value="">Alle kategorier</option>{CATALOG_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <select name="sort" defaultValue={sort} aria-label="Sorter deals"><option value="score">Best Deal Score</option><option value="discount">Størst oppgitt prisfall</option><option value="price">Laveste pris</option></select>
        <button type="submit">Filtrer</button>
      </form>

      {result.errors.length > 0 && <div className="data-note"><div className="data-note-icon">!</div><div><h2>Noen produktfeeds svarer ikke.</h2>{result.errors.map((error) => <p key={error.merchant}><strong>{error.merchant}:</strong> {error.error}</p>)}<p>En feed som svarer med en feilmelding regnes ikke som aktiv. De andre feedene fortsetter å fungere.</p></div></div>}
      {publishable.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen produkter passerer filtrene.</h2><p>Prøv et annet søk eller fjern kategorifilteret. DealRadar viser heller færre produkter enn å fylle siden med svake tilbud.</p></div></div> : <><div className="result-meta"><span>{publishable.length} deal{publishable.length === 1 ? '' : 's'} funnet</span>{query || category ? <Link href="/deals">Nullstill filtre ×</Link> : <span>{matchCount > publishable.length ? `Viser de ${publishable.length} sterkeste av ${matchCount}` : `Sortert etter ${sort === 'score' ? 'Deal Score' : sort === 'discount' ? 'prisfall' : 'pris'}`}</span>}</div><div className="deal-grid">{publishable.map((deal) => <DealCard deal={deal} key={`${deal.merchant}-${deal.id}`} />)}</div></>}
    </section>

    <section className="data-note"><div className="data-note-icon">✦</div><div><h2>DealRadar skal fortjene ordet «deal».</h2><p>{result.priceHistory === 'database' ? 'Der vi har lagret tidligere priser, teller den historikken med i Deal Score. Uten nok observasjoner bruker vi butikkens oppgitte førpris, og scoren holdes forsiktig.' : 'Prishistorikken er ikke koblet til akkurat nå, så scoren bruker butikkens oppgitte førpris. Daglig lagring starter når databasen er konfigurert.'}</p></div></section>
  </main></>;
}
