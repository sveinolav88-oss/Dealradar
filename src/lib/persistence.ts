import type { PoolClient } from 'pg'
import { calculateDealScore, type PricePoint } from './deal-engine'
import { databaseConfigured, getPool } from './db'
import { externalProductId } from './ingestion'
import { isValidAffiliateUrl } from './affiliate-guard'
import type { FeedProduct } from './feed-adapter'
import { resolveCatalogUpdate } from './catalog-retention'
import { readStoredCatalog, type PublishedCatalog } from './published-catalog'

export { databaseConfigured }

/** Chunk size for price-history writes. Keeps each transaction short and bounded. */
export const PERSIST_DEAL_BATCH_SIZE = 250

type Queryable = Pick<PoolClient, 'query'>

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

export function isPersistableDeal(deal: FeedProduct) {
  return Boolean(deal.productUrl) && isValidAffiliateUrl(deal.affiliateUrl)
}

export function splitPersistableDeals(deals: FeedProduct[]) {
  const persistable: FeedProduct[] = []
  let skipped = 0
  for (const deal of deals) {
    if (!isPersistableDeal(deal)) skipped += 1
    else persistable.push(deal)
  }
  return { persistable, skipped }
}

export function chunkItems<T>(items: T[], size = PERSIST_DEAL_BATCH_SIZE) {
  if (!Number.isInteger(size) || size <= 0) throw new Error('Chunk size must be a positive integer')
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size))
  }
  return chunks
}

export async function persistDealSnapshot(deals: FeedProduct[], network = 'partner-ads') {
  const db = getPool()
  if (!db) return { configured: false, observed: 0, skipped: deals.length }

  const client = await db.connect()
  try {
    return await persistDealSnapshotWithClient(client, deals, network)
  } finally {
    client.release()
  }
}

export async function persistDealSnapshotWithClient(client: Queryable, deals: FeedProduct[], network = 'partner-ads') {
  const { persistable, skipped } = splitPersistableDeals(deals)
  let observed = 0

  for (const chunk of chunkItems(persistable)) {
    observed += await persistDealChunk(client, chunk, network)
  }

  return { configured: true as const, observed, skipped }
}

async function persistDealChunk(client: Queryable, deals: FeedProduct[], network: string) {
  await client.query('BEGIN')
  try {
    const stores = await upsertStores(client, deals, network)
    const productIds = await resolveProducts(client, deals)
    const resolved = deals.map((deal, index) => {
      const storeId = stores.get(deal.merchant)
      const productId = productIds[index]
      if (!storeId || !productId) throw new Error(`Could not persist ${deal.merchant} ${deal.id}`)
      return { deal, storeId, productId }
    })

    const history = await loadHistory(client, resolved)
    const competitors = await loadCompetitorOffers(client, resolved)
    const scored = scoreResolvedDeals(resolved, history, competitors)
    const offers = await upsertOffers(client, scored)
    await insertObservations(client, scored)
    await upsertDealScores(client, scored, offers)

    await client.query('COMMIT')
    return scored.length
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  }
}

async function upsertStores(client: Queryable, deals: FeedProduct[], network: string) {
  const names = [...new Set(deals.map((deal) => deal.merchant))]
  const stores = new Map<string, string>()
  if (names.length === 0) return stores

  const result = await client.query<{ id: string; name: string }>(
    `insert into stores (name, network)
     select x.name, $2
     from unnest($1::text[]) as x(name)
     on conflict (name, network) do update set active = true
     returning id, name`,
    [names, network],
  )
  for (const row of result.rows) stores.set(row.name, row.id)
  return stores
}

