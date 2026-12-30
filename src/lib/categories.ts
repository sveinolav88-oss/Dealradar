export const CATALOG_CATEGORIES = [
  'Vintersport',
  'Klær og sko',
  'Friluft og tur',
  'Sport og trening',
  'Baby og barn',
  'Hjem og hage',
  'Verktøy',
  'Hobby og leker',
  'Dyr',
  'Skjønnhet og personlig pleie',
  'Elektronikk',
  'Annet',
] as const

export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number]

const MERCHANT_DEFAULTS: Record<string, CatalogCategory> = {
  'aktivvinter.no': 'Vintersport',
  'kule sokker': 'Klær og sko',
  'satana.no': 'Klær og sko',
  'solarcamp.no': 'Hjem og hage',
  'bymoller no': 'Hjem og hage',
  'ritohobby.no': 'Hobby og leker',
  'byhappyme.com': 'Baby og barn',
  'dogsome.no': 'Dyr',
  'utefugl.no': 'Dyr',
  'hund i norge': 'Dyr',
  'dyrebutikk.no': 'Dyr',
  'dog gone smart': 'Dyr',
  'buddys choice': 'Dyr',
  'australian bodycare': 'Skjønnhet og personlig pleie',
  'staybeautiful': 'Skjønnhet og personlig pleie',
  'cana care': 'Skjønnhet og personlig pleie',
  'bobohome.no': 'Hjem og hage',
  'dibea': 'Hjem og hage',
  'proshop.no': 'Elektronikk',
  'akvaristikk': 'Dyr',
  'army star': 'Klær og sko',
  'barlife': 'Hjem og hage',
  'beslagsmanden': 'Verktøy',
  'bymagnet': 'Hjem og hage',
  'byravn': 'Klær og sko',
  'carls nu': 'Verktøy',
  'diving 2000': 'Sport og trening',
  'fuglebutikken': 'Dyr',
  'gamedog': 'Dyr',
  'gnagerbutikken': 'Dyr',
  'idmerke': 'Dyr',
  'katt i norge': 'Dyr',
  'krisesikker': 'Hjem og hage',
  'kronch': 'Dyr',
  'marina miracle': 'Skjønnhet og personlig pleie',
  'nattelyst': 'Hjem og hage',
  'nordiskpuls': 'Hjem og hage',
  'reptil': 'Dyr',
  'retrofootball': 'Sport og trening',
  'sportshund': 'Dyr',
  'tropehagen': 'Dyr',
  'vstarcam': 'Elektronikk',
  'watertrade': 'Hjem og hage',
  'globaltools': 'Verktøy',
  'nordliva': 'Hjem og hage',
  '99 skulpturer': 'Hjem og hage',
  'cherry vintage': 'Klær og sko',
  'collagenprolenk': 'Dyr',
  'illux': 'Hjem og hage',
  'rubio': 'Hjem og hage',
  'wonder living': 'Hjem og hage',
  'familiebutikken': 'Baby og barn',
  'min-lille-kjaere': 'Baby og barn',
  'min lille kjaere': 'Baby og barn',
  'inkclub': 'Elektronikk',
  'home-tex': 'Hjem og hage',
  'home tex': 'Hjem og hage',
  'biopeiser': 'Hjem og hage',
  'wine store': 'Hjem og hage',
  'supernerds': 'Hobby og leker',
  'billigmarkedet': 'Hobby og leker',
  'aigi time': 'Klær og sko',
  'plakatbar': 'Hjem og hage',
  'kahoy': 'Hjem og hage',
  'festmagasinet': 'Hobby og leker',
  'strompe': 'Klær og sko',
  'strømpe': 'Klær og sko',
  'jm band': 'Annet',
  'pashminawear': 'Klær og sko',
  'didriksons': 'Klær og sko',
}

/**
 * Partner-ads stamps audience labels such as DYREEIER on every row of a feed.
 * They are not product categories. `dyre` would otherwise prefix-match them
 * and send socks to Dyr.
 */
const GENERIC_FEED_LABELS = new Set(['dyreeier', 'dyreeiere'])

