import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prioritizePartnerPrograms, runWithConcurrency } from '../src/lib/all-partner-deals'
import { isSevereRegression, resolveCatalogUpdate } from '../src/lib/catalog-retention'
import { resolveDatabaseUrl } from '../src/lib/db'
import type { PublishedCatalog } from '../src/lib/published-catalog'

function snapshot(publishable: number, merchants: string[], generatedAt: string): PublishedCatalog {
  const catalog = merchants.flatMap((merchant, merchantIndex) => (
    Array.from({ length: Math.ceil(publishable / merchants.length) }, (_, index) => ({
      id: `${merchant}-${index}`,
      name: `${merchant} vare ${index}`,
      merchant,
      category: 'Dyr',
      currentPrice: 100 + index,
      referencePrice: 200,
      score: { score: 80 - merchantIndex, label: 'GOOD' as const, publishable: true, reasons: [] },
      publishable: true,
      scoreSource: 'feed' as const,
      variantCount: 1,
    }))
  )).slice(0, publishable)
  return {
    generatedAt,
    deals: [],
    catalog,
    publishableCount: catalog.length,
    successfulFeeds: merchants.map((merchant) => ({ merchant, products: 10, publishable: 4 })),
    errors: [],
    partnerCount: merchants.length,
    priceHistory: 'unavailable',
  }
}

test('an incomplete feed keeps its previous products', () => {
  const previous = snapshot(6, ['Globaltools.no', 'Kule Sokker'], '2026-12-16T07:12:00.000Z')
  const next = snapshot(2, ['Kule Sokker'], '2026-12-16T09:10:00.000Z')
  next.errors = [{ merchant: 'Globaltools.no', error: 'Partner-ads feed timed out after 90000ms', status: 'incomplete' }]
  const merged = resolveCatalogUpdate(previous, next)
  assert.equal(merged.save, true)
  assert.deepEqual(merged.retainedMerchants, ['Globaltools.no'])
  assert.equal(merged.catalog.catalog.some((deal) => deal.merchant === 'Globaltools.no'), true)
})

test('largest feeds are downloaded first', () => {
  const ordered = prioritizePartnerPrograms(
    [{ merchant: 'Kule Sokker' }, { merchant: 'Globaltools.no' }, { merchant: 'AktivVinter.no' }],
    [{ merchant: 'AktivVinter.no', seen: 19_400 }, { merchant: 'Globaltools.no', seen: 76_900 }],
  )
  assert.deepEqual(ordered.map((program) => program.merchant), ['Globaltools.no', 'AktivVinter.no', 'Kule Sokker'])
})

test('session pooler URLs move to the transaction pooler port', () => {
  assert.equal(
    resolveDatabaseUrl('postgresql://postgres.example:secret@aws-0-eu-north-1.pooler.supabase.com:5432/postgres'),
    'postgresql://postgres.example:secret@aws-0-eu-north-1.pooler.supabase.com:6543/postgres',
  )
  assert.equal(
    resolveDatabaseUrl('postgresql://postgres:secret@db.example.supabase.co:5432/postgres'),
    'postgresql://postgres:secret@db.example.supabase.co:5432/postgres',
  )
})

test('a failed feed keeps its previous products', () => {
  const previous = snapshot(6, ['AktivVinter.no', 'Barlife.no', 'Kule Sokker'], '2026-12-16T07:12:00.000Z')
  const next = snapshot(2, ['Kule Sokker'], '2026-12-16T09:10:00.000Z')
  next.errors = [
    { merchant: 'AktivVinter.no', error: 'connection aborted while downloading the feed' },
    { merchant: 'Barlife.no', error: 'aborted' },
  ]
  const merged = resolveCatalogUpdate(previous, next)
  assert.equal(merged.save, true)
  assert.deepEqual(merged.retainedMerchants, ['AktivVinter.no', 'Barlife.no'])
  assert.equal(merged.catalog.catalog.some((deal) => deal.merchant === 'AktivVinter.no'), true)
  assert.equal(merged.catalog.catalog.filter((deal) => deal.merchant === 'Kule Sokker').length, 2)
  assert.equal(merged.catalog.publishableCount > next.publishableCount, true)
})

test('a thin snapshot that cannot be repaired is refused', () => {
  const previous = snapshot(8, ['A', 'B'], '2026-12-16T07:12:00.000Z')
  previous.publishableCount = 2635
  previous.successfulFeeds = Array.from({ length: 42 }, (_, index) => ({ merchant: `Shop ${index}`, products: 100, publishable: 60 }))
  const thin = snapshot(2, ['Shop 0'], '2026-12-16T09:10:00.000Z')
  thin.publishableCount = 191
  thin.successfulFeeds = Array.from({ length: 30 }, (_, index) => ({ merchant: `Shop ${index}`, products: 1, publishable: 1 }))
  thin.errors = [{ merchant: 'Shop 41', error: 'connection aborted while downloading the feed' }]
  assert.equal(isSevereRegression(previous, thin), true)
  const resolved = resolveCatalogUpdate(previous, thin)
  assert.equal(resolved.save, false)
  assert.equal(resolved.catalog.publishableCount, 2635)
})

test('a small drop with the same feeds is stored', () => {
  const previous = snapshot(200, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], '2026-12-16T07:00:00.000Z')
  const next = snapshot(180, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], '2026-12-16T09:00:00.000Z')
  assert.equal(isSevereRegression(previous, next), false)
  assert.equal(resolveCatalogUpdate(previous, next).save, true)
})

test('feed downloads stay within the concurrency limit', async () => {
  let active = 0
  let peak = 0
  const items = [1, 2, 3, 4, 5, 6]
  const results = await runWithConcurrency(items, 2, async (item) => {
    active += 1
    peak = Math.max(peak, active)
    await new Promise((resolve) => setTimeout(resolve, 15))
    active -= 1
    return item * 2
  })
  assert.equal(peak <= 2, true)
  assert.deepEqual(results, [2, 4, 6, 8, 10, 12])
})
