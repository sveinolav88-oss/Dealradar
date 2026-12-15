export const MIN_INDEXABLE_DEALS = 3

export type TopicLanding = {
  slug: string
  title: string
  h1: string
  description: string
  intro: string
  terms: string[]
  /** Shops whose published products belong on this page even without a keyword hit. */
  merchants?: string[]
  /** When set, keyword terms match only inside this catalog category. */
  category?: string
}

export const topicLandings: TopicLanding[] = [
  {
    slug: 'vinterjakker',
    title: 'Vinterjakker på tilbud',
    h1: 'Vinterjakker på tilbud',
    description: 'Dunjakker, parkas og skijakker som passerer DealRadar Score hos godkjente butikker.',
    intro: 'Her samler vi vinterjakker fra partnerfeedene som har et dokumentert prisfall og en ekte affiliate-lenke. Vi viser butikkens egen førpris, ikke et tall vi har funnet på. Utvalget endres når feedene oppdateres.',
    terms: ['jakke', 'parkas', 'dunjakke', 'skijakke', 'vinterjakke'],
  },
  {
    slug: 'ski-og-skiutstyr',
    title: 'Ski og skiutstyr på tilbud',
    h1: 'Ski og skiutstyr på tilbud',
    description: 'Ski, staver, skisko og annet skiutstyr som DealRadar vurderer som et reelt tilbud.',
    intro: 'Siden viser ski og skiutstyr fra aktive partnerbutikker. Et tilbud kommer med bare når prisen og lagerstatusen holder mål for DealRadar Score. Sjekk alltid størrelse og binding hos butikken før du kjøper.',
    terms: ['ski', 'snowboard', 'skistav', 'skisko', 'langrenn', 'alpint', 'slalom'],
  },
  {
    slug: 'hundeutstyr',
    title: 'Hundeutstyr på tilbud',
    h1: 'Hundeutstyr på tilbud',
    description: 'Utstyr til hund fra partnerbutikker, filtrert med DealRadar Score.',
    intro: 'Her er hundeutstyr som ligger i feedene akkurat nå og som har en gyldig sporingslenke. Vi tar ikke med varer bare fordi de har en høy førpris. Se lagerstatus og innhold hos butikken.',
    terms: ['hund', 'hunde', 'valp', 'bånd', 'sele', 'halsbånd', 'hundeseng', 'kobbel', 'leiebånd', 'hundesele', 'kennel'],
    merchants: ['dogsome'],
    category: 'Dyr',
  },
  {
    slug: 'barneklaer',
    title: 'Barneklær på tilbud',
    h1: 'Barneklær på tilbud',
    description: 'Jakker, bukser og sett til barn som passerer DealRadar sin terskel.',
    intro: 'Barneklær fra partnerfeedene samles her når navnet tyder på barn eller junior og tilbudet er publisert. Størrelse varierer mellom butikker, så sjekk målene før kjøp. Vi viser én rad per produkt når flere størrelser har samme pris.',
    terms: ['barn', 'junior', 'barne'],
  },
  {
    slug: 'sokker',
    title: 'Sokker på tilbud',
    h1: 'Sokker på tilbud',
    description: 'Sokker fra partnerbutikker som DealRadar publiserer som tilbud.',
    intro: 'Sokketilbudene kommer fra godkjente produktfeeder. Vi publiserer bare rader med affiliate-lenke og en score over terskelen. Farge og størrelse kan ligge samlet på ett kort.',
    terms: ['sokk'],
  },
  {
    slug: 'friluft',
    title: 'Friluftsutstyr på tilbud',
    h1: 'Friluftsutstyr på tilbud',
    description: 'Regntøy, turutstyr og annet friluft som er vurdert av DealRadar.',
    intro: 'Friluftssiden viser produkter i kategorien Friluft og tur, pluss treff på regntøy og turutstyr i navnet. Prisene er hentet fra partnerfeedene. Et stort prosenttall alene er ikke nok til å bli liggende her.',
    terms: ['friluft', 'regnjakke', 'regnbukse', 'regntoy', 'telt', 'ryggsekk', 'sovepose'],
  },
  {
    slug: 'sport',
    title: 'Sport og trening på tilbud',
    h1: 'Sport og trening på tilbud',
    description: 'Treningstøy og sportsutstyr som passerer DealRadar Score.',
    intro: 'Her ligger sport og trening fra partnerbutikkene når produktet er publisert som deal. Vi oppdaterer listen fra feedene, ikke fra en manuell salgsliste. Sjekk størrelse og bruksområde hos butikken.',
    terms: ['trening', 'fotball', 'sykkel', 'fitness', 'yoga', 'tights'],
  },
]

export type MatchableDeal = {
  name: string
  brand?: string | null
  category: string
  merchant?: string
}

export function dealsForTopic<T extends MatchableDeal>(deals: T[], landing: TopicLanding) {
  return deals.filter((deal) => {
    if (deal.merchant && landing.merchants?.some((merchant) => fold(deal.merchant ?? '').includes(fold(merchant)))) return true
    if (landing.category && deal.category !== landing.category) return false
    const haystack = fold(`${deal.name} ${deal.brand ?? ''} ${deal.category}`)
    return landing.terms.some((term) => hasTerm(haystack, term))
  })
}

export function indexableTopics<T extends MatchableDeal>(deals: T[]) {
  return topicLandings.filter((landing) => dealsForTopic(deals, landing).length >= MIN_INDEXABLE_DEALS)
}

function hasTerm(foldedText: string, term: string) {
  const needle = fold(term)
  if (!needle) return false
  return foldedText.split(' ').some((word) => word === needle || (needle.length >= 3 && (word.startsWith(needle) || word.endsWith(needle))))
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
