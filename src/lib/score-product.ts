import { isValidAffiliateUrl } from './affiliate-guard'
import { calculateDealScore, type PricePoint } from './deal-engine'

export type PriceContext = {
  history30: PricePoint[]
  history90: PricePoint[]
  competitorPrices: number[]
}

export type ScoreableProduct = {
  affiliateUrl?: string | null
  currentPrice: number
  referencePrice?: number | null
  inStock?: boolean
}

/** Before-prices above this multiple of the current price are treated as feed errors. */
export const MAX_REFERENCE_MULTIPLE = 8

export function trustworthyReference(currentPrice: number, referencePrice?: number | null) {
  if (!referencePrice || referencePrice <= currentPrice) return referencePrice ?? null
  if (referencePrice > currentPrice * MAX_REFERENCE_MULTIPLE) return null
  return referencePrice
}

export function scorePartnerProduct<T extends ScoreableProduct>(
  product: T,
  context: PriceContext | undefined,
  databaseChecked: boolean,
) {
  const hasHistory = Boolean(context && context.history90.length > 0)
  const referencePrice = trustworthyReference(product.currentPrice, product.referencePrice)
  const score = calculateDealScore({
    currentPrice: product.currentPrice,
    referencePrice,
    history30: context?.history30,
    history90: context?.history90,
    // An empty list means we looked and found no competitor. Omitting it
    // keeps the feed-only path unchanged when the database is unavailable.
    competitorPrices: context?.competitorPrices ?? (databaseChecked ? [] : undefined),
    inStock: product.inStock,
  })

  return {
    ...product,
    referencePrice,
    score,
    publishable: Boolean(product.affiliateUrl && isValidAffiliateUrl(product.affiliateUrl) && score.publishable),
    scoreSource: hasHistory ? 'history' as const : 'feed' as const,
    history30: context?.history30,
    history90: context?.history90,
  }
}
