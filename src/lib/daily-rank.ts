import { referenceDiscount } from './ingestion'

/** How far a daily shuffle may move a deal relative to Deal Score. */
export const DAILY_ROTATION_SPAN = 8

const osloDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Oslo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export type DailyRankable = {
  id: string
  merchant: string
  name: string
  currentPrice: number
  referencePrice?: number | null
  score: { score: number }
}

/** Calendar date in Europe/Oslo, so the listing flips at Norwegian midnight. */
export function osloDateKey(now = new Date()) {
  return osloDay.format(now)
}

/**
 * Score still dominates, but deals within a few points swap places from day
 * to day. The same Oslo date always yields the same order.
 */
export function rotateDailyDeals<T extends DailyRankable>(deals: T[], now = new Date()) {
  const day = osloDateKey(now)
  return [...deals].sort((left, right) => {
    const priorityDiff = dailyPriority(right, day) - dailyPriority(left, day)
    if (priorityDiff) return priorityDiff
    const scoreDiff = right.score.score - left.score.score
    if (scoreDiff) return scoreDiff
    return referenceDiscount(right) - referenceDiscount(left) || left.name.localeCompare(right.name, 'nb')
  })
}

function dailyPriority(deal: DailyRankable, day: string) {
  return deal.score.score + dailyJitter(deal, day) * DAILY_ROTATION_SPAN
}

function dailyJitter(deal: DailyRankable, day: string) {
  return hash32(`${day}|${deal.merchant}|${deal.id}`) / 0xffffffff
}

function hash32(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}
