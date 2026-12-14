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

export function scorePartnerProduct<T extends ScoreableProduct>(
  product: T,
  context: PriceContext | undefined,
  databaseChecked: boolean,
) {
  const hasHistory = Boolean(context && context.history90.length > 0)
  const score = calculateDealScore({
    currentPrice: product.currentPrice,
    referencePrice: product.referencePrice,
    history30: context?.history30,
    history90: context?.history90,
    // An empty list means we looked and found no competitor. Omitting it
    // keeps the feed-only path unchanged when the database is unavailable.
    competitorPrices: context?.competitorPrices ?? (databaseChecked ? [] : undefined),
    inStock: product.inStock,
  })

  return {
    ...product,
    score,
    publishable: Boolean(product.affiliateUrl && isValidAffiliateUrl(product.affiliateUrl) && score.publishable),
    scoreSource: hasHistory ? 'history' as const : 'feed' as const,
    history30: context?.history30,
    history90: context?.history90,
  }
}
