import assert from 'node:assert/strict'
import { test } from 'node:test'
import { selectIngestionCandidates } from '../src/lib/ingestion'
import { loadTrackedExternalIds } from '../src/lib/price-history'
import { scorePartnerProduct } from '../src/lib/score-product'

const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fp'

test('stored history can publish a product the shop before-price cannot', () => {
  const product = {
    affiliateUrl,
    currentPrice: 100,
    referencePrice: 110,
    inStock: true,
  }
  const feedOnly = scorePartnerProduct(product, undefined, false)
  assert.equal(feedOnly.publishable, false)
  assert.equal(feedOnly.scoreSource, 'feed')

  const history90 = Array.from({ length: 16 }, (_, index) => ({
    price: 160,
    observedAt: new Date(Date.now() - (40 - index) * 86400000).toISOString(),
  }))
  const withHistory = scorePartnerProduct(product, {
    history30: history90.slice(-10),
    history90,
    competitorPrices: [],
  }, true)

  assert.equal(withHistory.scoreSource, 'history')
  assert.equal(withHistory.publishable, true)
  assert.ok(withHistory.score.score > feedOnly.score.score)
})

test('ingestion keeps tracked products and then the steepest new discounts', () => {
  const shop = (id: string, price: number, reference: number, extra: Record<string, unknown> = {}) => ({
    id,
    merchant: 'Shop',
    name: id,
    currentPrice: price,
    referencePrice: reference,
    productUrl: `https://shop.example/${id}`,
    affiliateUrl,
    inStock: true,
    ...extra,
  })
  const selected = selectIngestionCandidates([
    shop('new-big', 50, 200),
    shop('tracked-flat', 100, 100),
    shop('out-of-stock', 10, 100, { inStock: false }),
    shop('missing-link', 10, 100, { affiliateUrl: null }),
    shop('new-small', 90, 100),
  ], new Set(['Shop:tracked-flat']), 2)

  assert.deepEqual(selected.map((product) => product.id), ['tracked-flat', 'new-big'])
})

test('price history is skipped when the database is not configured', async () => {
  const previous = process.env.DATABASE_URL
  delete process.env.DATABASE_URL
  try {
    assert.equal(await loadTrackedExternalIds(), null)
  } finally {
    if (previous) process.env.DATABASE_URL = previous
  }
})
