import { CATALOG_CATEGORIES, type CatalogCategory } from './categories'

/**
 * The snapshot keeps the catalog category, not the feed's own category path.
 * Groups below are read from the product name and brand. A few shops that only
 * sell one kind of animal fill in the pet group when the name never says it.
 */
export const OTHER_SUBCATEGORY = 'Annet'

const MIN_TERM = 4

const RULES: Record<CatalogCategory, { label: string; terms: string[] }[]> = {
  'Dyr': [
    { label: 'Hund', terms: ['hund', 'dog', 'valp', 'halsband', 'kobbel', 'kennel', 'hurtta', 'dogsome', 'airdog', 'rukka', 'catago'] },
    { label: 'Katt', terms: ['katt', 'cat', 'kattedo'] },
    { label: 'Fugl', terms: ['fugl', 'fuglemater', 'duefor', 'dueblanding'] },
    { label: 'Akvarium', terms: ['akvari', 'juwel', 'lysror', 'hiflex', 'reflektor'] },
    { label: 'Reptil', terms: ['reptil', 'terrari', 'gekko'] },
    { label: 'Gnager', terms: ['gnager', 'hamster', 'kanin', 'marsvin'] },
  ],
  'Vintersport': [
    { label: 'Jakker', terms: ['jakke', 'jacket', 'parkas'] },
    { label: 'Bukser', terms: ['bukse'] },
    { label: 'Sko', terms: ['sko', 'stovle', 'boot', 'sandal'] },
    { label: 'Hjelm', terms: ['hjelm'] },
    { label: 'Ski og sett', terms: ['ski', 'snowboard', 'alpint', 'langrenn', 'skistav', 'skisett'] },
    { label: 'Mellomlag', terms: ['mellomlag', 'undertoy', 'undertr', 'fleece', 'genser', 'vest'] },
    { label: 'Tilbehør', terms: ['solbrille', 'hanske', 'vott', 'lue', 'sokk', 'belte'] },
  ],
  'Klær og sko': [
    { label: 'Sokker', terms: ['sokk', 'ankelsokk'] },
    { label: 'Skjorter', terms: ['skjorte', 'tskjorte'] },
    { label: 'Shorts', terms: ['shorts'] },
    { label: 'Jakker', terms: ['jakke', 'jacket', 'parkas'] },
    { label: 'Bukser', terms: ['bukse'] },
    { label: 'Sko', terms: ['sko', 'sandal', 'stovle'] },
    { label: 'Gensere', terms: ['genser', 'hettegenser', 'cardigan', 'troye'] },
  ],
  'Friluft og tur': [
    { label: 'Regntøy', terms: ['regnjakke', 'regnbukse', 'regntoy', 'regnsett', 'rain'] },
    { label: 'Sekker', terms: ['ryggsekk', 'sekk'] },
    { label: 'Turbukser', terms: ['turbukse'] },
    { label: 'Håndklær', terms: ['handkle', 'towel'] },
  ],
  'Hjem og hage': [
    { label: 'Servise', terms: ['tallerken', 'skal', 'ramekin', 'krus', 'glass', 'kopp', 'kantine', 'brodkurv', 'asjett'] },
    { label: 'Kjøkken', terms: ['kniv', 'kjele', 'gryte', 'panne', 'kasserolle', 'skjaerebrett'] },
    { label: 'Servering', terms: ['serveringsbrett', 'brett', 'vinkjoler', 'jigger', 'askebeger', 'dispenser', 'karaffel'] },
    { label: 'Møbler', terms: ['hylle', 'stol', 'bord', 'seng', 'sofa', 'massasje'] },
    { label: 'Rengjøring', terms: ['stovsuger'] },
    { label: 'Tekstil', terms: ['teppe', 'pute', 'dyne', 'handkle', 'duk'] },
    { label: 'Belysning', terms: ['lampe', 'lyslenke'] },
  ],
  'Verktøy': [
    { label: 'Slipeutstyr', terms: ['slipe', 'sliperondell', 'vinkelsliper'] },
    { label: 'Sag og bor', terms: ['stikksag', 'sirkelsag', 'borrmaskin'] },
    { label: 'Håndverktøy', terms: ['skrutrekker', 'hammer', 'tang', 'multiverktoy'] },
  ],
  'Sport og trening': [
    { label: 'Sykkel', terms: ['sykkel'] },
    { label: 'Fotball', terms: ['fotball', 'fodbold'] },
    { label: 'Løping', terms: ['lopesko', 'loping'] },
    { label: 'Trening', terms: ['trening', 'yoga', 'fitness'] },
  ],
  'Baby og barn': [
    { label: 'Smokker', terms: ['smokk'] },
    { label: 'Bleier', terms: ['bleie'] },
    { label: 'Barnevogn', terms: ['barnevogn'] },
    { label: 'Babyklær', terms: ['sparkebukse', 'pysj'] },
  ],
  'Skjønnhet og personlig pleie': [
    { label: 'Hudpleie', terms: ['hudpleie', 'krem', 'serum', 'cleanser', 'rens'] },
    { label: 'Hår', terms: ['sjampo', 'shampoo', 'harpleie'] },
    { label: 'Sminke', terms: ['sminke', 'neglelakk', 'mascara'] },
  ],
  'Elektronikk': [
    { label: 'Kamera', terms: ['kamera'] },
    { label: 'Datamaskin', terms: ['laptop', 'baerbar', 'macbook'] },
    { label: 'Lyd', terms: ['hodetelefon', 'hoyttaler', 'headset', 'oreprop'] },
    { label: 'Nettverk', terms: ['router', 'nettverk'] },
  ],
  'Hobby og leker': [
    { label: 'Garn', terms: ['garn', 'strikk', 'hekle'] },
    { label: 'Leker', terms: ['leke', 'kosedyr'] },
    { label: 'Spill', terms: ['puslespill', 'spill'] },
  ],
  'Annet': [],
}

