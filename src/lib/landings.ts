/**
 * Search landing pages under `/tilbud/<slug>`.
 *
 * Topics were chosen against the live catalog: each one had at least about
 * six matching published deals when the list was written. Matching uses
 * folded title, brand and category, plus optional shop and category gates
 * and exclusion terms so nearby products do not leak in.
 *
 * Indexing: a page stays in the sitemap and is indexable when at least
 * MIN_INDEXABLE_DEALS (3) real matches remain. Below that it still renders,
 * shows related deals, and is noindex. Three is enough for a useful list
 * without indexing empty or near-empty search pages.
 */
export const MIN_INDEXABLE_DEALS = 3
export const TOPIC_LISTING_LIMIT = 100
export const RELATED_DEAL_LIMIT = 12

export type TopicFaq = { question: string; answer: string }

export type TopicLanding = {
  slug: string
  /** Search phrase used in titles, e.g. "vinterjakke". */
  label: string
  title: string
  h1: string
  description: string
  intro: string
  terms: string[]
  exclude?: string[]
  /** Shops whose published products belong on this page even without a keyword hit. */
  merchants?: string[]
  /** When set, keyword terms match only inside this catalog category. */
  category?: string
  /** When set, keyword terms match only inside one of these catalog categories. */
  categories?: string[]
  related?: string[]
  categoryLinks?: string[]
}

function landingTitle(label: string) {
  return `Tilbud på ${label} – beste priser nå`
}

function landingH1(label: string) {
  return `Tilbud på ${label}`
}

