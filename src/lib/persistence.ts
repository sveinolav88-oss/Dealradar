import type { PoolClient } from 'pg'
import { calculateDealScore, type PricePoint } from './deal-engine'
import { databaseConfigured, getPool } from './db'
import { externalProductId } from './ingestion'
import { isValidAffiliateUrl } from './affiliate-guard'
import type { FeedProduct } from './feed-adapter'
import { resolveCatalogUpdate } from './catalog-retention'
import { readStoredCatalog, type PublishedCatalog } from './published-catalog'

export { databaseConfigured }

export async function saveCatalogSnapshot(catalog: PublishedCatalog) {
  const db = getPool()
  if (!db) return { saved: false as const, error: 'DATABASE_URL is not configured', catalog }

  const previous = await readStoredCatalog()
  const resolved = resolveCatalogUpdate(previous, catalog)
  if (!resolved.save) {
    console.error(`DealRadar kept the previous catalog snapshot: ${resolved.reason}`)
    return { saved: false as const, retained: true as const, reason: resolved.reason, catalog: resolved.catalog }
  }
  if (resolved.retainedMerchants.length > 0) {
    console.error(`DealRadar kept the previous products for feeds that failed this round: ${resolved.retainedMerchants.join(', ')}`)
  }

  try {
    await db.query(
      `insert into catalog_snapshots (id, generated_at, payload)
       values (1, $1::timestamptz, $2::jsonb)
       on conflict (id) do update set
         generated_at = excluded.generated_at,
         payload = excluded.payload`,
      [resolved.catalog.generatedAt, JSON.stringify(resolved.catalog)],
    )
    return { saved: true as const, retainedMerchants: resolved.retainedMerchants, catalog: resolved.catalog }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Catalog snapshot failed'
    console.error('DealRadar could not store the catalog snapshot', message)
    return { saved: false as const, error: message, catalog: resolved.catalog }
  }
}

export async function persistDealSnapshot(deals: FeedProduct[], network = 'partner-ads') {
  const db = getPool()
  if (!db) return { configured: false, observed: 0, skipped: deals.length }

  const client = await db.connect()
  let observed = 0
  let skipped = 0

  try {
    await client.query('BEGIN')

    for (const deal of deals) {
      if (!deal.productUrl || !isValidAffiliateUrl(deal.affiliateUrl)) {
        skipped += 1
        continue
      }

      const externalId = externalProductId(deal.merchant, deal.id)
      const store = await upsertStore(client, deal.merchant, network)
      const product = await upsertProduct(client, deal, externalId)

      const history = await client.query<{ price: string; observed_at: Date | string }>(
        `select price, observed_at
         from price_observations
         where product_id = $1 and store_id = $2 and observed_at >= now() - interval '90 days'
         order by observed_at asc`,
        [product.id, store.id],
      )

      const points: PricePoint[] = history.rows.map((row) => ({
        price: Number(row.price),
        observedAt: row.observed_at instanceof Date ? row.observed_at.toISOString() : new Date(row.observed_at).toISOString(),
      }))

      const competitorRows = await client.query<{ price: string }>(
        `select o.price
         from offers o
         join stores s on s.id = o.store_id
         where o.product_id = $1
           and o.store_id <> $2
           and o.stock = 'in_stock'
           and o.last_seen_at >= now() - interval '7 days'
         order by o.price asc`,
        [product.id, store.id],
      )

      const score = calculateDealScore({
        currentPrice: deal.currentPrice,
        referencePrice: deal.referencePrice,
        history30: points.filter((point) => Date.now() - new Date(point.observedAt).getTime() <= 30 * 86400000),
        history90: points,
        competitorPrices: competitorRows.rows.map((row) => Number(row.price)).filter(Number.isFinite),
        inStock: deal.inStock,
      })

      const offer = await client.query<{ id: string }>(
        `insert into offers (product_id, store_id, price, previous_price, stock, product_url, affiliate_url, last_seen_at)
         values ($1, $2, $3, $4, $5, $6, $7, now())
         on conflict (product_id, store_id) do update set
           price = excluded.price,
           previous_price = excluded.previous_price,
           stock = excluded.stock,
           product_url = excluded.product_url,
           affiliate_url = excluded.affiliate_url,
           last_seen_at = now()
         returning id`,
        [product.id, store.id, deal.currentPrice, deal.referencePrice ?? null, deal.inStock === false ? 'out_of_stock' : 'in_stock', deal.productUrl, deal.affiliateUrl],
      )

      await client.query(
        `insert into price_observations (product_id, store_id, price)
         values ($1, $2, $3)`,
        [product.id, store.id, deal.currentPrice],
      )

      await client.query(
        `insert into deal_scores (offer_id, score, label, reasons, calculated_at)
         values ($1, $2, $3, $4::jsonb, now())
         on conflict (offer_id) do update set
           score = excluded.score,
           label = excluded.label,
           reasons = excluded.reasons,
           calculated_at = now()`,
        [offer.rows[0].id, score.score, score.label, JSON.stringify(score.reasons)],
      )

      observed += 1
    }

    await client.query('COMMIT')
    return { configured: true, observed, skipped }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

async function upsertStore(client: PoolClient, name: string, network: string) {
  const result = await client.query<{ id: string }>(
    `insert into stores (name, network) values ($1, $2)
     on conflict (name, network) do update set active = true
     returning id`,
    [name, network],
  )
  return result.rows[0]
}

async function upsertProduct(client: PoolClient, deal: FeedProduct, externalId: string) {
  if (deal.ean) {
    const byEan = await client.query<{ id: string }>(
      `select id from products where ean = $1 limit 1`,
      [deal.ean],
    )
    if (byEan.rows[0]) {
      const updated = await client.query<{ id: string }>(
        `update products
         set brand = coalesce($2, brand), name = $3, category = $4, image_url = $5, updated_at = now()
         where id = $1
         returning id`,
        [byEan.rows[0].id, deal.brand ?? null, deal.name, deal.category, deal.imageUrl ?? null],
      )
      return updated.rows[0]
    }
  }

  const result = await client.query<{ id: string }>(
    `insert into products (external_id, ean, brand, name, category, image_url, updated_at)
     values ($1, $2, $3, $4, $5, $6, now())
     on conflict (external_id) where external_id is not null do update set
       ean = coalesce(excluded.ean, products.ean),
       brand = coalesce(excluded.brand, products.brand),
       name = excluded.name,
       category = excluded.category,
       image_url = excluded.image_url,
       updated_at = now()
     returning id`,
    [externalId, deal.ean ?? null, deal.brand ?? null, deal.name, deal.category, deal.imageUrl ?? null],
  )
  return result.rows[0]
}
