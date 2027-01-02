import { listedDiscount, toListingCard, type ListingCard } from './deal-filters'
import type { CatalogDeal } from './published-catalog'
import {
  RELATED_DEAL_LIMIT,
  TOPIC_LISTING_LIMIT,
  dealsForTopic,
  relatedTopics,
  topicSnapshotLine,
  type TopicLanding,
} from './landings'
import { rotateDailyDeals } from './daily-rank'
import { prepareCatalog } from './present-deals'
import { selectDiverseDeals } from './ranking'

export type TopicListing = {
  matched: CatalogDeal[]
  deals: ListingCard[]
  relatedDeals: ListingCard[]
  snapshot: string
  maxDiscount: number
}

export function listingForTopic(catalog: CatalogDeal[], landing: TopicLanding, now = new Date()): TopicListing {
  const prepared = prepareCatalog(catalog)
  const matched = dealsForTopic(prepared, landing)
  const ranked = selectDiverseDeals(rotateDailyDeals(matched, now), TOPIC_LISTING_LIMIT)
  const maxDiscount = matched.reduce((highest, deal) => Math.max(highest, listedDiscount(deal)), 0)
  const relatedDeals = matched.length >= RELATED_DEAL_LIMIT
    ? []
    : relatedFallback(prepared, landing, matched, now)

  return {
    matched,
    deals: ranked.map(toListingCard),
    relatedDeals,
    snapshot: topicSnapshotLine(matched.length, maxDiscount),
    maxDiscount,
  }
}

function relatedFallback(
  catalog: CatalogDeal[],
  landing: TopicLanding,
  matched: CatalogDeal[],
  now: Date,
) {
  const taken = new Set(matched.map((deal) => `${deal.merchant}:${deal.id}`))
  const relatedSlugs = relatedTopics(landing)
  const fromRelatedTopics = catalog.filter((deal) => {
    if (taken.has(`${deal.merchant}:${deal.id}`)) return false
    return relatedSlugs.some((topic) => dealsForTopic([deal], topic).length > 0)
  })
  const pool = fromRelatedTopics.length > 0
    ? fromRelatedTopics
    : catalog.filter((deal) => {
      if (taken.has(`${deal.merchant}:${deal.id}`)) return false
      const categories = new Set(
        [landing.category, ...(landing.categories ?? []), ...(landing.categoryLinks ?? [])].filter(Boolean),
      )
      return categories.has(deal.category)
    })
  return selectDiverseDeals(rotateDailyDeals(pool, now), RELATED_DEAL_LIMIT).map(toListingCard)
}
