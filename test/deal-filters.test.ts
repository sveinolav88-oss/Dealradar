import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildListing, toListingCard, type CatalogItem } from '../src/lib/deal-filters'
import {
  DEFAULT_LISTING_QUERY,
  parseListingQuery,
  parseMoney,
  scopeListingQuery,
  serializeListingQuery,
} from '../src/lib/listing-query'

const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2'

function item(overrides: Partial<CatalogItem> & Pick<CatalogItem, 'id' | 'name'>): CatalogItem {
  return {
    merchant: 'Butikk',
    category: 'Dyr',
    currentPrice: 100,
    referencePrice: 200,
    score: { score: 70, label: 'GOOD', reasons: ['50% under oppgitt referansepris', 'Begrenset prishistorikk'] },
    affiliateUrl,
    ...overrides,
  }
}

test('default best-deal list keeps merchant diversity and a capped count', () => {
  const deals = [
    item({ id: '1', name: 'A1', merchant: 'A', score: { score: 40 } }),
    item({ id: '2', name: 'A2', merchant: 'A', score: { score: 30 } }),
    item({ id: '3', name: 'A3', merchant: 'A', score: { score: 20 } }),
    item({ id: '4', name: 'B1', merchant: 'B', score: { score: 10 } }),
  ]
  const listing = buildListing(deals, DEFAULT_LISTING_QUERY, { diverseLimit: 10 })
  assert.deepEqual(listing.deals.map((deal) => deal.merchant), ['A', 'A', 'B', 'A'])
  assert.equal(listing.capped, false)
  assert.equal(listing.matched, 4)

  const capped = buildListing(deals, DEFAULT_LISTING_QUERY, { diverseLimit: 2 })
  assert.equal(capped.deals.length, 2)
  assert.equal(capped.capped, true)
  assert.equal(capped.hasMore, false)
  assert.equal(capped.matched, 4)
})

test('a store filter or another sort drops the diversity caps', () => {
  const deals = [
    item({ id: '1', name: 'A1', merchant: 'A', score: { score: 40 }, currentPrice: 40 }),
    item({ id: '2', name: 'A2', merchant: 'A', score: { score: 30 }, currentPrice: 30 }),
    item({ id: '3', name: 'A3', merchant: 'A', score: { score: 20 }, currentPrice: 20 }),
    item({ id: '4', name: 'B1', merchant: 'B', score: { score: 10 }, currentPrice: 10 }),
  ]
  const stored = buildListing(deals, { ...DEFAULT_LISTING_QUERY, merchants: ['A'] }, { diverseLimit: 10 })
  assert.deepEqual(stored.deals.map((deal) => deal.id), ['1', '2', '3'])

  const priced = buildListing(deals, { ...DEFAULT_LISTING_QUERY, sort: 'lavest' }, { diverseLimit: 10 })
  assert.deepEqual(priced.deals.map((deal) => deal.id), ['4', '3', '2', '1'])
  assert.equal(priced.capped, false)
})

test('filters combine on name, price, discount and several stores', () => {
  const deals = [
    item({ id: 'dog', name: 'Aspen Dog Jacket', merchant: 'A', currentPrice: 100, referencePrice: 200 }),
    item({ id: 'cat', name: 'Katteleke', merchant: 'B', currentPrice: 80, referencePrice: 100 }),
    item({ id: 'shop', name: 'Jakke', merchant: 'Hundebutikken', currentPrice: 50, referencePrice: null }),
    item({ id: 'dear', name: 'Dyrt hundedekken', merchant: 'A', currentPrice: 900, referencePrice: 1000 }),
  ]
  const listing = buildListing(deals, {
    ...DEFAULT_LISTING_QUERY,
    q: 'jacket aspen',
    minPrice: 100,
    maxPrice: 100,
    minDiscount: 50,
    merchants: ['A', 'B'],
  })
  assert.deepEqual(listing.deals.map((deal) => deal.id), ['dog'])
  assert.equal(listing.deals[0]?.affiliateUrl, affiliateUrl)
  assert.deepEqual(listing.deals[0]?.score.reasons, ['50% under oppgitt referansepris'])

  const byShopName = buildListing(deals, { ...DEFAULT_LISTING_QUERY, q: 'hundebutikken' })
  assert.equal(byShopName.matched, 0)
  const byProduct = buildListing(deals, { ...DEFAULT_LISTING_QUERY, q: 'jakke' })
  assert.deepEqual(byProduct.deals.map((deal) => deal.id), ['shop'])
})

