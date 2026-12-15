import { groupAcrossShops, type CrossShopProduct } from './cross-shop'
import { referenceDiscount } from './ingestion'
import { selectDiverseDeals } from './ranking'

type Rankable = CrossShopProduct & {
  name: string
  score: { score: number }
}

export function prepareCatalog<T extends Rankable>(products: T[]) {
  return rankDeals(groupAcrossShops(products))
}

export function rankDeals<T extends Rankable>(products: T[]) {
  return [...products].sort((left, right) => {
    const scoreDiff = right.score.score - left.score.score
    if (scoreDiff) return scoreDiff
    return referenceDiscount(right) - referenceDiscount(left) || left.name.localeCompare(right.name, 'nb')
  })
}

/** Same default as /deals: score order, at most two cards in a row from one shop. */
export function diverseTop<T extends Rankable>(products: T[], limit = 100) {
  return selectDiverseDeals(prepareCatalog(products), limit)
}