async function resolveProducts(client: Queryable, deals: FeedProduct[]) {
  const externalIds = deals.map((deal) => externalProductId(deal.merchant, deal.id))
  const eans = [...new Set(deals.map((deal) => deal.ean).filter((ean): ean is string => Boolean(ean)))]
  const existingByEan = new Map<string, string>()

  if (eans.length > 0) {
    const existing = await client.query<{ id: string; ean: string }>(
      `select id, ean from products where ean = any($1::text[])`,
      [eans],
    )
    for (const row of existing.rows) existingByEan.set(row.ean, row.id)
  }

  type Plan =
    | { kind: 'ean'; productId: string }
    | { kind: 'pending-ean'; creatorExternalId: string }
    | { kind: 'external'; externalId: string }

  const plans: Plan[] = []
  const pendingCreators = new Map<string, string>()
  const eanUpdates = new Map<string, FeedProduct>()
  const externalUpserts = new Map<string, { deal: FeedProduct; externalId: string }>()

  deals.forEach((deal, index) => {
    const externalId = externalIds[index]
    if (deal.ean && existingByEan.has(deal.ean)) {
      const productId = existingByEan.get(deal.ean) as string
      plans.push({ kind: 'ean', productId })
      eanUpdates.set(productId, deal)
      return
    }
    if (deal.ean && pendingCreators.has(deal.ean)) {
      plans.push({ kind: 'pending-ean', creatorExternalId: pendingCreators.get(deal.ean) as string })
      return
    }
    plans.push({ kind: 'external', externalId })
    externalUpserts.set(externalId, { deal, externalId })
    if (deal.ean) pendingCreators.set(deal.ean, externalId)
  })

  await updateProductsById(client, eanUpdates)

  const idByExternal = new Map<string, string>()
  if (externalUpserts.size > 0) {
    const rows = [...externalUpserts.values()]
    const inserted = await client.query<{ id: string; external_id: string }>(
      `insert into products (external_id, ean, brand, name, category, image_url, updated_at)
       select x.external_id, x.ean, x.brand, x.name, x.category, x.image_url, now()
       from unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[])
         as x(external_id, ean, brand, name, category, image_url)
       on conflict (external_id) where external_id is not null do update set
         ean = coalesce(excluded.ean, products.ean),
         brand = coalesce(excluded.brand, products.brand),
         name = excluded.name,
         category = excluded.category,
         image_url = excluded.image_url,
         updated_at = now()
       returning id, external_id`,
      [
        rows.map((row) => row.externalId),
        rows.map((row) => row.deal.ean ?? null),
        rows.map((row) => row.deal.brand ?? null),
        rows.map((row) => row.deal.name),
        rows.map((row) => row.deal.category),
        rows.map((row) => row.deal.imageUrl ?? null),
      ],
    )
    for (const row of inserted.rows) idByExternal.set(row.external_id, row.id)
  }

  const pendingUpdates = new Map<string, FeedProduct>()
  deals.forEach((deal, index) => {
    const plan = plans[index]
    if (plan.kind !== 'pending-ean') return
    const productId = idByExternal.get(plan.creatorExternalId)
    if (!productId) throw new Error(`Missing product for EAN ${deal.ean}`)
    pendingUpdates.set(productId, deal)
    if (deal.ean) existingByEan.set(deal.ean, productId)
  })
  await updateProductsById(client, pendingUpdates)

  return plans.map((plan) => {
    if (plan.kind === 'ean') return plan.productId
    if (plan.kind === 'pending-ean') {
      const productId = idByExternal.get(plan.creatorExternalId)
      if (!productId) throw new Error('Missing product for shared EAN')
      return productId
    }
    const productId = idByExternal.get(plan.externalId)
    if (!productId) throw new Error(`Missing product ${plan.externalId}`)
    return productId
  })
}

async function updateProductsById(client: Queryable, updates: Map<string, FeedProduct>) {
  if (updates.size === 0) return
  const rows = [...updates.entries()]
  await client.query(
    `update products as p
     set brand = coalesce(v.brand, p.brand),
         name = v.name,
         category = v.category,
         image_url = v.image_url,
         updated_at = now()
     from unnest($1::uuid[], $2::text[], $3::text[], $4::text[], $5::text[])
       as v(id, brand, name, category, image_url)
     where p.id = v.id`,
    [
      rows.map(([id]) => id),
      rows.map(([, deal]) => deal.brand ?? null),
      rows.map(([, deal]) => deal.name),
      rows.map(([, deal]) => deal.category),
      rows.map(([, deal]) => deal.imageUrl ?? null),
    ],
  )
}

type ResolvedDeal = { deal: FeedProduct; storeId: string; productId: string }

async function loadHistory(client: Queryable, deals: ResolvedDeal[]) {
  const history = new Map<string, PricePoint[]>()
  if (deals.length === 0) return history

  const result = await client.query<{ product_id: string; store_id: string; price: string; observed_at: Date | string }>(
    `select product_id, store_id, price, observed_at
     from price_observations
     where observed_at >= now() - interval '90 days'
       and (product_id, store_id) in (
         select * from unnest($1::uuid[], $2::uuid[])
       )
     order by observed_at asc`,
    [deals.map((deal) => deal.productId), deals.map((deal) => deal.storeId)],
  )

  for (const row of result.rows) {
    const key = pairKey(row.product_id, row.store_id)
    const points = history.get(key) ?? []
    points.push({
      price: Number(row.price),
      observedAt: row.observed_at instanceof Date ? row.observed_at.toISOString() : new Date(row.observed_at).toISOString(),
    })
    history.set(key, points)
  }
  return history
}

async function loadCompetitorOffers(client: Queryable, deals: ResolvedDeal[]) {
  const competitors = new Map<string, Array<{ storeId: string; price: number }>>()
  const productIds = [...new Set(deals.map((deal) => deal.productId))]
  if (productIds.length === 0) return competitors

  const result = await client.query<{ product_id: string; store_id: string; price: string }>(
    `select o.product_id, o.store_id, o.price
     from offers o
     where o.product_id = any($1::uuid[])
       and o.stock = 'in_stock'
       and o.last_seen_at >= now() - interval '7 days'
     order by o.price asc`,
    [productIds],
  )

  for (const row of result.rows) {
    const list = competitors.get(row.product_id) ?? []
    list.push({ storeId: row.store_id, price: Number(row.price) })
    competitors.set(row.product_id, list)
  }
  return competitors
}

