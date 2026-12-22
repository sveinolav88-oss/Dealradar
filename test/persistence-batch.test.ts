import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FeedProduct } from '../src/lib/feed-adapter'
import {
  PERSIST_DEAL_BATCH_SIZE,
  chunkItems,
  persistDealSnapshotWithClient,
  splitPersistableDeals,
} from '../src/lib/persistence'

const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fjakke'

function deal(id: string, extras: Partial<FeedProduct> = {}): FeedProduct {
  return {
    id,
    name: `Produkt ${id}`,
    merchant: extras.merchant ?? 'Batch Test',
    category: 'Test',
    currentPrice: 90,
    referencePrice: 140,
    productUrl: `https://shop.example/${id}`,
    affiliateUrl,
    inStock: true,
    ...extras,
  }
}

test('persistable deals skip missing product or affiliate URLs and split into bounded chunks', () => {
  const deals = [
    deal('ok-1'),
    deal('no-url', { productUrl: undefined }),
    deal('bad-affiliate', { affiliateUrl: 'http://insecure.example/deal' }),
    deal('ok-2'),
  ]
  const split = splitPersistableDeals(deals)
  assert.equal(split.persistable.length, 2)
  assert.equal(split.skipped, 2)

  const chunks = chunkItems(Array.from({ length: 501 }, (_, index) => index), PERSIST_DEAL_BATCH_SIZE)
  assert.equal(PERSIST_DEAL_BATCH_SIZE, 250)
  assert.deepEqual(chunks.map((chunk) => chunk.length), [250, 250, 1])
})

test('persistDealSnapshot writes each chunk with bulk upserts instead of per-deal queries', async () => {
  const statements: string[] = []
  let nextId = 1
  const ids = new Map<string, string>()

  const client = {
    async query(sql: string, params?: unknown[]) {
      statements.push(sql.replace(/\s+/g, ' ').trim())
      if (sql.includes('from unnest($1::text[]) as x(name)')) {
        const names = params?.[0] as string[]
        return {
          rows: names.map((name) => {
            const id = ids.get(`store:${name}`) ?? `store-${nextId++}`
            ids.set(`store:${name}`, id)
            return { id, name }
          }),
        }
      }
      if (sql.includes('from products where ean = any')) return { rows: [] }
      if (sql.includes('insert into products')) {
        const externalIds = params?.[0] as string[]
        return {
          rows: externalIds.map((external_id) => {
            const id = ids.get(`product:${external_id}`) ?? `product-${nextId++}`
            ids.set(`product:${external_id}`, id)
            return { id, external_id }
          }),
        }
      }
      if (sql.includes('from price_observations')) return { rows: [] }
      if (sql.includes('from offers o')) return { rows: [] }
      if (sql.includes('insert into offers')) {
        const productIds = params?.[0] as string[]
        const storeIds = params?.[1] as string[]
        return {
          rows: productIds.map((product_id, index) => ({
            id: `offer-${product_id}-${storeIds[index]}`,
            product_id,
            store_id: storeIds[index],
          })),
        }
      }
      return { rows: [] }
    },
  }

  const deals = Array.from({ length: 251 }, (_, index) => deal(`sku-${index}`))
  const result = await persistDealSnapshotWithClient(client as Parameters<typeof persistDealSnapshotWithClient>[0], deals)

  assert.equal(result.configured, true)
  assert.equal(result.observed, 251)
  assert.equal(result.skipped, 0)
  assert.equal(statements.filter((sql) => sql === 'BEGIN').length, 2)
  assert.equal(statements.filter((sql) => sql === 'COMMIT').length, 2)
  assert.equal(statements.filter((sql) => sql.includes('insert into stores')).length, 2)
  assert.equal(statements.filter((sql) => sql.includes('insert into products')).length, 2)
  assert.equal(statements.filter((sql) => sql.includes('insert into offers')).length, 2)
  assert.equal(statements.filter((sql) => sql.includes('insert into price_observations')).length, 2)
  assert.equal(statements.filter((sql) => sql.includes('insert into deal_scores')).length, 2)
  assert.ok(statements.every((sql) => !sql.includes('where product_id = $1 and store_id = $2')))
  assert.ok(statements.length < 40)
})
