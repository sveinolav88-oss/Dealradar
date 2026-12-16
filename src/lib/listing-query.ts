import { CATALOG_CATEGORIES, type CatalogCategory } from './categories'
import { isSubcategoryFor, isSubcategoryLabel } from './subcategories'

export const DISCOUNT_STEPS = [10, 20, 30, 50] as const

export type DiscountStep = (typeof DISCOUNT_STEPS)[number]

export const SORT_OPTIONS = [
  { value: 'best', label: 'Beste deal' },
  { value: 'rabatt', label: 'Størst rabatt' },
  { value: 'lavest', label: 'Laveste pris' },
  { value: 'hoyest', label: 'Høyeste pris' },
  { value: 'nyest', label: 'Nyeste' },
] as const

export type ListingSort = (typeof SORT_OPTIONS)[number]['value']

export type ListingQuery = {
  q: string
  category: CatalogCategory | null
  subcategory: string | null
  merchants: string[]
  minPrice: number | null
  maxPrice: number | null
  minDiscount: DiscountStep | null
  sort: ListingSort
}

export const DEFAULT_LISTING_QUERY: ListingQuery = {
  q: '',
  category: null,
  subcategory: null,
  merchants: [],
  minPrice: null,
  maxPrice: null,
  minDiscount: null,
  sort: 'best',
}

const SORTS = new Set<string>(SORT_OPTIONS.map((option) => option.value))
const MAX_QUERY = 80
const MAX_MERCHANTS = 30
const MAX_PRICE = 1_000_000

export function isDiscountStep(value: number): value is DiscountStep {
  return (DISCOUNT_STEPS as readonly number[]).includes(value)
}

export function parseMoney(value: string | null | undefined) {
  if (value == null) return null
  const normalized = value.trim().replace(/\s/g, '').replace(',', '.')
  if (!normalized || !/^\d+(\.\d+)?$/.test(normalized)) return null
  const amount = Math.round(Number(normalized))
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_PRICE) return null
  return amount
}

export function parseListingQuery(params: URLSearchParams): ListingQuery {
  const q = (params.get('q') ?? '').trim().slice(0, MAX_QUERY)
  const categoryRaw = (params.get('kat') ?? '').trim()
  const category = isCatalogCategory(categoryRaw) ? categoryRaw : null
  const subcategoryRaw = (params.get('under') ?? '').trim()
  const subcategory = isSubcategoryLabel(subcategoryRaw) ? subcategoryRaw : null
  const merchants = [...new Set(params.getAll('butikk').map((merchant) => merchant.trim()).filter(Boolean))].slice(0, MAX_MERCHANTS)
  const discountRaw = Number(params.get('rabatt'))
  const sortRaw = params.get('sorter') ?? ''
  return {
    q,
    category,
    subcategory,
    merchants,
    minPrice: parseMoney(params.get('fra')),
    maxPrice: parseMoney(params.get('til')),
    minDiscount: isDiscountStep(discountRaw) ? discountRaw : null,
    sort: SORTS.has(sortRaw) ? sortRaw as ListingSort : 'best',
  }
}

export function serializeListingQuery(query: ListingQuery) {
  const params = new URLSearchParams()
  if (query.q) params.set('q', query.q)
  if (query.category) params.set('kat', query.category)
  if (query.subcategory) params.set('under', query.subcategory)
  for (const merchant of query.merchants) params.append('butikk', merchant)
  if (query.minPrice != null) params.set('fra', String(query.minPrice))
  if (query.maxPrice != null) params.set('til', String(query.maxPrice))
  if (query.minDiscount != null) params.set('rabatt', String(query.minDiscount))
  if (query.sort !== 'best') params.set('sorter', query.sort)
  return params.toString()
}

export function hasListingFilters(query: ListingQuery) {
  return Boolean(
    query.q
    || query.category
    || query.subcategory
    || query.merchants.length
    || query.minPrice != null
    || query.maxPrice != null
    || query.minDiscount != null,
  )
}

/** Best deal, with no visitor filters: the diverse default list. */
export function isDefaultListing(query: ListingQuery) {
  return query.sort === 'best' && !hasListingFilters(query)
}

export function listingControlCount(query: ListingQuery) {
  let count = 0
  if (query.q) count += 1
  if (query.category) count += 1
  if (query.subcategory) count += 1
  if (query.merchants.length) count += 1
  if (query.minPrice != null || query.maxPrice != null) count += 1
  if (query.minDiscount != null) count += 1
  if (query.sort !== 'best') count += 1
  return count
}

/** Drop filters that do not apply on this page, such as a category chip on a category page. */
export function scopeListingQuery(query: ListingQuery, fixedCategory: string | null): ListingQuery {
  const category = fixedCategory ? null : query.category
  const context = fixedCategory && isCatalogCategory(fixedCategory) ? fixedCategory : category
  const subcategory = context && query.subcategory && isSubcategoryFor(context, query.subcategory)
    ? query.subcategory
    : null
  return {
    ...query,
    q: query.q.trim().slice(0, MAX_QUERY),
    category,
    subcategory,
    merchants: query.merchants.slice(0, MAX_MERCHANTS),
  }
}

export function priceRangeInvalid(query: ListingQuery) {
  return query.minPrice != null && query.maxPrice != null && query.minPrice > query.maxPrice
}

function isCatalogCategory(value: string): value is CatalogCategory {
  return (CATALOG_CATEGORIES as readonly string[]).includes(value)
}
