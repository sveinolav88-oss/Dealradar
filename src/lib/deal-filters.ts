import { CATALOG_CATEGORIES, type CatalogCategory } from './categories'
import {
  DEFAULT_LISTING_QUERY,
  isDefaultListing,
  priceRangeInvalid,
  type ListingQuery,
} from './listing-query'
import { publicReasons } from './score-copy'
import { rotateDailyDeals } from './daily-rank'
import { selectDiverseDeals } from './ranking'
import { foldText, isSubcategoryFor, OTHER_SUBCATEGORY, subcategoryLabels, subcategoryOf } from './subcategories'

export const LISTING_PAGE_SIZE = 24
export const HOME_DIVERSE_LIMIT = 12
export const CATEGORY_DIVERSE_LIMIT = 100
const MIN_SUBCATEGORY_COUNT = 3
const MAX_PAGE = 200

export type CatalogItem = {
  id: string
  name: string
  merchant: string
  category: string
  brand?: string | null
  currentPrice: number
  referencePrice?: number | null
  historyDays?: number | null
  weekMove?: 'drop' | 'new' | null
  imageUrl?: string
  affiliateUrl?: string | null
  scoreSource?: 'history' | 'feed' | null
  variantCount?: number
  shopCount?: number
  score: { score: number; label?: string; reasons?: string[] }
}

export type ListingCard = {
  id: string
  name: string
  merchant: string
  category: string
  imageUrl?: string
  currentPrice: number
  referencePrice?: number | null
  affiliateUrl?: string | null
  scoreSource?: 'history' | 'feed'
  historyDays?: number | null
  score: { score: number; label: string; reasons: string[] }
  variantCount?: number
  shopCount?: number
}

export type FacetOption = { value: string; count: number }

export type ListingFacets = {
  categories: FacetOption[]
  subcategories: FacetOption[]
  merchants: FacetOption[]
}

export type ListingResult = {
  matched: number
  capped: boolean
  hasMore: boolean
  priceInvalid: boolean
  page: number
  deals: ListingCard[]
  facets: ListingFacets
}

type MatchSkip = 'category' | 'subcategory' | 'merchant'

export function listedDiscount(deal: { currentPrice: number; referencePrice?: number | null }) {
  if (!deal.referencePrice || deal.referencePrice <= deal.currentPrice) return 0
  return Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
}

export function toListingCard(deal: CatalogItem): ListingCard {
  return {
    id: deal.id,
    name: deal.name,
    merchant: deal.merchant,
    category: deal.category,
    imageUrl: deal.imageUrl,
    currentPrice: deal.currentPrice,
    referencePrice: deal.referencePrice,
    affiliateUrl: deal.affiliateUrl,
    scoreSource: deal.scoreSource ?? undefined,
    historyDays: deal.historyDays,
    score: {
      score: deal.score.score,
      label: deal.score.label ?? '',
      reasons: publicReasons(deal.score.reasons ?? []).slice(0, 2),
    },
    variantCount: deal.variantCount,
    shopCount: deal.shopCount,
  }
}

export function buildListing(
  deals: CatalogItem[],
  query: ListingQuery = DEFAULT_LISTING_QUERY,
  context: { fixedCategory?: string | null; diverseLimit?: number | null; page?: number; pageSize?: number; now?: Date } = {},
): ListingResult {
  const fixedCategory = isCatalogCategory(context.fixedCategory ?? '') ? context.fixedCategory as CatalogCategory : null
  const scopedQuery = fixedCategory ? { ...query, category: null } : query
  const invalidPrice = priceRangeInvalid(scopedQuery)
  const filtered = deals.filter((deal) => matches(deal, scopedQuery, fixedCategory, undefined, invalidPrice))
  const matchedDeals = invalidPrice ? [] : filtered
  const diversify = isDefaultListing(scopedQuery) && context.diverseLimit != null
  let ordered = matchedDeals
  if (!diversify) ordered = sortDeals(matchedDeals, scopedQuery.sort)
  if (diversify) {
    ordered = selectDiverseDeals(rotateDailyDeals(matchedDeals, context.now), context.diverseLimit ?? matchedDeals.length)
  }

  const pageSize = context.pageSize ?? LISTING_PAGE_SIZE
  const page = diversify ? 1 : clampPage(context.page)
  const start = diversify ? 0 : (page - 1) * pageSize
  const slice = diversify ? ordered : ordered.slice(start, start + pageSize)

  return {
    matched: matchedDeals.length,
    capped: diversify && ordered.length < matchedDeals.length,
    hasMore: diversify ? false : start + slice.length < ordered.length,
    priceInvalid: invalidPrice,
    page,
    deals: slice.map(toListingCard),
    facets: {
      categories: fixedCategory ? [] : categoryFacets(deals, scopedQuery),
      subcategories: subcategoryFacets(deals, scopedQuery, fixedCategory),
      merchants: merchantFacets(deals, scopedQuery, fixedCategory),
    },
  }
}