const RULES: { category: CatalogCategory; terms: string[] }[] = [
  // Before Klær: "skole…" would otherwise prefix-match "sko".
  { category: 'Annet', terms: ['skoleutstyr'] },
  { category: 'Vintersport', terms: ['ski', 'snowboard', 'skoyte', 'langrenn', 'alpint', 'slalom', 'snow', 'skistav', 'pulk'] },
  { category: 'Friluft og tur', terms: ['friluft', 'telt', 'sovepose', 'ryggsekk', 'regnjakke', 'regnbukse', 'regntoy', 'regnsett', 'vandring', 'turutstyr', 'primus', 'stormkjokken', 'handkle', 'towel'] },
  { category: 'Baby og barn', terms: ['baby', 'barne', 'smokk', 'bleie', 'spedbarn', 'barnevogn', 'nyfodt', 'smokkekjede'] },
  { category: 'Dyr', terms: ['hund', 'katt', 'fugl', 'due', 'dyre', 'halsband', 'fuglemater', 'valp', 'kennel', 'dyrefor', 'akvari', 'reptil', 'gnager'] },
  { category: 'Hobby og leker', terms: ['garn', 'strikk', 'hekle', 'hobby', 'leke', 'spill', 'puslespill', 'maling', 'perle', 'kosedyr', 'pipedyr', 'rasleboks', 'symaskin', 'scrapbook'] },
  { category: 'Skjønnhet og personlig pleie', terms: ['sminke', 'parfyme', 'hudpleie', 'kroppspleie', 'harpleie', 'hodebunn', 'intim', 'fotpleie', 'deodorant', 'ansiktspleie', 'barbering', 'sjampo', 'shampoo', 'neglelakk', 'ansiktskrem'] },
  { category: 'Sport og trening', terms: ['trening', 'fotball', 'fodbold', 'sykkel', 'loping', 'fitness', 'yoga'] },
  // Before Hjem: "home" is a broad English word, and a named power tool should stay a tool.
  { category: 'Verktøy', terms: ['verktoy', 'skrutrekker', 'borrmaskin', 'vinkelsliper', 'stikksag', 'sirkelsag', 'muttertrekker', 'slipeark'] },
  { category: 'Hjem og hage', terms: ['solcelle', 'hage', 'lampe', 'lyslenke', 'fontene', 'powerbank', 'interior', 'mobel', 'kjokken', 'kitchen', 'home', 'hjem', 'pute', 'massasje', 'stovsuger', 'dekorasjon', 'seng', 'madrass', 'dyne', 'sove', 'sovn', 'oppvarming', 'skulptur', 'peis'] },
  { category: 'Klær og sko', terms: ['sokk', 'sko', 'jakke', 'bukse', 'genser', 'tskjorte', 'skjorte', 'shirt', 'tee', 'kjole', 'skjort', 'lue', 'vott', 'hanske', 'jeans', 'hettegenser', 'dress', 'undertoy', 'troye', 'cardigan', 'shorts', 'toj', 'klaer', 'tights', 'legging', 'vest', 'mellomlag', 'sweater', 'termose', 'sandal', 'stillong', 'parkas'] },
  { category: 'Elektronikk', terms: ['elektronikk', 'pc', 'laptop', 'baerbar', 'macbook', 'datamaskin', 'mobil', 'telefon', 'smartphone', 'nettbrett', 'hodetelefon', 'headset', 'oreprop', 'kamera', 'printer', 'blekk', 'router', 'nettverk', 'harddisk', 'ssd', 'prosessor', 'hovedkort', 'grafikkort', 'tastatur', 'konsoll', 'playstation', 'xbox', 'nintendo', 'antivirus', 'smartklokke', 'smartwatch', 'hoyttaler', 'soundbar', 'projektor', 'drone', 'minnekort', 'monitor', 'tv', 'lader'] },
]

