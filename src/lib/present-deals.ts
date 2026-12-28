import { groupAcrossShops, type CrossShopProduct } from './cross-shop'
import { rotateDailyDeals } from './daily-rank'
import { referenceDiscount } from './ingestion'
import { selectDiverseDeals } from './ranking'
import { groupVariants } from './variants'

type Rankable = CrossShopProduct & {
  name: string
  score: { score: number }
}

export function prepareCatalog<T extends Rankable>(products: T[]) {
  return rankDeals(groupAcrossShops(groupVariants(products)))
}

export function rankDeals<T extends Rankable>(products: T[]) {
  return [...products].sort((left, right) => {
    const scoreDiff = right.score.score - left.score.score
    if (scoreDiff) return scoreDiff
    return referenceDiscount(right) - referenceDiscount(left) || left.name.localeCompare(right.name, 'nb')
  })
}

/** Same default as /deals: daily rotation, at most two cards in a row from one shop. */
export function diverseTop<T extends Rankable>(products: T[], limit = 100, now = new Date()) {
  return selectDiverseDeals(rotateDailyDeals(prepareCatalog(products), now), limit)
}
