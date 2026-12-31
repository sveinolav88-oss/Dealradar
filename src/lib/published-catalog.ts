import bundledSnapshot from '../../data/catalog-snapshot.json'
import type { PartnerCatalog } from './all-partner-deals'
import { isSevereRegression } from './catalog-retention'
import { databaseConfigured, getPool } from './db'
import { countHistoryDays } from './deal-engine'
import { priceMovedThisWeek } from './weekly'

export type CatalogDeal = Omit<PartnerCatalog['catalog'][number], 'history30' | 'history90'> & {
  historyDays?: number
  weekMove?: 'drop' | 'new' | null
}

export type PublishedCatalog = {
  generatedAt: string
  deals: CatalogDeal[]
  catalog: CatalogDeal[]
  publishableCount: number
  successfulFeeds: PartnerCatalog['successfulFeeds']
  errors: PartnerCatalog['errors']
  feedStatus?: PartnerCatalog['feedStatus']
  partnerCount: number
  priceHistory: PartnerCatalog['priceHistory']
}

const EMPTY_GENERATED_AT = '1970-01-01T00:00:00.000Z'
const MEMORY_TTL_MS = 5 * 60 * 1000

const EMPTY: PublishedCatalog = {
  generatedAt: EMPTY_GENERATED_AT,
  deals: [],
  catalog: [],
  publishableCount: 0,
  successfulFeeds: [],
  errors: [],
  feedStatus: [],
  partnerCount: 0,
  priceHistory: 'unavailable',
}

let memory: { expires: number; value: PublishedCatalog } | null = null

export function clearPublishedCatalogCache() {
  memory = null
}

export function toPublishedCatalog(
  result: Pick<PartnerCatalog, 'deals' | 'catalog' | 'publishableCount' | 'successfulFeeds' | 'errors' | 'partnerCount' | 'priceHistory'> & { feedStatus?: PartnerCatalog['feedStatus'] },
  generatedAt = new Date().toISOString(),
): PublishedCatalog {
  return {
    generatedAt,
    deals: result.deals.map(slimDeal),
    catalog: result.catalog.map(slimDeal),
    publishableCount: result.publishableCount,
    successfulFeeds: result.successfulFeeds,
    errors: result.errors,
    feedStatus: result.feedStatus ?? [],
    partnerCount: result.partnerCount,
    priceHistory: result.priceHistory,
  }
}

/** Prefer a newer snapshot, but never a thin one over a much fuller older one. */
export function pickCatalog(bundled: PublishedCatalog, stored: PublishedCatalog | null): PublishedCatalog {
  if (!stored || !Number.isFinite(Date.parse(stored.generatedAt))) return bundled
  if (stored.publishableCount === 0 && bundled.publishableCount > 0) return bundled
  const bundledAt = Date.parse(bundled.generatedAt)
  const storedAt = Date.parse(stored.generatedAt)
  const newer = !Number.isFinite(bundledAt) || storedAt >= bundledAt ? stored : bundled
  const older = newer === stored ? bundled : stored
  if (isSevereRegression(older, newer)) return older
  return newer
}

/** Direct read for the build and the cron. Page renders skip the database during `next build`. */
export async function readStoredCatalog(): Promise<PublishedCatalog | null> {
  return readSnapshot(false)
}

export function catalogFromUnknown(value: unknown): PublishedCatalog {
  if (!value || typeof value !== 'object') return EMPTY
  const record = value as Partial<PublishedCatalog>
  if (!Array.isArray(record.catalog) || !Array.isArray(record.deals)) return EMPTY
  return {
    generatedAt: typeof record.generatedAt === 'string' ? record.generatedAt : EMPTY.generatedAt,
    deals: record.deals as PublishedCatalog['deals'],
    catalog: record.catalog as PublishedCatalog['catalog'],
    publishableCount: typeof record.publishableCount === 'number' ? record.publishableCount : record.catalog.length,
    successfulFeeds: Array.isArray(record.successfulFeeds) ? record.successfulFeeds : [],
    errors: Array.isArray(record.errors) ? record.errors : [],
    feedStatus: Array.isArray(record.feedStatus) ? record.feedStatus : [],
    partnerCount: typeof record.partnerCount === 'number' ? record.partnerCount : 0,
    priceHistory: record.priceHistory === 'database' ? 'database' : 'unavailable',
  }
}

/**
 * Catalog for pages, the sitemap, and product routes.
 * Feed downloads happen in the build refresh and the daily cron, not here.
 */
export async function getPublishedCatalog(): Promise<PublishedCatalog> {
  const now = Date.now()
  if (memory && memory.expires > now) return memory.value

  const bundled = catalogFromUnknown(bundledSnapshot)
  const stored = await readStoredSnapshot()
  const value = pickCatalog(bundled, stored)
  memory = { expires: now + MEMORY_TTL_MS, value }
  return value
}

function slimDeal(deal: PartnerCatalog['catalog'][number]): CatalogDeal {
  const copy = {
    ...deal,
    historyDays: countHistoryDays(deal.history90),
    weekMove: priceMovedThisWeek(deal),
  }
  delete copy.history30
  delete copy.history90
  return copy
}

function skipDatabase() {
  return process.env.NEXT_PHASE === 'phase-production-build' || process.env.npm_lifecycle_event === 'build'
}

async function readStoredSnapshot(): Promise<PublishedCatalog | null> {
  return readSnapshot(true)
}

async function readSnapshot(respectBuildSkip: boolean): Promise<PublishedCatalog | null> {
  if ((respectBuildSkip && skipDatabase()) || !databaseConfigured()) return null
  const db = getPool()
  if (!db) return null

  try {
    const result = await db.query<{ payload: unknown }>('select payload from catalog_snapshots where id = 1')
    const row = result.rows[0]
    if (!row) return null
    return catalogFromUnknown(row.payload)
  } catch (error) {
    console.error('DealRadar catalog snapshot unavailable', error instanceof Error ? error.message : error)
    return null
  }
}