function sortDeals(deals: CatalogItem[], sort: ListingQuery['sort']) {
  if (sort === 'best') return deals
  const copy = [...deals]
  if (sort === 'lavest') copy.sort(byPriceAsc)
  else if (sort === 'hoyest') copy.sort(byPriceDesc)
  else if (sort === 'rabatt') copy.sort(byDiscount)
  else copy.sort(byNewest)
  return copy
}

function byPriceAsc(left: CatalogItem, right: CatalogItem) {
  return left.currentPrice - right.currentPrice || left.name.localeCompare(right.name, 'nb')
}

function byPriceDesc(left: CatalogItem, right: CatalogItem) {
  return right.currentPrice - left.currentPrice || left.name.localeCompare(right.name, 'nb')
}

function byDiscount(left: CatalogItem, right: CatalogItem) {
  return listedDiscount(right) - listedDiscount(left)
    || right.score.score - left.score.score
    || left.name.localeCompare(right.name, 'nb')
}

function byNewest(left: CatalogItem, right: CatalogItem) {
  return recency(left) - recency(right)
    || right.score.score - left.score.score
    || left.name.localeCompare(right.name, 'nb')
}

/**
 * The snapshot has no first-seen time. `weekMove: new` and historyDays are the
 * only recency signals. Deals with no history tie, then fall back to score.
 */
function recency(deal: CatalogItem) {
  if (deal.weekMove === 'new') return 0
  if (typeof deal.historyDays === 'number' && deal.historyDays > 0) return deal.historyDays
  return 100_000
}

function matches(
  deal: CatalogItem,
  query: ListingQuery,
  fixedCategory: CatalogCategory | null,
  skip?: MatchSkip,
  ignorePrice = false,
) {
  const category = fixedCategory ?? (skip === 'category' ? null : query.category)
  if (category && deal.category !== category) return false

  const context = fixedCategory ?? query.category
  if (skip !== 'subcategory' && skip !== 'category' && query.subcategory && context && isSubcategoryFor(context, query.subcategory)) {
    if (subcategoryOf(deal) !== query.subcategory) return false
  }

  if (skip !== 'merchant' && query.merchants.length > 0 && !query.merchants.includes(deal.merchant)) return false

  if (!ignorePrice && query.minPrice != null && deal.currentPrice < query.minPrice) return false
  if (!ignorePrice && query.maxPrice != null && deal.currentPrice > query.maxPrice) return false
  if (query.minDiscount != null && listedDiscount(deal) < query.minDiscount) return false

  if (query.q) {
    const tokens = foldText(query.q).split(' ').filter(Boolean)
    if (tokens.length > 0) {
      const name = foldText(deal.name)
      if (!tokens.every((token) => name.includes(token))) return false
    }
  }
  return true
}

function categoryFacets(deals: CatalogItem[], query: ListingQuery): FacetOption[] {
  const ignorePrice = priceRangeInvalid(query)
  const counts = new Map<string, number>()
  for (const deal of deals) {
    if (!matches(deal, query, null, 'category', ignorePrice)) continue
    counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1)
  }
  const options = CATALOG_CATEGORIES
    .map((category) => ({ value: category, count: counts.get(category) ?? 0 }))
    .filter((option) => option.count > 0 || option.value === query.category)
  return options
}

function subcategoryFacets(deals: CatalogItem[], query: ListingQuery, fixedCategory: CatalogCategory | null): FacetOption[] {
  const context = fixedCategory ?? query.category
  if (!context) return []
  const ignorePrice = priceRangeInvalid(query)
  const counts = new Map<string, number>()
  for (const deal of deals) {
    if (!matches(deal, query, fixedCategory, 'subcategory', ignorePrice)) continue
    const label = subcategoryOf(deal)
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  const selected = query.subcategory
  const options = subcategoryLabels(context)
    .map((label) => ({ value: label, count: counts.get(label) ?? 0 }))
    .filter((option) => option.count >= MIN_SUBCATEGORY_COUNT || option.value === selected)
    .filter((option) => option.count > 0 || option.value === selected)
  const meaningful = options.filter((option) => option.count >= MIN_SUBCATEGORY_COUNT)
  if (meaningful.length < 2 && !selected) return []
  return options
}

function merchantFacets(deals: CatalogItem[], query: ListingQuery, fixedCategory: CatalogCategory | null): FacetOption[] {
  const ignorePrice = priceRangeInvalid(query)
  const counts = new Map<string, number>()
  for (const deal of deals) {
    if (!matches(deal, query, fixedCategory, 'merchant', ignorePrice)) continue
    counts.set(deal.merchant, (counts.get(deal.merchant) ?? 0) + 1)
  }
  for (const merchant of query.merchants) {
    if (!counts.has(merchant)) counts.set(merchant, 0)
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((left, right) => left.value.localeCompare(right.value, 'nb'))
}

function isCatalogCategory(value: string): value is CatalogCategory {
  return (CATALOG_CATEGORIES as readonly string[]).includes(value)
}

function clampPage(page: number | undefined) {
  if (!page || !Number.isFinite(page)) return 1
  return Math.min(MAX_PAGE, Math.max(1, Math.floor(page)))
}

export { DEFAULT_LISTING_QUERY, OTHER_SUBCATEGORY }
