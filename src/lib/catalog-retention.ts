import { selectDiverseDeals } from './ranking'
import type { PublishedCatalog } from './published-catalog'

type SnapshotDeal = PublishedCatalog['catalog'][number] & {
  merchant: string
  name: string
  score: { score: number }
}

/**
 * A build that loses several feeds, or most of the publishable deals, must not
 * replace a healthy snapshot. 191 deals after 2,635 is this case. A modest
 * drop while the same feeds still answer is kept.
 */
export function isSevereRegression(previous: PublishedCatalog | null, next: PublishedCatalog) {
  if (!previous) return false
  if (previous.publishableCount < 100 && previous.successfulFeeds.length < 8) return false
  const previousFeeds = previous.successfulFeeds.length
  const nextFeeds = next.successfulFeeds.length
  const lostFeeds = previousFeeds - nextFeeds
  const dealRatio = previous.publishableCount === 0 ? 1 : next.publishableCount / previous.publishableCount
  if (previous.publishableCount >= 100 && dealRatio < 0.5) return true
  return previousFeeds >= 8 && lostFeeds >= 4 && dealRatio < 0.8
}

/**
 * Products from a feed that failed or downloaded incompletely stay in the catalog.
 * The new rows replace a merchant only when that feed downloaded completely.
 */
export function retainFailedFeeds(previous: PublishedCatalog | null, next: PublishedCatalog) {
  if (!previous) return { catalog: next, retainedMerchants: [] as string[] }
  const succeeded = new Set(next.successfulFeeds.map((feed) => feed.merchant))
  const failed = new Set(next.errors.map((error) => error.merchant))
  const retainedMerchants = previous.successfulFeeds
    .map((feed) => feed.merchant)
    .filter((merchant) => failed.has(merchant) && !succeeded.has(merchant))
  if (retainedMerchants.length === 0) return { catalog: next, retainedMerchants }

  const keptMerchants = new Set(retainedMerchants)
  const kept = (previous.catalog as SnapshotDeal[]).filter((deal) => keptMerchants.has(deal.merchant))
  const catalog = [...(next.catalog as SnapshotDeal[]), ...kept].sort(byScore)
  const successfulFeeds = [
    ...next.successfulFeeds,
    ...previous.successfulFeeds.filter((feed) => keptMerchants.has(feed.merchant)),
  ]
  const merged: PublishedCatalog = {
    ...next,
    catalog,
    deals: selectDiverseDeals(catalog),
    publishableCount: catalog.length,
    successfulFeeds,
  }
  return { catalog: merged, retainedMerchants }
}

export function resolveCatalogUpdate(previous: PublishedCatalog | null, next: PublishedCatalog) {
  const retained = retainFailedFeeds(previous, next)
  if (previous && isSevereRegression(previous, retained.catalog)) {
    return {
      save: false as const,
      catalog: previous,
      retainedMerchants: [] as string[],
      reason: `refusing to replace ${previous.publishableCount} deals from ${previous.successfulFeeds.length} feeds with ${retained.catalog.publishableCount} deals from ${retained.catalog.successfulFeeds.length} feeds`,
    }
  }
  return {
    save: true as const,
    catalog: retained.catalog,
    retainedMerchants: retained.retainedMerchants,
    reason: '',
  }
}

function byScore(left: SnapshotDeal, right: SnapshotDeal) {
  return right.score.score - left.score.score || left.name.localeCompare(right.name, 'nb')
}
