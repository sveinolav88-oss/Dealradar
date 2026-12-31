import { getAllPartnerDeals } from './all-partner-deals'
import { persistDealSnapshot, saveCatalogSnapshot } from './persistence'
import { toPublishedCatalog } from './published-catalog'

/** Large feeds need most of a 90s window; 25s truncated Globaltools and AktivVinter. */
export const CRON_FEED_TIMEOUT_MS = 90_000
export const CRON_FEED_CONCURRENCY = 4
/** Leave ~70s of the 300s Hobby budget for snapshot, price history, and IndexNow. */
export const CRON_FEED_BUDGET_MS = 230_000

export type CronIngestDeps = {
  getAllPartnerDeals?: typeof getAllPartnerDeals
  persistDealSnapshot?: typeof persistDealSnapshot
  saveCatalogSnapshot?: typeof saveCatalogSnapshot
  now?: () => number
}

export async function ingestPricesForCron(deps: CronIngestDeps = {}) {
  const loadDeals = deps.getAllPartnerDeals ?? getAllPartnerDeals
  const saveSnapshot = deps.saveCatalogSnapshot ?? saveCatalogSnapshot
  const persistDeals = deps.persistDealSnapshot ?? persistDealSnapshot
  const now = deps.now ?? Date.now

  const fetchStarted = now()
  const result = await loadDeals({
    fresh: true,
    concurrency: CRON_FEED_CONCURRENCY,
    retryFailed: true,
    timeoutMs: CRON_FEED_TIMEOUT_MS,
    budgetMs: CRON_FEED_BUDGET_MS,
  })
  const feedFetchMs = now() - fetchStarted

  const snapshotStarted = now()
  const saved = await saveSnapshot(toPublishedCatalog(result))
  const snapshotSaveMs = now() - snapshotStarted
  const { catalog, ...catalogSnapshot } = saved

  const persistStarted = now()
  const priceHistory = await persistDeals(result.candidates)
  const pricePersistenceMs = now() - persistStarted
  const dealsPersisted = priceHistory.observed

  console.log(
    `DealRadar cron ingest: feed fetch ${feedFetchMs}ms, snapshot save ${snapshotSaveMs}ms, price persistence ${pricePersistenceMs}ms, deals persisted ${dealsPersisted}`,
  )

  return {
    result,
    catalog,
    catalogSnapshot,
    priceHistory,
    feedFetchMs,
    snapshotSaveMs,
    pricePersistenceMs,
    dealsPersisted,
  }
}