function scoreResolvedDeals(
  deals: ResolvedDeal[],
  history: Map<string, PricePoint[]>,
  competitors: Map<string, Array<{ storeId: string; price: number }>>,
) {
  const earlierInChunk: Array<{ productId: string; storeId: string; price: number; inStock: boolean }> = []

  return deals.map((resolved) => {
    const points = history.get(pairKey(resolved.productId, resolved.storeId)) ?? []
    const competitorPrices = [
      ...(competitors.get(resolved.productId) ?? [])
        .filter((offer) => offer.storeId !== resolved.storeId)
        .map((offer) => offer.price),
      ...earlierInChunk
        .filter((offer) => offer.productId === resolved.productId && offer.storeId !== resolved.storeId && offer.inStock)
        .map((offer) => offer.price),
    ].filter(Number.isFinite)

    const score = calculateDealScore({
      currentPrice: resolved.deal.currentPrice,
      referencePrice: resolved.deal.referencePrice,
      history30: points.filter((point) => Date.now() - new Date(point.observedAt).getTime() <= 30 * 86400000),
      history90: points,
      competitorPrices,
      inStock: resolved.deal.inStock,
    })

    earlierInChunk.push({
      productId: resolved.productId,
      storeId: resolved.storeId,
      price: resolved.deal.currentPrice,
      inStock: resolved.deal.inStock !== false,
    })

    return { ...resolved, score }
  })
}

async function upsertOffers(
  client: Queryable,
  deals: Array<ResolvedDeal & { score: ReturnType<typeof calculateDealScore> }>,
) {
  const offers = new Map<string, string>()
  if (deals.length === 0) return offers

  const unique = new Map<string, ResolvedDeal>()
  for (const deal of deals) unique.set(pairKey(deal.productId, deal.storeId), deal)
  const rows = [...unique.values()]

  const result = await client.query<{ id: string; product_id: string; store_id: string }>(
    `insert into offers (product_id, store_id, price, previous_price, stock, product_url, affiliate_url, last_seen_at)
     select x.product_id, x.store_id, x.price, x.previous_price, x.stock, x.product_url, x.affiliate_url, now()
     from unnest(
       $1::uuid[], $2::uuid[], $3::numeric[], $4::numeric[], $5::text[], $6::text[], $7::text[]
     ) as x(product_id, store_id, price, previous_price, stock, product_url, affiliate_url)
     on conflict (product_id, store_id) do update set
       price = excluded.price,
       previous_price = excluded.previous_price,
       stock = excluded.stock,
       product_url = excluded.product_url,
       affiliate_url = excluded.affiliate_url,
       last_seen_at = now()
     returning id, product_id, store_id`,
    [
      rows.map((row) => row.productId),
      rows.map((row) => row.storeId),
      rows.map((row) => row.deal.currentPrice),
      rows.map((row) => row.deal.referencePrice ?? null),
      rows.map((row) => row.deal.inStock === false ? 'out_of_stock' : 'in_stock'),
      rows.map((row) => row.deal.productUrl),
      rows.map((row) => row.deal.affiliateUrl),
    ],
  )

  for (const row of result.rows) offers.set(pairKey(row.product_id, row.store_id), row.id)
  return offers
}

async function insertObservations(client: Queryable, deals: ResolvedDeal[]) {
  if (deals.length === 0) return
  await client.query(
    `insert into price_observations (product_id, store_id, price)
     select * from unnest($1::uuid[], $2::uuid[], $3::numeric[])`,
    [
      deals.map((deal) => deal.productId),
      deals.map((deal) => deal.storeId),
      deals.map((deal) => deal.deal.currentPrice),
    ],
  )
}

async function upsertDealScores(
  client: Queryable,
  deals: Array<ResolvedDeal & { score: ReturnType<typeof calculateDealScore> }>,
  offers: Map<string, string>,
) {
  if (deals.length === 0) return

  const unique = new Map<string, Array<ResolvedDeal & { score: ReturnType<typeof calculateDealScore> }>[number]>()
  for (const deal of deals) unique.set(pairKey(deal.productId, deal.storeId), deal)
  const rows = [...unique.values()]

  await client.query(
    `insert into deal_scores (offer_id, score, label, reasons, calculated_at)
     select x.offer_id, x.score, x.label, x.reasons::jsonb, now()
     from unnest($1::uuid[], $2::int[], $3::text[], $4::text[])
       as x(offer_id, score, label, reasons)
     on conflict (offer_id) do update set
       score = excluded.score,
       label = excluded.label,
       reasons = excluded.reasons,
       calculated_at = now()`,
    [
      rows.map((row) => {
        const offerId = offers.get(pairKey(row.productId, row.storeId))
        if (!offerId) throw new Error('Missing offer id for deal score')
        return offerId
      }),
      rows.map((row) => row.score.score),
      rows.map((row) => row.score.label),
      rows.map((row) => JSON.stringify(row.score.reasons)),
    ],
  )
}

function pairKey(productId: string, storeId: string) {
  return `${productId}:${storeId}`
}
