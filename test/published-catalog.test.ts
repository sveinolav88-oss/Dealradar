import assert from 'node:assert/strict'
import { test } from 'node:test'
import { catalogFromUnknown, pickCatalog, toPublishedCatalog, type PublishedCatalog } from '../src/lib/published-catalog'

const bundled: PublishedCatalog = {
  generatedAt: '2026-12-15T12:00:00.000Z',
  deals: [],
  catalog: [{ id: '1', name: 'Jakke', merchant: 'AktivVinter.no', category: 'Vintersport', currentPrice: 100, referencePrice: null, score: { score: 70, label: 'GOOD', publishable: true, reasons: [] }, publishable: true, scoreSource: 'feed', variantCount: 1 }],
  publishableCount: 1,
  successfulFeeds: [{ merchant: 'AktivVinter.no', products: 1, publishable: 1 }],
  errors: [],
  partnerCount: 1,
  priceHistory: 'unavailable',
}

test('a newer stored snapshot replaces the build snapshot', () => {
  const stored = catalogFromUnknown({
    ...bundled,
    generatedAt: '2026-12-15T18:00:00.000Z',
    publishableCount: 2,
  })
  assert.equal(pickCatalog(bundled, stored).generatedAt, '2026-12-15T18:00:00.000Z')
})

test('a newer but much thinner snapshot does not replace a full one', () => {
  const full = catalogFromUnknown({
    ...bundled,
    generatedAt: '2026-12-16T07:12:00.000Z',
    publishableCount: 2635,
    successfulFeeds: Array.from({ length: 42 }, (_, index) => ({ merchant: `Shop ${index}`, products: 100, publishable: 60 })),
  })
  const thin = catalogFromUnknown({
    ...bundled,
    generatedAt: '2026-12-16T09:10:00.000Z',
    publishableCount: 191,
    successfulFeeds: Array.from({ length: 30 }, (_, index) => ({ merchant: `Shop ${index}`, products: 20, publishable: 6 })),
    errors: [{ merchant: 'AktivVinter.no', error: 'connection aborted while downloading the feed' }],
  })
  assert.equal(pickCatalog(thin, full).publishableCount, 2635)
  assert.equal(pickCatalog(full, thin).publishableCount, 2635)
})

test('an empty stored snapshot does not wipe a build that has deals', () => {
  const stored = catalogFromUnknown({
    generatedAt: '2026-12-16T03:00:00.000Z',
    deals: [],
    catalog: [],
    publishableCount: 0,
    successfulFeeds: [],
    errors: [{ merchant: 'Proshop.no', error: 'timed out' }],
    partnerCount: 1,
    priceHistory: 'unavailable',
  })
  assert.equal(pickCatalog(bundled, stored).publishableCount, 1)
  assert.equal(pickCatalog(bundled, null).publishableCount, 1)
})

test('published snapshots drop price-history arrays', () => {
  const published = toPublishedCatalog({
    deals: [],
    catalog: [{
      id: '1',
      name: 'Jakke',
      merchant: 'AktivVinter.no',
      category: 'Vintersport',
      currentPrice: 80,
      referencePrice: 120,
      affiliateUrl: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example',
      inStock: true,
      score: { score: 70, label: 'GOOD', publishable: true, reasons: [] },
      publishable: true,
      scoreSource: 'history',
      variantCount: 1,
      history30: [{ price: 80, observedAt: '2026-12-01T00:00:00.000Z' }],
      history90: [{ price: 80, observedAt: '2026-12-01T00:00:00.000Z' }],
    }],
    publishableCount: 1,
    successfulFeeds: [],
    errors: [],
    partnerCount: 1,
    priceHistory: 'database',
  }, '2026-12-15T12:00:00.000Z')
  assert.equal(published.generatedAt, '2026-12-15T12:00:00.000Z')
  assert.equal('history90' in published.catalog[0], false)
  assert.equal('history30' in published.catalog[0], false)
  assert.equal(published.catalog[0].historyDays, 1)
  assert.equal(published.catalog[0].scoreSource, 'history')
})