const SPECIALISTS: { category: CatalogCategory; needle: string; label: string }[] = [
  { category: 'Dyr', needle: 'dogsome', label: 'Hund' },
  { category: 'Dyr', needle: 'dog gone smart', label: 'Hund' },
  { category: 'Dyr', needle: 'hund i norge', label: 'Hund' },
  { category: 'Dyr', needle: 'gamedog', label: 'Hund' },
  { category: 'Dyr', needle: 'kronch', label: 'Hund' },
  { category: 'Dyr', needle: 'buddys choice', label: 'Hund' },
  { category: 'Dyr', needle: 'katt i norge', label: 'Katt' },
  { category: 'Dyr', needle: 'fuglebutikken', label: 'Fugl' },
  { category: 'Dyr', needle: 'utefugl', label: 'Fugl' },
  { category: 'Dyr', needle: 'akvaristikk', label: 'Akvarium' },
  { category: 'Dyr', needle: 'reptil', label: 'Reptil' },
  { category: 'Dyr', needle: 'gnagerbutikken', label: 'Gnager' },
]

const KNOWN_LABELS = new Set<string>([OTHER_SUBCATEGORY])
for (const rules of Object.values(RULES)) {
  for (const rule of rules) KNOWN_LABELS.add(rule.label)
}

export function isSubcategoryLabel(value: string) {
  return KNOWN_LABELS.has(value)
}

export function isSubcategoryFor(category: string, value: string) {
  if (!isCatalogCategory(category)) return false
  if (value === OTHER_SUBCATEGORY) return true
  return RULES[category].some((rule) => rule.label === value)
}

export function subcategoryLabels(category: string) {
  if (!isCatalogCategory(category)) return []
  return [...RULES[category].map((rule) => rule.label), OTHER_SUBCATEGORY]
}

export function subcategoryOf(deal: { name: string; category: string; brand?: string | null; merchant: string }) {
  if (!isCatalogCategory(deal.category)) return OTHER_SUBCATEGORY
  const rules = RULES[deal.category]
  const words = tokenize(`${deal.brand ?? ''} ${deal.name}`)
  for (const rule of rules) {
    if (rule.terms.some((term) => words.some((word) => wordHits(word, foldText(term))))) return rule.label
  }
  const merchant = foldText(deal.merchant)
  for (const specialist of SPECIALISTS) {
    if (specialist.category === deal.category && merchant.includes(foldText(specialist.needle))) return specialist.label
  }
  return OTHER_SUBCATEGORY
}

export function foldText(value: string) {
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

function isCatalogCategory(value: string): value is CatalogCategory {
  return (CATALOG_CATEGORIES as readonly string[]).includes(value)
}

function tokenize(value: string) {
  return foldText(value).split(' ').filter(Boolean)
}

function wordHits(word: string, term: string) {
  if (!word || !term) return false
  if (term === 'sko') return shoeHit(word)
  if (term === 'hund') return word === 'hund' || (word.startsWith('hund') && !word.startsWith('hundre'))
  if (term === 'katt') return (word === 'katt' || word.startsWith('katt')) && !word.startsWith('kategori')
  if (term === 'cat') return word === 'cat' || word === 'cats'
  if (term === 'dog') return word === 'dog' || word.startsWith('dog') || word.endsWith('dog')
  if (term === 'ski') return word === 'ski' || word.startsWith('ski')
  if (term === 'fugl') return word === 'fugl' || word.startsWith('fugl')
  if (term === 'lue') return word === 'lue' || word.endsWith('lue')
  if (term === 'vest') return word === 'vest' || word.endsWith('vest')
  if (word === term) return true
  if (term.length < MIN_TERM) return false
  return word.startsWith(term)
    || word.endsWith(term)
    || word.endsWith(`${term}r`)
    || word.endsWith(`${term}er`)
    || (term.length >= 5 && word.includes(term))
}

function shoeHit(word: string) {
  if (word.startsWith('skj') || word.startsWith('skole')) return false
  return word === 'sko' || word.startsWith('sko') || word.endsWith('sko')
}
