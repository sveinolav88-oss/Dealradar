import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closePool, getPool } from '../src/lib/db'
import { externalProductId } from '../src/lib/ingestion'
import { loadPriceHistory, loadTrackedExternalIds } from '../src/lib/price-history'
import { persistDealSnapshot } from '../src/lib/persistence'
import { scorePartnerProduct } from '../src/lib/score-product'

const merchant = 'Persistence Test'
const productId = 'sku-1'
const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fjakke'

test('cron snapshot can be read back as price history', { skip: !process.env.DATABASE_URL }, async () => {
  if (process.env.DATABASE_URL?.includes('127.0.0.1') || process.env.DATABASE_URL?.includes('localhost')) {
    process.env.DATABASE_SSL = 'false'
  }

  const deal = {
    id: productId,
    name: 'Test jakke',
    merchant,
    category: 'Test',
    currentPrice: 80,
    referencePrice: 100,
    productUrl: 'https://shop.example/jakke',
    affiliateUrl,
    inStock: true,
  }

  try {
    const first = await persistDealSnapshot([deal])
    assert.equal(first.configured, true)
    assert.equal(first.observed, 1)
    assert.equal(first.skipped, 0)

    const db = getPool()
    assert.ok(db)
    const row = await db.query<{ product_id: string; store_id: string; score: number }>(
      `select o.product_id, o.store_id, ds.score
       from offers o
       join stores s on s.id = o.store_id
       join deal_scores ds on ds.offer_id = o.id
       join products p on p.id = o.product_id
       where p.external_id = $1`,
      [externalProductId(merchant, productId)],
    )
    assert.equal(row.rowCount, 1)
    assert.ok(row.rows[0].score < 65)

    for (let daysAgo = 1; daysAgo <= 16; daysAgo += 1) {
      await db.query(
        `insert into price_observations (product_id, store_id, price, observed_at)
         values ($1, $2, $3, now() - ($4 || ' days')::interval)`,
        [row.rows[0].product_id, row.rows[0].store_id, 140, String(daysAgo)],
      )
    }

    const second = await persistDealSnapshot([{ ...deal, currentPrice: 70 }])
    assert.equal(second.observed, 1)

    const tracked = await loadTrackedExternalIds()
    assert.ok(tracked?.has(externalProductId(merchant, productId)))
    const history = await loadPriceHistory([externalProductId(merchant, productId)])
    const context = history?.get(externalProductId(merchant, productId))
    assert.ok(context)
    assert.ok(context.history90.length >= 16)

    const feedOnly = scorePartnerProduct({ ...deal, currentPrice: 70 }, undefined, false)
    const scored = scorePartnerProduct({ ...deal, currentPrice: 70 }, context, true)
    assert.equal(feedOnly.publishable, false)
    assert.equal(scored.scoreSource, 'history')
    assert.equal(scored.publishable, true)
    assert.ok(scored.score.score > feedOnly.score.score)
  } finally {
    const db = getPool()
    if (db) {
      await db.query(`delete from deal_scores where offer_id in (select o.id from offers o join stores s on s.id = o.store_id where s.name = $1)`, [merchant])
      await db.query(`delete from price_observations where store_id in (select id from stores where name = $1)`, [merchant])
      await db.query(`delete from offers where store_id in (select id from stores where name = $1)`, [merchant])
      await db.query(`delete from products where external_id = $1`, [externalProductId(merchant, productId)])
      await db.query(`delete from stores where name = $1`, [merchant])
    }
    await closePool()
  }
})
