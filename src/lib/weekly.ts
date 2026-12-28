import type { CrossShopProduct } from './cross-shop'
import { rotateDailyDeals } from './daily-rank'
import { prepareCatalog } from './present-deals'
import { selectDiverseDeals } from './ranking'

const WEEK_MS = 7 * 86400000

type WeeklyProduct = CrossShopProduct & {
  name: string
  score: { score: number }
  referencePrice?: number | null
  history90?: { price: number; observedAt: string }[]
  weekMove?: 'drop' | 'new' | null
}

export function priceMovedThisWeek(deal: WeeklyProduct, now = Date.now()) {
  const points = (deal.history90 ?? []).filter((point) => Number.isFinite(point.price) && point.price > 0 && Number.isFinite(new Date(point.observedAt).getTime()))
  if (!points.length) return null
  const older = points.filter((point) => now - new Date(point.observedAt).getTime() > WEEK_MS)
  if (older.length && deal.currentPrice < Math.min(...older.map((point) => point.price)) * 0.98) return 'drop' as const
  const first = Math.min(...points.map((point) => new Date(point.observedAt).getTime()))
  const recentDiscount = deal.referencePrice && deal.referencePrice > deal.currentPrice * 1.15
  if (now - first <= WEEK_MS && recentDiscount) return 'new' as const
  return null
}

function movedThisWeek(deal: WeeklyProduct, now: number) {
  if (deal.weekMove === 'drop' || deal.weekMove === 'new') return true
  if (deal.weekMove === null) return false
  return priceMovedThisWeek(deal, now) != null
}

export function selectWeeklyDeals<T extends WeeklyProduct>(products: T[], now = Date.now()) {
  const catalog = prepareCatalog(products)
  const moved = catalog.filter((deal) => movedThisWeek(deal, now))
  if (moved.length > 0) {
    return { deals: selectDiverseDeals(moved, 24), basis: 'week' as const }
  }
  return { deals: selectDiverseDeals(rotateDailyDeals(catalog, new Date(now)), 12), basis: 'current' as const }
}