test('category pages stay inside the category and can filter a subcategory', () => {
  const deals = [
    item({ id: 'h1', name: 'Hundeseng', category: 'Dyr', merchant: 'A' }),
    item({ id: 'h2', name: 'Hundesele', category: 'Dyr', merchant: 'A' }),
    item({ id: 'h3', name: 'Hundeleke', category: 'Dyr', merchant: 'B' }),
    item({ id: 'k1', name: 'Katteleke', category: 'Dyr', merchant: 'B' }),
    item({ id: 'k2', name: 'Katteseng', category: 'Dyr', merchant: 'C' }),
    item({ id: 'k3', name: 'Kattemat', category: 'Dyr', merchant: 'C' }),
    item({ id: 'v', name: 'Skijakke', category: 'Vintersport', merchant: 'A' }),
    item({ id: 'o', name: 'Kamera', category: 'Dyr', merchant: 'Tropehagen.no' }),
  ]
  const page = buildListing(deals, { ...DEFAULT_LISTING_QUERY, category: 'Vintersport' }, { fixedCategory: 'Dyr', diverseLimit: 100 })
  assert.equal(page.deals.some((deal) => deal.id === 'v'), false)
  assert.equal(page.matched, 7)

  const dogs = buildListing(deals, { ...DEFAULT_LISTING_QUERY, subcategory: 'Hund' }, { fixedCategory: 'Dyr' })
  assert.deepEqual(dogs.deals.map((deal) => deal.id), ['h1', 'h2', 'h3'])
  assert.deepEqual(dogs.facets.subcategories.map((option) => option.value), ['Hund', 'Katt'])
  assert.equal(dogs.facets.categories.length, 0)
  const narrowed = buildListing(deals, { ...DEFAULT_LISTING_QUERY, subcategory: 'Hund', merchants: ['A'] }, { fixedCategory: 'Dyr' })
  assert.deepEqual(narrowed.deals.map((deal) => deal.id), ['h1', 'h2'])
  assert.deepEqual(narrowed.facets.merchants.map((option) => option.value), ['A', 'B'])
})

test('subcategory choices stay hidden until two groups are large enough', () => {
  const deals = [
    item({ id: '1', name: 'Hundeseng' }),
    item({ id: '2', name: 'Hundesele' }),
    item({ id: '3', name: 'Hundeleke' }),
    item({ id: '4', name: 'Katteleke' }),
  ]
  const listing = buildListing(deals, DEFAULT_LISTING_QUERY, { fixedCategory: 'Dyr' })
  assert.deepEqual(listing.facets.subcategories, [])
})

test('sorts by discount, highest price and newest observation', () => {
  const deals = [
    item({ id: 'low', name: 'Lav', currentPrice: 180, referencePrice: 200, score: { score: 99 } }),
    item({ id: 'steep', name: 'Bratt', currentPrice: 50, referencePrice: 200, score: { score: 10 } }),
    item({ id: 'mid', name: 'Middels', currentPrice: 100, referencePrice: 200, score: { score: 20 } }),
  ]
  assert.deepEqual(buildListing(deals, { ...DEFAULT_LISTING_QUERY, sort: 'rabatt' }).deals.map((deal) => deal.id), ['steep', 'mid', 'low'])
  assert.deepEqual(buildListing(deals, { ...DEFAULT_LISTING_QUERY, sort: 'hoyest' }).deals.map((deal) => deal.id), ['low', 'mid', 'steep'])

  const fresh = [
    item({ id: 'old', name: 'Gammel', historyDays: 10, score: { score: 90 } }),
    item({ id: 'unknown', name: 'Ukjent', historyDays: 0, score: { score: 99 } }),
    item({ id: 'week', name: 'Uke', weekMove: 'new', historyDays: 1, score: { score: 40 } }),
    item({ id: 'young', name: 'Ung', historyDays: 2, score: { score: 50 } }),
  ]
  assert.deepEqual(buildListing(fresh, { ...DEFAULT_LISTING_QUERY, sort: 'nyest' }).deals.map((deal) => deal.id), ['week', 'young', 'old', 'unknown'])
})

