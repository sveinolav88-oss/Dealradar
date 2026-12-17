import { isValidAffiliateUrl } from './affiliate-guard'
import { isPlaceholderProduct } from './partner-ads'

/** Kept under the cron time budget. Tracked products are refreshed first. */
export const PRICE_INGEST_LIMIT = 400

export type IngestibleProduct = {
  id: string
  merchant: string
  name: string
  currentPrice: number
  referencePrice?: number | null
  productUrl?: string
  affiliateUrl?: string | null
  inStock?: boolean
}

export function externalProductId(merchant: string, id: string) {
  return `${merchant}:${id}`
}

/** Two feeds for one shop can list the same id. The first copy wins. */
export function dedupeMerchantProducts<T extends { id: string; merchant: string }>(products: T[]) {
  const seen = new Set<string>()
  const unique: T[] = []
  for (const product of products) {
    const key = `${product.merchant}\0${product.id}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(product)
  }
  return unique
}

export function referenceDiscount(product: { currentPrice: number; referencePrice?: number | null }) {
  if (!product.referencePrice || product.referencePrice <= product.currentPrice) return 0
  return 1 - product.currentPrice / product.referencePrice
}

export function selectIngestionCandidates<T extends IngestibleProduct>(products: T[], tracked: Set<string>, limit = PRICE_INGEST_LIMIT) {
  const eligible = products.filter((product) => (
    product.inStock !== false
    && Boolean(product.productUrl)
    && isValidAffiliateUrl(product.affiliateUrl)
    && !isPlaceholderProduct(product.name)
  ))
  const byDiscount = (a: T, b: T) => referenceDiscount(b) - referenceDiscount(a) || a.id.localeCompare(b.id)
  const known = eligible.filter((product) => tracked.has(externalProductId(product.merchant, product.id))).sort(byDiscount)
  const unseen = eligible.filter((product) => !tracked.has(externalProductId(product.merchant, product.id)) && referenceDiscount(product) > 0).sort(byDiscount)
  return [...known, ...unseen].slice(0, limit)
}
