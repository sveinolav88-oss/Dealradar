import type { Metadata } from 'next';
import Link from 'next/link';
import DealStyles from './deal-styles';
import { DealCard } from './deal-card';
import { NewsletterSignup } from '../components/newsletter-signup';
import { SiteHeaderSlot } from '../components/site-header-slot';
import { SiteFooter } from '../components/site-footer';
import { getPublishedCatalog } from '../../src/lib/published-catalog';
import { categoriesWithDeals } from '../../src/lib/category-copy';
import { rotateDailyDeals } from '../../src/lib/daily-rank';
import { prepareCatalog } from '../../src/lib/present-deals';
import { selectDiverseDeals } from '../../src/lib/ranking';
import { itemListJsonLd } from '../../src/lib/seo';

export const metadata: Metadata = {
  title: 'Dagens deals – ekte prisfall og DealRadar Score',
  description: 'Se tilbud fra partnerbutikkene. Deal Score vises bare når vi har egen prishistorikk. Ellers er rabatten mot butikkens oppgitte førpris.',
  alternates: { canonical: '/deals' },
  openGraph: {
    title: 'Dagens deals',
    description: 'Tilbud fra partnerbutikkene, med rabatt mot oppgitt førpris og Deal Score når historikken holder.',
    url: '/deals',
    locale: 'nb_NO',
  },
};

export const revalidate = 300;

export default async function DealsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const [result, params] = await Promise.all([getPublishedCatalog(), searchParams]);
  const query = (params.q ?? '').trim().toLowerCase();
  const category = (params.category ?? '').trim();
  const sort = params.sort === 'price' ? 'price' : params.sort === 'discount' ? 'discount' : 'score';
  const collapsed = prepareCatalog(result.catalog);
  const pool = query ? result.catalog : collapsed;

  const matches = (deal: (typeof pool)[number]) => {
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
      : query || category
        ? filtered
        : selectDiverseDeals(rotateDailyDeals(filtered));
  const publishable = ranked.slice(0, 100);
  const matchCount = pool.filter(matches).length;
  const categoryOptions = categoriesWithDeals(collapsed);

  return <><DealStyles /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd('Dagens deals', publishable)) }} /><main className="deals-page">
    <SiteHeaderSlot />

    <section className="deals-hero"><div><span className="eyebrow light">DEALRADAR · LIVE</span><h1>Deals som tåler et nærmere blikk.</h1><p>Vi henter ekte produktdata fra {result.partnerCount} partnerbutikker. Et tall for Deal Score vises bare når vi har sett prisen over flere dager. Før det står rabatten mot butikkens oppgitte førpris.</p></div><div className="method-card"><span>SLIK LESER DU KORTET</span><strong>Ny, eller en score</strong><small>«Ny» betyr at vi ikke har nok egen prishistorikk ennå. Prosenten er da rabatt mot oppgitt førpris, ikke et bevis på laveste pris.</small></div></section>

    <section className="deal-list-wrap"><div className="deal-list-head"><div><span className="section-kicker">LIVE</span><h2>{publishable.length ? 'De sterkeste dealene akkurat nå' : 'Ingen treff akkurat nå'}</h2></div><span className="demo-badge">{result.successfulFeeds.length}/{result.partnerCount} butikker svarte</span></div>
      <form className="deal-filters" action="/deals">
        <div className="deal-search"><span>⌕</span><input name="q" defaultValue={params.q ?? ''} placeholder="Søk etter produkt, butikk eller kategori…" aria-label="Søk i deals" /></div>
        <select name="category" defaultValue={category} aria-label="Velg kategori"><option value="">Alle kategorier</option>{categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <select name="sort" defaultValue={sort} aria-label="Sorter deals"><option value="score">Best rangert</option><option value="discount">Størst oppgitt rabatt</option><option value="price">Laveste pris</option></select>
        <button type="submit">Filtrer</button>
      </form>

      <p className="listing-intro">Deal Score vises som et tall bare når vi har sett prisen på minst tre dager. Inntil da merkes kortet med «Ny», og rabatten er mot butikkens oppgitte førpris. Samme vare i flere størrelser eller farger samles på ett kort.</p>

      {publishable.length === 0 ? <div className="data-note"><div className="data-note-icon">✦</div><div><h2>Ingen produkter passerer filtrene.</h2><p>Prøv et annet søk eller fjern kategorifilteret. DealRadar viser heller færre produkter enn å fylle siden med svake tilbud.</p></div></div> : <><div className="result-meta"><span>{publishable.length} deal{publishable.length === 1 ? '' : 's'} funnet</span>{query || category ? <Link href="/deals">Nullstill filtre ×</Link> : <span>{matchCount > publishable.length ? `Viser de ${publishable.length} sterkeste av ${matchCount}` : 'Sortert med maks to kort på rad fra samme butikk'}</span>}</div><div className="deal-grid">{publishable.map((deal, index) => <DealCard deal={deal} priority={index < 4} key={`${deal.merchant}-${deal.id}`} />)}</div></>}
    </section>
    <NewsletterSignup />
    <SiteFooter />
  </main></>;
}
