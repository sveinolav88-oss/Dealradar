import Link from 'next/link';
import DealStyles from './deals/deal-styles';
import { NewsletterSignup } from './components/newsletter-signup';
import { SiteFooter } from './components/site-footer';
import { SiteHeaderSlot } from './components/site-header-slot';
import { activeCampaign, campaignPath } from '../src/lib/campaigns';
import { getPublishedCatalog } from '../src/lib/published-catalog';
import { categoriesWithDeals } from '../src/lib/category-copy';
import { DealExplorer } from './components/deal-explorer';
import { HeroRadar } from './components/hero-radar';
import { buildListing, HOME_DIVERSE_LIMIT } from '../src/lib/deal-filters';
import { heroSnapshotLine } from '../src/lib/hero-radar';
import { prepareCatalog } from '../src/lib/present-deals';
import { organizationJsonLd, websiteJsonLd } from '../src/lib/seo';
import { categoryPath } from '../src/lib/urls';

const categoryIcons: Record<string, string> = {
  'Vintersport': '❄',
  'Klær og sko': '👕',
  'Friluft og tur': '⛰',
  'Sport og trening': '🏃',
  'Baby og barn': '👶',
  'Hjem og hage': '🏡',
  'Verktøy': '🔧',
  'Hobby og leker': '✂',
  'Dyr': '🐾',
  'Skjønnhet og personlig pleie': '✦',
  'Elektronikk': '💻',
  'Annet': '·',
};

const featureIcons = [
  { icon: '↗', title: 'Prishistorikk', text: 'Scoren vises først når vi har sett prisen over flere dager.' },
  { icon: '%', title: 'Oppgitt førpris', text: 'Uten historikk viser vi rabatten mot butikkens eget tall.' },
  { icon: '◈', title: 'Sammenligning', text: 'Samme vare hos flere butikker blir ett kort når vi er sikre.' },
  { icon: '✓', title: 'Tydelig merking', text: 'Knappen til butikken er merket som annonselenke.' },
];

const steps = [
  { n: '01', icon: '⌕', title: 'Vi henter prisene', text: 'Produkt og pris kommer fra partnerbutikker vi har avtale med.' },
  { n: '02', icon: '◉', title: 'Vi venter på historikk', text: 'Et tall for Deal Score krever minst tre dager med egne observasjoner.' },
  { n: '03', icon: '✦', title: 'Du ser forskjellen', text: 'Nye varer merkes «Ny». Da er prosenten rabatt mot oppgitt førpris.' },
  { n: '04', icon: '✓', title: 'Du velger selv', text: '«Til butikken» er en annonselenke. Du bestemmer om du vil kjøpe.' },
];

const faqs = [
  ['Hva er DealRadar?', 'DealRadar er et uavhengig norsk prosjekt som viser tilbud fra nettbutikker og prøver å si ifra når en førpris ikke er nok til å kalle noe en god deal.'],
  ['Hvordan avgjør dere om en deal er god?', 'Når vi har sett prisen på minst tre dager, får varen en Deal Score. Før det viser vi rabatten mot butikkens oppgitte førpris og merker kortet som nytt. Et høyt prosenttall alene er ikke bevis på en lav pris.'],
  ['Koster det noe å bruke DealRadar?', 'Nei. DealRadar er gratis å bruke, og det er ingen abonnement.'],
  ['Tjener DealRadar penger på kjøp?', 'Ja. Lenken «Til butikken» er en annonselenke. Handler du etter å ha klikket, kan vi få provisjon. Det koster ikke ekstra for deg, og lenken er merket.'],
];

export const revalidate = 300;