export const topicLandings: TopicLanding[] = [
  {
    slug: 'vinterjakker',
    label: 'vinterjakke',
    title: landingTitle('vinterjakke'),
    h1: landingH1('vinterjakke'),
    description: 'Sammenlign tilbud på vinterjakke, dunjakke, parkas og skijakke. Prisene kommer fra butikkenes egne feeder og kan endre seg.',
    intro: 'Her samler vi vinterjakker, dunjakker, parkas og skijakker som ligger ute som tilbud akkurat nå. Listen følger partnerfeedene, så utvalget skifter når butikkene oppdaterer pris og lager. Sjekk størrelse og passform hos butikken før du kjøper.',
    terms: ['jakke', 'parkas', 'dunjakke', 'skijakke', 'vinterjakke'],
    exclude: ['hund', 'hunde'],
    related: ['skijakke', 'vintersalg', 'vinterstovler', 'genser'],
    categoryLinks: ['Vintersport', 'Klær og sko'],
  },
  {
    slug: 'ski-og-skiutstyr',
    label: 'ski og skiutstyr',
    title: landingTitle('ski og skiutstyr'),
    h1: landingH1('ski og skiutstyr'),
    description: 'Tilbud på ski, skisko, staver og annet skiutstyr fra butikker DealRadar følger. Se pris og rabatt mot oppgitt førpris.',
    intro: 'Siden viser ski og skiutstyr fra aktive partnerbutikker når produktet er publisert som deal. Binding, lengde og støvlestørrelse må du sjekke hos butikken. Et høyt prosenttall alene betyr ikke at prisen er den laveste vi har sett.',
    terms: ['ski', 'snowboard', 'skistav', 'skisko', 'langrenn', 'alpint', 'slalom', 'skisett', 'skistovler'],
    exclude: ['jakke', 'bukse', 'hjelm', 'skinn'],
    related: ['skijakke', 'vinterjakker', 'vintersalg'],
    categoryLinks: ['Vintersport'],
  },
  {
    slug: 'hundeutstyr',
    label: 'hundeutstyr',
    title: landingTitle('hundeutstyr'),
    h1: landingH1('hundeutstyr'),
    description: 'Tilbud på hundeutstyr som bånd, dekken, senger og leker. DealRadar viser bare publiserte deals med sporingslenke.',
    intro: 'Her er hundeutstyr som ligger i feedene akkurat nå. Vi tar med varer der navnet eller kategorien peker på hund, og produkter fra rene hundebutikker. Sokker og andre varer med hundemotiv hører ikke hjemme her.',
    terms: ['hund', 'hunde', 'valp', 'bånd', 'sele', 'halsbånd', 'hundeseng', 'kobbel', 'leiebånd', 'hundesele', 'kennel'],
    exclude: ['sokk', 'sokker', 'puslespill', 'brevpapir', 'emneholder'],
    merchants: ['dogsome'],
    category: 'Dyr',
    related: ['katteutstyr', 'sokker'],
    categoryLinks: ['Dyr'],
  },
  {
    slug: 'barneklaer',
    label: 'barneklær',
    title: landingTitle('barneklær'),
    h1: landingH1('barneklær'),
    description: 'Tilbud på barneklær som jakker, bukser og sett. Størrelser varierer mellom butikker, så sjekk målene før kjøp.',
    intro: 'Barneklær fra partnerfeedene samles her når navnet tyder på barn eller junior og tilbudet er publisert. Samme modell i flere størrelser vises som ett kort når vi kjenner variantene igjen. Se alltid størrelsestabellen hos butikken.',
    terms: ['barn', 'junior', 'barne'],
    related: ['vinterjakker', 'sokker', 'vinterstovler', 'genser'],
    categoryLinks: ['Baby og barn', 'Klær og sko'],
  },
  {
    slug: 'sokker',
    label: 'sokker',
    title: landingTitle('sokker'),
    h1: landingH1('sokker'),
    description: 'Tilbud på sokker fra partnerbutikkene. Farge og størrelse kan ligge samlet på ett kort når feeden viser varianter.',
    intro: 'Sokketilbudene kommer fra godkjente produktfeeder. Vi publiserer bare rader med affiliate-lenke og en score over terskelen. Pakkestørrelse og materiale står hos butikken.',
    terms: ['sokk', 'sokker'],
    related: ['barneklaer', 'genser'],
    categoryLinks: ['Klær og sko'],
  },
  {
    slug: 'friluft',
    label: 'friluftsutstyr',
    title: landingTitle('friluftsutstyr'),
    h1: landingH1('friluftsutstyr'),
    description: 'Tilbud på friluftsutstyr som regntøy, ryggsekk og turklær. Prisene er hentet fra partnerfeedene.',
    intro: 'Friluftssiden viser produkter i kategorien Friluft og tur, pluss treff på regntøy og turutstyr i navnet. Et stort prosenttall alene er ikke nok til å bli liggende her. Sjekk mål og innhold hos butikken.',
    terms: ['friluft', 'regnjakke', 'regnbukse', 'regntoy', 'telt', 'ryggsekk', 'sovepose'],
    related: ['ryggsekk', 'lopesko', 'vinterjakker'],
    categoryLinks: ['Friluft og tur'],
  },
  {
    slug: 'sport',
    label: 'sport og trening',
    title: landingTitle('sport og trening'),
    h1: landingH1('sport og trening'),
    description: 'Tilbud på sport og trening, blant annet løpesko, sykkelhjelm og treningstøy som DealRadar har publisert.',
    intro: 'Her ligger sport og trening fra partnerbutikkene når produktet er publisert som deal. Listen oppdateres fra feedene. Sjekk størrelse og bruksområde hos butikken før du handler.',
    terms: ['trening', 'fotball', 'sykkel', 'fitness', 'yoga', 'tights', 'lopesko'],
    related: ['lopesko', 'sykkelhjelm', 'friluft'],
    categoryLinks: ['Sport og trening'],
  },
  {
    slug: 'skijakke',
    label: 'skijakke',
    title: landingTitle('skijakke'),
    h1: landingH1('skijakke'),
    description: 'Tilbud på skijakke til dame, herre og junior. Se pris, oppgitt førpris og butikk før du går videre.',
    intro: 'Denne siden samler skijakker og skijakkesett som er publisert som tilbud. Isolasjon, membran og størrelse varierer, så les spesifikasjonen hos butikken. Utvalget følger feedene og kan endre seg i løpet av dagen.',
    terms: ['skijakke'],
    related: ['vinterjakker', 'ski-og-skiutstyr', 'vintersalg'],
    categoryLinks: ['Vintersport'],
  },
  {
    slug: 'vintersalg',
    label: 'vintersalg',
    title: landingTitle('vintersalg'),
    h1: landingH1('vintersalg'),
    description: 'Vintersalg hos DealRadar: vinterjakker, skiplagg, ull og fleece som ligger ute som tilbud akkurat nå.',
    intro: 'Vintersalg her betyr vinterklær og skiplagg som partnerbutikkene har satt ned, ikke en egen kampanjeliste fra DealRadar. Januar-kampanjen ligger på /januarsalg. Sjekk alltid pris og lager hos butikken, fordi feedene oppdateres jevnlig.',
    terms: ['vinterjakke', 'skijakke', 'dunjakke', 'parkas', 'vinterstovle', 'ulljakke', 'ullgenser', 'fleecejakke', 'fleecegenser', 'skibukse', 'stillongs'],
    exclude: ['hund', 'sengetoy', 'pledd'],
    categories: ['Klær og sko', 'Vintersport', 'Friluft og tur', 'Baby og barn'],
    related: ['vinterjakker', 'skijakke', 'vinterstovler', 'genser'],
    categoryLinks: ['Vintersport', 'Klær og sko'],
  },
  {
    slug: 'hodetelefoner',
    label: 'hodetelefoner',
    title: landingTitle('hodetelefoner'),
    h1: landingH1('hodetelefoner'),
    description: 'Tilbud på hodetelefoner, ørepropper med lyd og trådløse earbuds. Ørepropper til søvn og fly er holdt utenfor.',
    intro: 'Her er hodetelefoner og ørepropper laget for lyd, når de ligger ute som publiserte deals. Vanlige ørepropper til søvn, fly eller svømming er ikke med. Sjekk tilkobling og passform hos butikken.',
    terms: ['hodetelefon', 'headphone', 'earphones', 'earbuds', 'headset', 'soundcore'],
    exclude: ['orepropper', 'sovn', 'fly', 'svom'],
    related: ['dataspill', 'verktoy'],
    categoryLinks: ['Elektronikk'],
  },
  {
    slug: 'dyne',
    label: 'dyne',
    title: landingTitle('dyne'),
    h1: landingH1('dyne'),
    description: 'Tilbud på dyne, dundyne og fiberdyne. Mål og fyllvekt står hos butikken, og prisen kan endre seg.',
    intro: 'Dynesiden viser dyner og dynesett som er publisert som tilbud. Baby-, junior- og voksenmål ligger om hverandre, så sjekk målene før du kjøper. Vi viser butikkens egen førpris når den finnes.',
    terms: ['dyne', 'dundyne', 'fiberdyne', 'helarsdyne', 'sommerdyne', 'vinterdyne'],
    exclude: ['dynetrekk', 'sengetoy'],
    related: ['sengetoy', 'hodepute', 'pledd', 'madrass'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'sengetoy',
    label: 'sengetøy',
    title: landingTitle('sengetøy'),
    h1: landingH1('sengetøy'),
    description: 'Tilbud på sengetøy og sengesett i ulike mål. Se pris og rabatt mot oppgitt førpris før du går til butikken.',
    intro: 'Her samler vi sengetøy og sengesett fra partnerfeedene. Motiv, materiale og mål varierer, og barnesengetøy ligger sammen med voksenmål. Les mål og innhold hos butikken.',
    terms: ['sengetoy', 'sengesett', 'sengelinned'],
    related: ['dyne', 'hodepute', 'pledd', 'madrass'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'pledd',
    label: 'pledd',
    title: landingTitle('pledd'),
    h1: landingH1('pledd'),
    description: 'Tilbud på pledd i ull, fleece og bomull. Utvalget følger feedene og kan endre seg når butikkene oppdaterer prisene.',
    intro: 'Pledd og sofapledd som er publisert som tilbud vises her. Størrelse og materiale står i produktnavnet eller hos butikken. En høy rabatt er mot oppgitt førpris, med mindre vi har nok egen prishistorikk.',
    terms: ['pledd', 'ullpledd', 'fleecepledd'],
    exclude: ['pose'],
    related: ['gulvteppe', 'dyne', 'sofa'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'hodepute',
    label: 'hodepute',
    title: landingTitle('hodepute'),
    h1: landingH1('hodepute'),
    description: 'Tilbud på hodepute i dun, fiber og latex. Sjekk høyde og mål hos butikken før du kjøper.',
    intro: 'Hodeputer og dunputer som ligger ute som deals samles her. Putetrekk er ikke med. Fasthet og høyde er personlig, så les produktteksten hos butikken.',
    terms: ['hodepute', 'dunpute', 'fiberpute'],
    exclude: ['putetrekk', 'pyntepute'],
    related: ['dyne', 'sengetoy', 'madrass'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'madrass',
    label: 'madrass',
    title: landingTitle('madrass'),
    h1: landingH1('madrass'),
    description: 'Tilbud på madrass, overmadrass og toppmadrass. Madrassbeskyttere og laken er holdt utenfor.',
    intro: 'Siden viser madrasser og overmadrasser som er publisert som tilbud. Beskyttere, børster og laken matcher ikke. Mål og fasthet må du sjekke hos butikken.',
    terms: ['madrass', 'topmadrass', 'overmadrass', 'skummadrass'],
    exclude: ['beskytter', 'laken', 'borste'],
    related: ['dyne', 'sengetoy', 'hodepute'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'gulvteppe',
    label: 'gulvteppe',
    title: landingTitle('gulvteppe'),
    h1: landingH1('gulvteppe'),
    description: 'Tilbud på gulvteppe og løse tepper til stue og soverom. Sveisetepper og pledd er ikke med.',
    intro: 'Her er gulvtepper og løse tepper som partnerbutikkene har på tilbud. Pledd har en egen side. Mål og materiale står hos butikken, og prisen kan endre seg etter at feeden ble lest.',
    terms: ['gulvteppe', 'ryateppe'],
    related: ['pledd', 'sofa', 'lamper'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'verktoy',
    label: 'verktøy',
    title: landingTitle('verktøy'),
    h1: landingH1('verktøy'),
    description: 'Tilbud på verktøy fra partnerbutikkene, blant annet håndverktøy, slipeutstyr og maskiner som er publisert som deals.',
    intro: 'Verktøysiden viser publiserte deals i kategorien Verktøy. Cocktailutstyr og andre varer som har havnet i feil kategori, er luket ut når navnet ikke ligner verktøy. Sjekk mål og kompatibilitet hos butikken.',
    terms: [],
    exclude: ['shaker', 'cocktail', 'barsett', 'strainer', 'barskje'],
    category: 'Verktøy',
    related: ['stovsuger', 'lamper'],
    categoryLinks: ['Verktøy'],
  },
  {
    slug: 'stovsuger',
    label: 'støvsuger',
    title: landingTitle('støvsuger'),
    h1: landingH1('støvsuger'),
    description: 'Tilbud på støvsuger og robotstøvsuger. Poser, munnstykker og pelsstellsett er ikke med.',
    intro: 'Her er støvsugere og robotstøvsugere som ligger ute som tilbud. Poser og reservedeler matcher ikke. Det er få robotstøvsugere i katalogen akkurat nå, så listen kan være kort.',
    terms: ['stovsuger', 'robotstovsuger'],
    exclude: ['pose', 'poser', 'munnstykke', 'grooming', 'pelsstell'],
    related: ['verktoy', 'lamper'],
    categoryLinks: ['Hjem og hage', 'Verktøy'],
  },
  {
    slug: 'lego',
    label: 'LEGO',
    title: landingTitle('LEGO'),
    h1: landingH1('LEGO'),
    description: 'Tilbud på LEGO, inkludert sett, merch og sengetøy med LEGO-motiv når de er publisert som deals.',
    intro: 'LEGO-siden tar med produkter der navnet nevner LEGO, også klær og sengetøy med LEGO-motiv. Sett, alder og antall deler står hos butikken. Utvalget er det feedene har akkurat nå.',
    terms: ['lego'],
    related: ['barneklaer', 'sengetoy', 'dataspill'],
    categoryLinks: ['Hobby og leker', 'Baby og barn'],
  },
  {
    slug: 'spisestol',
    label: 'spisestol',
    title: landingTitle('spisestol'),
    h1: landingH1('spisestol'),
    description: 'Tilbud på spisestol til inne- og utebruk. Stoff, mål og sittehøyde står hos butikken.',
    intro: 'Spisestoler som er publisert som deals vises her, både innendørs modeller og stoler til terrasse. Pute og bord er ikke med. Sjekk mål og om stolen selges enkeltvis eller i sett.',
    terms: ['spisestol'],
    related: ['utemobler', 'sofa', 'lamper'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'utemobler',
    label: 'utemøbler',
    title: landingTitle('utemøbler'),
    h1: landingH1('utemøbler'),
    description: 'Tilbud på utemøbler som hagestol, solseng og sofagruppe. Puter og belysning er holdt utenfor.',
    intro: 'Utemøbler her er stoler, solsenger, sofagrupper og lignende sittemøbler til utebruk. Pynteputer, lykter og skruer matcher ikke. Sesong og lager sjekker du hos butikken.',
    terms: ['solseng', 'sofagruppe', 'posisjonsstol', 'campingstol', 'adirondack', 'daybed', 'solstol', 'hengekoye', 'hagemobel', 'utemobel'],
    related: ['spisestol', 'sofa', 'peis'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'sofa',
    label: 'sofa',
    title: landingTitle('sofa'),
    h1: landingH1('sofa'),
    description: 'Tilbud på sofa, sovesofa og hjørnesofa. Sofaputer og sofabord er ikke med.',
    intro: 'Sofasiden viser sofaer og sovesofaer som er publisert som tilbud. Puter, pledd og sofabord har andre trefford. Mål og trekk står hos butikken.',
    terms: ['sofa', 'sovesofa', 'hjornesofa', 'sofagruppe'],
    exclude: ['pute', 'teppe', 'pledd', 'sofabord'],
    related: ['utemobler', 'spisestol', 'pledd'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'champagneglass',
    label: 'champagneglass',
    title: landingTitle('champagneglass'),
    h1: landingH1('champagneglass'),
    description: 'Tilbud på champagneglass. Sengetøy i champagnefarge er ikke med.',
    intro: 'Her er champagneglass som ligger ute som tilbud. Fargenavn på sengetøy matcher ikke. Antall glass i pakken står i produktnavnet eller hos butikken.',
    terms: ['champagneglass', 'champagne stem'],
    related: ['vinglass', 'spisestol'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'vinglass',
    label: 'vinglass',
    title: landingTitle('vinglass'),
    h1: landingH1('vinglass'),
    description: 'Tilbud på vinglass til rødvin, hvitvin og lignende. Se pakkestørrelse og pris hos butikken.',
    intro: 'Vinglass fra partnerfeedene samles her når de er publisert som deals. Champagneglass har en egen side. Sjekk volum og antall i pakken før du kjøper.',
    terms: ['vinglass', 'rodvinsglass', 'hvitvinsglass'],
    related: ['champagneglass', 'spisestol'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'katteutstyr',
    label: 'katteutstyr',
    title: landingTitle('katteutstyr'),
    h1: landingH1('katteutstyr'),
    description: 'Tilbud på katteutstyr som leker, kattesele og kattedo. Produkter merket for både hund og katt kan dukke opp.',
    intro: 'Katteutstyr vises når navnet peker på katt, eller når varen kommer fra en kattebutikk og ligger i kategorien Dyr. Noen skåler og tilskudd er merket for både hund og katt. Sjekk innholdet hos butikken.',
    terms: ['katt', 'katte', 'katteleke', 'kattedo', 'kattesele'],
    merchants: ['katt i norge'],
    category: 'Dyr',
    related: ['hundeutstyr'],
    categoryLinks: ['Dyr'],
  },
  {
    slug: 'sykkelhjelm',
    label: 'sykkelhjelm',
    title: landingTitle('sykkelhjelm'),
    h1: landingH1('sykkelhjelm'),
    description: 'Tilbud på sykkelhjelm til barn og voksne. Størrelse og MIPS-varianter står hos butikken.',
    intro: 'Sykkelhjelmer som er publisert som tilbud vises her. Skihjelm og vernehjelm er ikke med. Sjekk størrelse og om hjelmen er godkjent for den bruken du trenger.',
    terms: ['sykkelhjelm'],
    related: ['sport', 'lopesko', 'barneklaer'],
    categoryLinks: ['Sport og trening', 'Vintersport'],
  },
  {
    slug: 'lamper',
    label: 'lampe',
    title: landingTitle('lampe'),
    h1: landingH1('lampe'),
    description: 'Tilbud på lampe til hjemmet, som bordlampe, gulvlampe, taklampe og vegglampe.',
    intro: 'Lampesiden samler bordlamper, gulvlamper, taklamper og vegglamper som er publisert som deals. Arbeidslamper og hodelykter er ikke med. Pæretype og mål står hos butikken.',
    terms: ['bordlampe', 'gulvlampe', 'taklampe', 'vegglampe', 'pendellampe', 'pendel'],
    related: ['sofa', 'gulvteppe', 'peis'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'peis',
    label: 'peis',
    title: landingTitle('peis'),
    h1: landingH1('peis'),
    description: 'Tilbud på peis, biopeis og tilbehør som dekorstein og vedholder. Dyner med dunfyll er ikke med.',
    intro: 'Her er peiser og peistilbehør fra partnerbutikkene når de ligger ute som tilbud. Installasjon og brensel må du sjekke hos butikken. Prisen i feeden kan være utdatert når du klikker deg videre.',
    terms: ['peis', 'biopeis', 'peisinnsats', 'veggpeis'],
    exclude: ['dyne', 'dun'],
    related: ['utemobler', 'lamper'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'lopesko',
    label: 'løpesko',
    title: landingTitle('løpesko'),
    h1: landingH1('løpesko'),
    description: 'Tilbud på løpesko og terrengløpesko. Størrelse og lest må du sjekke hos butikken.',
    intro: 'Løpesko og terrengløpesko som er publisert som deals vises her. Andre sko, som tursko og fritidssko, er ikke med. Se størrelsestabellen hos butikken før du bestiller.',
    terms: ['lopesko', 'terrenglopesko', 'joggesko'],
    related: ['sport', 'sykkelhjelm', 'sokker'],
    categoryLinks: ['Sport og trening', 'Klær og sko'],
  },
  {
    slug: 'vinterstovler',
    label: 'vinterstøvler',
    title: landingTitle('vinterstøvler'),
    h1: landingH1('vinterstøvler'),
    description: 'Tilbud på vinterstøvler og fôrede støvler. Skistøvler og hundestøvler er holdt utenfor.',
    intro: 'Siden viser vinterstøvler, vintersko og fôrede gummistøvler som ligger ute som tilbud. Skistøvler hører til skiutstyr. Sjekk fôr, såle og størrelse hos butikken.',
    terms: ['vinterstovle', 'vintersko', 'gummistovle', 'vinterstovlett'],
    exclude: ['hund', 'ski', 'langrend', 'alpin'],
    related: ['vinterjakker', 'vintersalg', 'barneklaer'],
    categoryLinks: ['Klær og sko', 'Baby og barn'],
  },
  {
    slug: 'genser',
    label: 'genser',
    title: landingTitle('genser'),
    h1: landingH1('genser'),
    description: 'Tilbud på genser, hettegenser og fleecegenser. Størrelse og materiale står hos butikken.',
    intro: 'Gensere og hettegensere som er publisert som deals samles her. Julepynt formet som nisse i genser er ikke med. Se størrelse og vaskeanvisning hos butikken.',
    terms: ['genser', 'hettegenser', 'fleecegenser'],
    exclude: ['nisse', 'julepynt'],
    related: ['vinterjakker', 'barneklaer', 'sokker'],
    categoryLinks: ['Klær og sko', 'Vintersport'],
  },
  {
    slug: 'ryggsekk',
    label: 'ryggsekk',
    title: landingTitle('ryggsekk'),
    h1: landingH1('ryggsekk'),
    description: 'Tilbud på ryggsekk til tur, skole og hverdag. Volum og passform står hos butikken.',
    intro: 'Ryggsekker som er publisert som tilbud vises her, både tursekker og mindre sekker. Laptopvesker uten sekk-form matcher ikke. Sjekk liter og ryggelengde hos butikken.',
    terms: ['ryggsekk'],
    related: ['friluft', 'barneklaer', 'lopesko'],
    categoryLinks: ['Friluft og tur', 'Hobby og leker'],
  },
  {
    slug: 'massasjestol',
    label: 'massasjestol',
    title: landingTitle('massasjestol'),
    h1: landingH1('massasjestol'),
    description: 'Tilbud på massasjestol. Mål, vekt og funksjoner står hos butikken, og prisen kan endre seg.',
    intro: 'Massasjestoler som er publisert som deals vises her. Mindre massasjeprodukter, som tøfler og puter, er ikke med. Sjekk mål og om stolen må monteres.',
    terms: ['massasjestol'],
    related: ['sofa', 'lamper'],
    categoryLinks: ['Hjem og hage'],
  },
  {
    slug: 'dataspill',
    label: 'dataspill',
    title: landingTitle('dataspill'),
    h1: landingH1('dataspill'),
    description: 'Tilbud på dataspill til PlayStation, Nintendo og Xbox. Caps, klær og krus med spillmotiv er ikke med.',
    intro: 'Her er spill til PlayStation, Nintendo Switch og Xbox som ligger ute som tilbud. Klær, bamser og annet merchandise matcher ikke. Sjekk plattform og språk hos butikken.',
    terms: ['playstation 5', 'playstation 4', 'nintendo switch', 'xbox'],
    exclude: ['caps', 'pysjamas', 'sokker', 'bamse', 'krus', 'termoflaske', 't skjorte', 'lue'],
    related: ['hodetelefoner', 'lego'],
    categoryLinks: ['Hobby og leker', 'Elektronikk'],
  },
]

export type MatchableDeal = {
  name: string
  brand?: string | null
  category: string
  merchant?: string
}

export function topicPath(slug: string) {
  return `/tilbud/${slug}`
}

export function topicBySlug(slug: string) {
  return topicLandings.find((landing) => landing.slug === slug) ?? null
}

export function dealsForTopic<T extends MatchableDeal>(deals: T[], landing: TopicLanding) {
  return deals.filter((deal) => dealMatchesTopic(deal, landing))
}

export function indexableTopics<T extends MatchableDeal>(deals: T[]) {
  return topicLandings.filter((landing) => dealsForTopic(deals, landing).length >= MIN_INDEXABLE_DEALS)
}

export function isTopicIndexable(matchCount: number) {
  return matchCount >= MIN_INDEXABLE_DEALS
}

export function relatedTopics(landing: TopicLanding) {
  return (landing.related ?? [])
    .map((slug) => topicBySlug(slug))
    .filter((item): item is TopicLanding => item != null)
}

export function topicFaqs(landing: TopicLanding): TopicFaq[] {
  return [
    {
      question: `Hvordan finner DealRadar tilbud på ${landing.label}?`,
      answer: 'Vi leser produktfeeder fra butikker vi har avtale med, og publiserer bare varer med en ekte sporingslenke og et prisfall som holder DealRadars terskel. Listen på denne siden er de treffene som matcher søket akkurat nå.',
    },
    {
      question: 'Kan prisene endre seg etter at jeg har sett dem her?',
      answer: 'Ja. Pris og lager kommer fra butikkens feed og kan være endret når du klikker deg videre. Sjekk alltid sluttprisen i kassen.',
    },
    {
      question: 'Er lenkene til butikken reklame?',
      answer: 'Ja. «Til butikken» er en annonselenke. Handler du etter å ha klikket, kan DealRadar få provisjon. Det koster ikke ekstra for deg, og lenken er merket.',
    },
  ]
}

export function topicSnapshotLine(count: number, maxDiscount: number) {
  const tilbud = count === 1 ? '1 tilbud' : `${count} tilbud`
  if (count === 0) return 'Ingen treff akkurat nå.'
  if (maxDiscount > 0) return `${tilbud} akkurat nå, opptil ${maxDiscount} % rabatt`
  return `${tilbud} akkurat nå`
}

function dealMatchesTopic(deal: MatchableDeal, landing: TopicLanding) {
  const haystack = fold(`${deal.name} ${deal.brand ?? ''} ${deal.category}`)
  if (landing.exclude?.some((term) => hasTerm(haystack, term))) return false

  const merchantHit = Boolean(
    deal.merchant && landing.merchants?.some((merchant) => fold(deal.merchant ?? '').includes(fold(merchant))),
  )
  if (merchantHit) {
    if (landing.category && deal.category !== landing.category && !landing.terms.some((term) => hasTerm(haystack, term))) {
      return false
    }
    return true
  }

  if (landing.category && deal.category !== landing.category) return false
  if (landing.categories && !landing.categories.includes(deal.category)) return false
  if (landing.terms.length === 0) return Boolean(landing.category || landing.categories)
  return landing.terms.some((term) => hasTerm(haystack, term))
}

function hasTerm(foldedText: string, term: string) {
  const needle = fold(term)
  if (!needle) return false
  if (needle.includes(' ')) return foldedText.includes(needle)
  return foldedText.split(' ').some((word) => wordMatches(word, needle))
}

function wordMatches(word: string, needle: string) {
  if (needle === 'ski' && (word === 'skinn' || word.startsWith('skinn') || word === 'skifer' || word === 'skinke')) {
    return false
  }
  return word === needle || (needle.length >= 3 && (word.startsWith(needle) || word.endsWith(needle)))
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