export function normalizeCatalogCategory(input: {
  name: string
  brand?: string | null
  merchant: string
  category?: string | null
}): CatalogCategory {
  const fallback = merchantDefault(input.merchant)
  // Dogsome's category field is a tag cloud (Friluftsliv, DYREEIER, tur).
  // Those tags classify dog gear as Friluft og tur before the shop default.
  if (fold(input.merchant).includes('dogsome')) return fallback ?? 'Dyr'
  // "Home Shirt" would match the Hjem term "home" before Sport.
  if (fold(input.merchant).includes('retrofootball')) return fallback ?? 'Sport og trening'
  // Party makeup such as "TV Paint Stick" would otherwise match Elektronikk.
  if (fold(input.merchant).includes('festmagasin')) return fallback ?? 'Hobby og leker'

  const rawCategory = (input.category ?? '').trim()
  const usefulCategory = categoryIsProductName(rawCategory, input.name) ? '' : rawCategory
  const productText = `${input.brand ?? ''} ${input.name}`

  // Pet-themed socks are still socks. Hund/Katt/Fugl tags on this feed are prints.
  if (fold(input.merchant).includes('kule sokker') && (textHasCategory(productText, 'Klær og sko') || textHasCategory(usefulCategory, 'Klær og sko'))) {
    return 'Klær og sko'
  }

  const fromCategory = classifyText(usefulCategory)
  if (fromCategory) return fromCategory

  const fromProduct = classifyText(productText)
  if (fromProduct === 'Klær og sko' && isAktivVinter(input.merchant) && isWinterGarment(productText)) {
    return 'Vintersport'
  }
  if (fromProduct) return fromProduct

  return fallback ?? 'Annet'
}

function merchantDefault(merchant: string): CatalogCategory | null {
  const merchantKey = fold(merchant)
  const match = Object.entries(MERCHANT_DEFAULTS).find(([key]) => merchantKey.includes(fold(key)))
  return match?.[1] ?? null
}

function textHasCategory(text: string, category: CatalogCategory) {
  return RULES.find((rule) => rule.category === category)?.terms.some((term) => hasTerm(text, term)) ?? false
}

export function categoryFromSlug(slug: string): CatalogCategory | null {
  return CATALOG_CATEGORIES.find((category) => fold(category).replace(/ /g, '-') === slug) ?? null
}

function classifyText(text: string): CatalogCategory | null {
  if (!text.trim()) return null
  for (const rule of RULES) {
    if (rule.terms.some((term) => hasTerm(text, term))) return rule.category
  }
  return null
}

export function categoryIsProductName(category: string, name: string) {
  const foldedCategory = fold(category)
  const foldedName = fold(name)
  if (!foldedCategory || ['annet', 'other', 'ukategorisert', 'uncategorized'].includes(foldedCategory)) return true
  if (foldedCategory === foldedName) return true
  if (foldedName.startsWith(foldedCategory) || foldedCategory.startsWith(foldedName)) return true
  const categoryTokens = new Set(foldedCategory.split(' ').filter((token) => token.length > 2))
  const nameTokens = foldedName.split(' ').filter((token) => token.length > 2)
  if (!nameTokens.length || !categoryTokens.size) return false
  const overlap = nameTokens.filter((token) => categoryTokens.has(token)).length / nameTokens.length
  return overlap >= 0.6
}

function isAktivVinter(merchant: string) {
  return fold(merchant).includes('aktivvinter')
}

function isWinterGarment(text: string) {
  if (hasTerm(text, 'regn')) return false
  return ['jakke', 'bukse', 'vest', 'mellomlag', 'undertoy', 'troye', 'genser', 'sweater', 'tights', 'dress', 'termose', 'stillong', 'parkas'].some((term) => hasTerm(text, term))
}

function hasTerm(text: string, term: string) {
  const needle = fold(term)
  if (!needle) return false
  return classificationWords(text).some((word) => wordMatches(word, needle))
}

/** "ski" is a prefix of "skinn" (leather), which is not a winter-sport word. */
function wordMatches(word: string, needle: string) {
  if (needle === 'ski' && (word === 'skinn' || word.startsWith('skinn') || word === 'skifer' || word === 'skinke' || word === 'skisse' || word === 'skilt')) {
    return false
  }
  return word === needle
    || (needle.length >= 3 && word.startsWith(needle))
    || (needle.length >= 4 && word.endsWith(needle))
}

function classificationWords(text: string) {
  const words = fold(text).split(' ').filter(Boolean)
  const kept: string[] = []
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index]
    if (GENERIC_FEED_LABELS.has(word)) continue
    if (word === 'dyre' && words[index + 1] === 'eier') {
      index += 1
      continue
    }
    kept.push(word)
  }
  return kept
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