export default async function Home() {
  const result = await getPublishedCatalog();
  const catalog = prepareCatalog(result.catalog);
  const listing = buildListing(catalog, undefined, { diverseLimit: HOME_DIVERSE_LIMIT });
  const categories = categoriesWithDeals(catalog);
  const campaign = activeCampaign();
  const radarStats = heroSnapshotLine({
    catalog: result.catalog,
    successfulFeeds: result.successfulFeeds,
    generatedAt: result.generatedAt,
  });

  return (
    <div className="site">
      <DealStyles />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd()) }} />
      <SiteHeaderSlot overlay />

      <header className="hero hero-compact" id="top">
        <div className="hero-layout">
          <div className="hero-lead">
            <span className="eyebrow">DEALRADAR · LIVE DEALS</span>
            <h1>Ikke stol på<br /><span>førprisen.</span></h1>
            <p className="hero-long">DealRadar viser tilbud fra norske nettbutikker og skiller en dokumentert lav pris fra en rabatt butikken selv har satt. Annonselenkene er merket, og siden er gratis å bruke.</p>
            <p className="hero-short">Ekte tilbud fra norske nettbutikker. Annonselenkene er merket.</p>
            <div className="hero-actions">
              <Link className="primary-cta" href="/deals"><span>✦</span> Se alle deals</Link>
              <Link className="secondary-cta" href="/slik-fungerer-det">Slik fungerer det</Link>
            </div>
            <span className="cta-note">Gratis å bruke · ingen skjulte abonnement</span>
          </div>
          <HeroRadar deals={listing.deals} stats={radarStats} />
        </div>
      </header>

      {campaign ? (
        <aside className="season-banner">
          <p>{campaign.banner}</p>
          <Link href={campaignPath(campaign)}>{campaign.bannerCta}</Link>
        </aside>
      ) : null}

      <section className="home-deals" aria-labelledby="home-deals-title">
        <div className="home-deals-head">
          <div>
            <span className="section-kicker">AKKURAT NÅ</span>
            <h2 id="home-deals-title">Sterkeste deals nå</h2>
            <p>Start med de sterkeste dealene, eller filtrer for å se hva vi har i hver kategori.</p>
          </div>
          <Link className="primary-cta home-deals-all" href="/deals">Se alle deals</Link>
        </div>
        {listing.matched === 0 ? (
          <p className="home-empty">Ingen deals å vise akkurat nå. Kom tilbake om litt, eller se butikkene vi følger.</p>
        ) : (
          <DealExplorer
            initialDeals={listing.deals}
            initialMatched={listing.matched}
            initialCapped={listing.capped}
            initialFacets={listing.facets}
          />
        )}
      </section>

      <NewsletterSignup />

      <main>
        <section className="how" id="metode">
          <div className="section-title">
            <span>SLIK FUNGERER DET</span>
            <h2>Kortversjonen</h2>
            <p>Hele forklaringen, inkludert når vi viser score og når vi lar være, ligger på en egen side.</p>
          </div>
          <div className="steps">{steps.map((step, index) => (
            <div className="step" key={step.n}>
              <div className={`step-icon si-${index}`}>{step.icon}</div>
              <small>{step.n}</small>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}</div>
          <div className="features home-features">{featureIcons.map((feature, index) => (
            <div className="feature" key={feature.title}>
              <span className={`feature-icon fi-${index}`}>{feature.icon}</span>
              <strong>{feature.title}</strong>
              <small>{feature.text}</small>
            </div>
          ))}</div>
          <p className="home-more"><Link href="/slik-fungerer-det">Les hvordan scoren og prishistorikken virker →</Link></p>
        </section>

        {categories.length > 0 ? (
          <section className="categories" id="categories">
            <div className="section-title left">
              <span>FINN DIN NESTE DEAL</span>
              <h2>Kategorier med deals</h2>
              <p>Bare kategorier som har tilbud nå. De tomme er skjult til det kommer varer.</p>
            </div>
            <div className="category-grid">{categories.map((category) => (
              <Link href={categoryPath(category)} className="category-card" key={category}>
                <span>{categoryIcons[category] ?? '·'}</span>
                <strong>{category}</strong>
                <small>Se deals →</small>
              </Link>
            ))}</div>
          </section>
        ) : null}

        <section className="principles">
          <div className="principle-main">
            <span className="section-kicker">VÅRT LØFTE</span>
            <h2>Vi skal ikke finne flest deals.<br /><span>Vi skal finne de beste.</span></h2>
            <p>Et tilbud er ikke automatisk bra fordi det står «−40 %». DealRadar viser dokumenterte prisfall når vi har historikk, og er åpen om når vi ikke har det.</p>
          </div>
          <div className="principle-list">
            <div><span>01</span><b>Data fremfor hype</b><small>Pris og historikk veier tyngre enn store prosenttall.</small></div>
            <div><span>02</span><b>Tydelig provisjon</b><small>Annonselenker er merket, så du ser hvordan vi tjener penger.</small></div>
            <div><span>03</span><b>Færre, bedre deals</b><small>Vi viser heller 20 gode enn 200 middelmådige.</small></div>
          </div>
        </section>

        <section className="faq">
          <div className="section-title"><span>SPØRSMÅL</span><h2>Vanlige spørsmål</h2></div>
          <div className="faq-grid">{faqs.map(([question, answer]) => (
            <details key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>
          ))}</div>
        </section>

        <section className="closing">
          <div>
            <span className="section-kicker">LIVE</span>
            <h2>Finn deals som faktisk er gode.</h2>
            <p>Se hele listen, eller les hvordan vi velger hva som kommer med.</p>
            <div className="hero-actions">
              <Link className="primary-cta" href="/deals"><span>✦</span> Se alle deals</Link>
              <Link className="secondary-cta" href="/om-oss">Om DealRadar</Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
