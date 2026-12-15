import { CATALOG_CATEGORIES, type CatalogCategory } from './categories'

export type CategoryCopy = {
  title: string
  description: string
  intro: string
}

const COPY: Record<CatalogCategory, CategoryCopy> = {
  'Vintersport': {
    title: 'Vintersport på tilbud',
    description: 'Ski, snowboard og vinterklær fra butikkene DealRadar følger. Pris og rabatt kommer fra butikkens egen feed.',
    intro: 'Her er vintersportutstyr som er publisert nå. Se størrelse og lager hos butikken før du kjøper.',
  },
  'Klær og sko': {
    title: 'Klær og sko på tilbud',
    description: 'Jakker, sko og sokker fra partnerbutikkene, med prisen slik den står i feeden akkurat nå.',
    intro: 'Klær og sko fra butikkene vi følger. Samme modell i flere størrelser eller farger vises som ett kort.',
  },
  'Friluft og tur': {
    title: 'Friluft og tur på tilbud',
    description: 'Telt, sekker, regntøy og annet turutstyr fra butikkene DealRadar følger.',
    intro: 'Utstyr til tur og friluftsliv som ligger ute nå. Sjekk mål og innhold hos butikken.',
  },
  'Sport og trening': {
    title: 'Sport og trening på tilbud',
    description: 'Trenings- og sportsutstyr med pris fra partnerbutikkene.',
    intro: 'Sport og trening som er publisert nå. Størrelse og lagerstatus står hos butikken.',
  },
  'Baby og barn': {
    title: 'Baby og barn på tilbud',
    description: 'Utstyr og klær til baby og barn fra partnerbutikkene, når feedene har noe å vise.',
    intro: 'Varer til baby og barn. Sjekk alder og størrelse hos butikken før du handler.',
  },
  'Hjem og hage': {
    title: 'Hjem og hage på tilbud',
    description: 'Produkter til hjem og hage fra butikkene DealRadar følger.',
    intro: 'Lamper, hage og andre hjemmevarer som er publisert nå. Prisen er butikkens egen.',
  },
  'Verktøy': {
    title: 'Verktøy på tilbud',
    description: 'Verktøy og jernvare fra butikkene DealRadar følger.',
    intro: 'Verktøy som er publisert nå. Sjekk mål og lager hos butikken før du kjøper.',
  },
  'Hobby og leker': {
    title: 'Hobby og leker på tilbud',
    description: 'Garn, hobby og leker fra partnerbutikkene.',
    intro: 'Hobby og leker fra feedene. Flere farger av samme vare samles på ett kort når vi kjenner dem igjen.',
  },
  'Dyr': {
    title: 'Dyreutstyr på tilbud',
    description: 'Utstyr til hund, katt og fugl fra butikkene DealRadar følger.',
    intro: 'Her er dyreutstyr som ligger ute nå, med pris fra butikken og rabatt mot den oppgitte førprisen.',
  },
  'Skjønnhet og personlig pleie': {
    title: 'Skjønnhet og personlig pleie på tilbud',
    description: 'Hudpleie, sminke og personlig pleie fra partnerbutikkene.',
    intro: 'Skjønnhet og personlig pleie som er publisert nå. Se innhold og pris hos butikken før du handler.',
  },
  'Elektronikk': {
    title: 'Elektronikk på tilbud',
    description: 'PC, mobil, lyd og annet elektronikk fra butikkene DealRadar følger.',
    intro: 'Elektronikk som er publisert nå. Sjekk modell og lager hos butikken før du kjøper.',
  },
  'Annet': {
    title: 'Andre tilbud',
    description: 'Tilbud som ikke passer i de andre kategoriene.',
    intro: 'Varer vi ikke har plassert i en tydeligere kategori. Pris og butikk står på kortet.',
  },
}

export function categoryCopy(category: CatalogCategory): CategoryCopy {
  return COPY[category]
}

export function categoriesWithDeals<T extends { category: string }>(deals: T[]) {
  const present = new Set(deals.map((deal) => deal.category))
  return CATALOG_CATEGORIES.filter((category) => present.has(category))
}
