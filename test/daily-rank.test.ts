import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DAILY_ROTATION_SPAN, osloDateKey, rotateDailyDeals } from '../src/lib/daily-rank'
import { buildListing, type CatalogItem } from '../src/lib/deal-filters'
import { DEFAULT_LISTING_QUERY } from '../src/lib/listing-query'
import { prepareCatalog } from '../src/lib/present-deals'

function deal(overrides: Partial<CatalogItem> & Pick<CatalogItem, 'id' | 'name'>): CatalogItem {
  return {
    merchant: 'Butikk',
    category: 'Dyr',
    currentPrice: 100,
    referencePrice: 200,
    score: { score: 70, label: 'GOOD', reasons: [] },
    ...overrides,
  }
}

test('Oslo date keys stay on the Norwegian calendar day', () => {
  assert.equal(osloDateKey(new Date('2026-12-28T22:30:00Z')), '2026-12-28')
  assert.equal(osloDateKey(new Date('2026-12-28T23:30:00Z')), '2026-12-29')
})

test('daily rotation is stable within a day and changes between days', () => {
  const deals = Array.from({ length: 12 }, (_, index) => deal({
    id: String(index + 1),
    name: `Tilbud ${index + 1}`,
    merchant: index % 2 === 0 ? 'A' : 'B',
    score: { score: 68 + (index % 3) },
  }))
  const morning = rotateDailyDeals(deals, new Date('2026-12-28T08:00:00Z'))
  const evening = rotateDailyDeals(deals, new Date('2026-12-28T18:00:00Z'))
  const nextDay = rotateDailyDeals(deals, new Date('2026-12-29T08:00:00Z'))
  assert.deepEqual(morning.map((item) => item.id), evening.map((item) => item.id))
  assert.notDeepEqual(morning.map((item) => item.id), nextDay.map((item) => item.id))
})

test('a clearly higher Deal Score still beats the daily shuffle', () => {
  const deals = [
    deal({ id: 'weak', name: 'Svak', score: { score: 65 } }),
    deal({ id: 'strong', name: 'Sterk', score: { score: 65 + DAILY_ROTATION_SPAN + 1 } }),
  ]
  for (const day of ['2026-12-28T12:00:00Z', '2026-12-29T12:00:00Z', '2026-12-30T12:00:00Z']) {
    assert.equal(rotateDailyDeals(deals, new Date(day))[0]?.id, 'strong')
  }
})

test('the default listing rotates with the Oslo date and still collapses variants', () => {
  const jackets = ['20 cm - blå', '20 cm - Svart X', '65 cm - blå'].map((variant, index) => deal({
    id: `aspen-${index}`,
    name: `DGS Aspen Dog Jacket Hundedekken Vinterdekken - ${variant}`,
    merchant: 'Dog Gone Smart',
    score: { score: 72 },
  }))
  const others = Array.from({ length: 8 }, (_, index) => deal({
    id: `other-${index}`,
    name: `Unik modell ${String.fromCharCode(65 + index)} uten felles stamme`,
    merchant: index % 2 === 0 ? 'Alfa' : 'Beta',
    score: { score: 66 },
  }))
  const catalog = prepareCatalog([...jackets, ...others])
  assert.equal(catalog.filter((item) => item.name.includes('Aspen')).length, 1)

  const first = buildListing(catalog, DEFAULT_LISTING_QUERY, { diverseLimit: 12, now: new Date('2026-12-28T12:00:00Z') })
  const sameDay = buildListing(catalog, DEFAULT_LISTING_QUERY, { diverseLimit: 12, now: new Date('2026-12-28T20:00:00Z') })
  const nextDay = buildListing(catalog, DEFAULT_LISTING_QUERY, { diverseLimit: 12, now: new Date('2026-12-29T12:00:00Z') })
  assert.deepEqual(first.deals.map((item) => item.id), sameDay.deals.map((item) => item.id))
  assert.notDeepEqual(first.deals.map((item) => item.id), nextDay.deals.map((item) => item.id))
  assert.equal(first.deals.filter((item) => item.name.includes('Aspen')).length, 1)
})
