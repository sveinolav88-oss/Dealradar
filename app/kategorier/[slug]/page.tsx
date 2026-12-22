import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import DealStyles from '../../deals/deal-styles';
import { NewsletterSignup } from '../../components/newsletter-signup';
import { SiteFooter } from '../../components/site-footer';
import { SiteHeaderSlot } from '../../components/site-header-slot';
import { DealExplorer } from '../../components/deal-explorer';
import { getPublishedCatalog } from '../../../src/lib/published-catalog';
import { Breadcrumbs } from '../../components/breadcrumbs';
import { categoryCopy } from '../../../src/lib/category-copy';
import { CATALOG_CATEGORIES, categoryFromSlug } from '../../../src/lib/categories';
import { buildListing, CATEGORY_DIVERSE_LIMIT } from '../../../src/lib/deal-filters';
import { prepareCatalog } from '../../../src/lib/present-deals';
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
  // Filtered query strings reuse this document, so the canonical stays the plain category URL.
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
  const catalog = prepareCatalog(result.catalog);
  const listing = buildListing(catalog, undefined, { fixedCategory: name, diverseLimit: CATEGORY_DIVERSE_LIMIT });

  return (
    <>
      <DealStyles />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd(copy.title, listing.deals)) }} />
      <main className="deals-page">
        <SiteHeaderSlot />
        <section className="deal-list-wrap">
          <Breadcrumbs items={[{ name: 'DealRadar', path: '/' }, { name: 'Kategorier', path: '/kategorier' }, { name, path: categoryPath(name) }]} />
          <div className="deal-list-head">
            <div>
              <span className="section-kicker">KATEGORI</span>
              <h1>{copy.title}</h1>
            </div>
          </div>
          <p className="listing-intro">{copy.intro} Deal Score vises bare når vi har egen prishistorikk. Ellers er prosenten rabatt mot oppgitt førpris.</p>
          {listing.matched === 0 ? (
            <div className="data-note">
              <div className="data-note-icon">✦</div>
              <div>
                <h2>Ingen deals i {name} akkurat nå.</h2>
                <p>Kategorien finnes, men ingen publiserte tilbud landet her i denne runden. Se de andre kategoriene mens vi venter på nye varer.</p>
              </div>
            </div>
          ) : (
            <DealExplorer
              key={name}
              initialDeals={listing.deals}
              initialMatched={listing.matched}
              initialCapped={listing.capped}
              initialFacets={listing.facets}
              fixedCategory={name}
            />
          )}
        </section>
        <NewsletterSignup />
        <SiteFooter />
      </main>
    </>
  );
}
