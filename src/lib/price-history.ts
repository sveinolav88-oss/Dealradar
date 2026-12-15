import { getPool, databaseConfigured } from './db'
import type { PriceContext } from './score-product'

const DAY_MS = 86400000

export async function loadTrackedExternalIds(): Promise<Set<string> | null> {
  if (!databaseConfigured()) return null
  const db = getPool()
  if (!db) return null

  try {
    const result = await db.query<{ external_id: string }>(
      `select external_id from products where external_id is not null`,
    )
    return new Set(result.rows.map((row) => row.external_id))
  } catch (error) {
    console.error('DealRadar could not read tracked products', error instanceof Error ? error.message : error)
    return null
  }
}

/**
 * Returns null when the database is missing or the query fails, so pages
 * fall back to feed-only scores instead of erroring.
 */
export async function loadPriceHistory(externalIds: string[]): Promise<Map<string, PriceContext> | null> {
  if (!databaseConfigured()) return null
  if (externalIds.length === 0) return new Map()
  const db = getPool()
  if (!db) return null

  const history = new Map<string, PriceContext>()
  try {
    for (const chunk of chunks(externalIds, 400)) {
      const observations = await db.query<{ external_id: string; store_name: string; price: number; observed_at: Date | string }>(
        `select p.external_id, s.name as store_name, po.price::float8 as price, po.observed_at
         from products p
         join price_observations po on po.product_id = p.id
         join stores s on s.id = po.store_id
         where p.external_id = any($1::text[])
           and po.observed_at >= now() - interval '90 days'
         order by po.observed_at asc`,
        [chunk],
      )
      const offers = await db.query<{ external_id: string; store_name: string; price: number }>(
        `select p.external_id, s.name as store_name, o.price::float8 as price
         from products p
         join offers o on o.product_id = p.id
         join stores s on s.id = o.store_id
         where p.external_id = any($1::text[])
           and o.stock = 'in_stock'
           and o.last_seen_at >= now() - interval '7 days'`,
        [chunk],
      )

      for (const row of observations.rows) {
        if (!sameMerchant(row.external_id, row.store_name)) continue
        const point = { price: Number(row.price), observedAt: toIso(row.observed_at) }
        const context = ensure(history, row.external_id)
        context.history90.push(point)
        if (Date.now() - new Date(point.observedAt).getTime() <= 30 * DAY_MS) context.history30.push(point)
      }

      for (const row of offers.rows) {
        if (sameMerchant(row.external_id, row.store_name) || !Number.isFinite(Number(row.price))) continue
        ensure(history, row.external_id).competitorPrices.push(Number(row.price))
      }
    }
    return history
  } catch (error) {
    console.error('DealRadar price history unavailable', error instanceof Error ? error.message : error)
    return null
  }
}

function sameMerchant(externalId: string, storeName: string) {
  return externalId.startsWith(`${storeName}:`)
}

function ensure(history: Map<string, PriceContext>, externalId: string) {
  let context = history.get(externalId)
  if (!context) {
    context = { history30: [], history90: [], competitorPrices: [] }
    history.set(externalId, context)
  }
  return context
}

function toIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function chunks<T>(values: T[], size: number) {
  const batches: T[][] = []
  for (let index = 0; index < values.length; index += size) batches.push(values.slice(index, index + size))
  return batches
}
