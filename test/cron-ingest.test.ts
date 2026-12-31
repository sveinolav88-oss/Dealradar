import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import type { PartnerCatalog } from '../src/lib/all-partner-deals'
import { CRON_FEED_BUDGET_MS, CRON_FEED_CONCURRENCY, CRON_FEED_TIMEOUT_MS, ingestPricesForCron } from '../src/lib/cron-ingest'
import type { PublishedCatalog } from '../src/lib/published-catalog'

const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fjakke'

function candidate(id: string): PartnerCatalog['candidates'][number] {
  return {
    id,
    name: `Deal ${id}`,
    merchant: 'Cron Test',
    category: 'Test',
    currentPrice: 80,
    referencePrice: 120,
    productUrl: `https://shop.example/${id}`,
    affiliateUrl,
    inStock: true,
    score: { score: 70, label: 'GOOD', publishable: true, reasons: ['test'] },
    publishable: true,
    scoreSource: 'feed',
    history30: undefined,
    history90: undefined,
  }
}

function fakeCatalog(): PartnerCatalog {
  return {
    deals: [],
    catalog: [],
    publishableCount: 3,
    successfulFeeds: [{ merchant: 'Cron Test', products: 3, publishable: 3 }],
    errors: [],
    feedStatus: [],
    partnerCount: 1,
    priceHistory: 'unavailable',
    candidates: [candidate('a'), candidate('b')],
  }
}

function publishedFrom(result: PartnerCatalog): PublishedCatalog {
  return {
    generatedAt: '2026-12-22T03:00:00.000Z',
    deals: [],
    catalog: [],
    publishableCount: result.publishableCount,
    successfulFeeds: result.successfulFeeds,
    errors: result.errors,
    partnerCount: result.partnerCount,
    priceHistory: result.priceHistory,
  }
}

test('cron route allows a 300s Hobby budget and a 90s feed timeout', () => {
  const route = readFileSync(new URL('../app/api/cron/ingest-prices/route.ts', import.meta.url), 'utf8')
  assert.match(route, /export const maxDuration = 300/)
  assert.equal(CRON_FEED_TIMEOUT_MS, 90_000)
  assert.equal(CRON_FEED_CONCURRENCY, 4)
  assert.equal(CRON_FEED_BUDGET_MS, 230_000)
  assert.match(route, /ingestPricesForCron/)
})

test('nightly cron saves the catalog snapshot before price-history persistence', async () => {
  const calls: string[] = []
  const ticks = [1_000, 1_040, 1_040, 1_055, 1_055, 1_090]
  const result = fakeCatalog()

  const ingested = await ingestPricesForCron({
    now: () => ticks.shift() ?? 1_090,
    getAllPartnerDeals: async (options) => {
      calls.push('fetch')
      assert.equal(options?.timeoutMs, 90_000)
      assert.equal(options?.concurrency, 4)
      assert.equal(options?.budgetMs, 230_000)
      assert.equal(options?.fresh, true)
      return result
    },
    saveCatalogSnapshot: async (catalog) => {
      calls.push('snapshot')
      return { saved: true, retainedMerchants: [], catalog }
    },
    persistDealSnapshot: async (deals) => {
      calls.push('persist')
      assert.equal(deals.length, 2)
      return { configured: true, observed: 2, skipped: 0 }
    },
  })

  assert.deepEqual(calls, ['fetch', 'snapshot', 'persist'])
  assert.equal(ingested.feedFetchMs, 40)
  assert.equal(ingested.snapshotSaveMs, 15)
  assert.equal(ingested.pricePersistenceMs, 35)
  assert.equal(ingested.dealsPersisted, 2)
  assert.equal(ingested.catalog.publishableCount, 3)
})

test('catalog snapshot is still written when price-history persistence fails', async () => {
  const calls: string[] = []
  const result = fakeCatalog()

  await assert.rejects(
    () => ingestPricesForCron({
      getAllPartnerDeals: async () => result,
      saveCatalogSnapshot: async () => {
        calls.push('snapshot')
        return { saved: true, retainedMerchants: [], catalog: publishedFrom(result) }
      },
      persistDealSnapshot: async () => {
        calls.push('persist')
        throw new Error('price history write timed out')
      },
    }),
    /price history write timed out/,
  )

  assert.deepEqual(calls, ['snapshot', 'persist'])
})