test('an impossible price range is empty but keeps the other choices', () => {
  const deals = [item({ id: '1', name: 'Hundeseng', merchant: 'A' })]
  const listing = buildListing(deals, { ...DEFAULT_LISTING_QUERY, minPrice: 500, maxPrice: 10 })
  assert.equal(listing.priceInvalid, true)
  assert.equal(listing.matched, 0)
  assert.equal(listing.facets.merchants[0]?.value, 'A')
})

test('pages after the first do not repeat earlier deals', () => {
  const deals = Array.from({ length: 30 }, (_, index) => item({
    id: String(index + 1),
    name: `Vare ${index + 1}`,
    score: { score: 100 - index },
  }))
  const first = buildListing(deals, { ...DEFAULT_LISTING_QUERY, sort: 'lavest' }, { page: 1, pageSize: 24 })
  const second = buildListing(deals, { ...DEFAULT_LISTING_QUERY, sort: 'lavest' }, { page: 2, pageSize: 24 })
  assert.equal(first.deals.length, 24)
  assert.equal(first.hasMore, true)
  assert.equal(second.deals.length, 6)
  assert.equal(second.hasMore, false)
  assert.equal(second.deals.some((deal) => first.deals.some((earlier) => earlier.id === deal.id)), false)
})

test('listing query strings round-trip and ignore unknown values', () => {
  const parsed = parseListingQuery(new URLSearchParams('q=jakke&kat=Kl%C3%A6r+og+sko&under=Sokker&butikk=Kule+Sokker&butikk=Satana.no&fra=100&til=2%20500&rabatt=30&sorter=nyest'))
  assert.equal(parsed.q, 'jakke')
  assert.equal(parsed.category, 'Klær og sko')
  assert.equal(parsed.subcategory, 'Sokker')
  assert.deepEqual(parsed.merchants, ['Kule Sokker', 'Satana.no'])
  assert.equal(parsed.minPrice, 100)
  assert.equal(parsed.maxPrice, 2500)
  assert.equal(parsed.minDiscount, 30)
  assert.equal(parsed.sort, 'nyest')
  const again = parseListingQuery(new URLSearchParams(serializeListingQuery(parsed)))
  assert.deepEqual(again, parsed)

  const ignored = parseListingQuery(new URLSearchParams('kat=Ikke&under=Oppspinn&rabatt=15&sorter=pop&fra=abc'))
  assert.equal(ignored.category, null)
  assert.equal(ignored.subcategory, null)
  assert.equal(ignored.minDiscount, null)
  assert.equal(ignored.sort, 'best')
  assert.equal(ignored.minPrice, null)
  assert.equal(parseMoney('99,5'), 100)
  assert.equal(parseMoney('-5'), null)
})

test('category pages do not keep a front-page category filter in the query', () => {
  const scoped = scopeListingQuery({
    ...DEFAULT_LISTING_QUERY,
    category: 'Vintersport',
    subcategory: 'Jakker',
  }, 'Dyr')
  assert.equal(scoped.category, null)
  assert.equal(scoped.subcategory, null)
  const dogs = scopeListingQuery({ ...DEFAULT_LISTING_QUERY, subcategory: 'Hund' }, 'Dyr')
  assert.equal(dogs.subcategory, 'Hund')
  const home = scopeListingQuery({ ...DEFAULT_LISTING_QUERY, subcategory: 'Hund' }, null)
  assert.equal(home.subcategory, null)
})

test('listing cards keep the affiliate target used by the shop button', () => {
  const card = toListingCard(item({ id: '9', name: 'Kobbel' }))
  assert.equal(card.affiliateUrl, affiliateUrl)
  assert.equal(card.merchant, 'Butikk')
  assert.equal(card.id, '9')
})
