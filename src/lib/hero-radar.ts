import { listedDiscount, type ListingCard } from './deal-filters'
import { outboundHref } from './outbound'
import { showsNumericScore } from './score-copy'
import { productPath } from './urls'

/** How many top deals the hero radar can show. Matches the fixed blip slots. */
export const HERO_RADAR_LIMIT = 6

/** Sweep duration. Blip pulses use the same length so a blip lights as the line passes. */
export const RADAR_SWEEP_SECONDS = 18

/**
 * Clockwise from 12 o'clock, kept in the upper half so the featured card
 * can sit on the bottom of the radar without covering a blip.
 */
export const RADAR_SLOTS = [
  { turn: 0.04, radius: 0.66 },
  { turn: 0.14, radius: 0.4 },
  { turn: 0.24, radius: 0.7 },
  { turn: 0.76, radius: 0.7 },
  { turn: 0.86, radius: 0.4 },
  { turn: 0.96, radius: 0.62 },
] as const

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })
const counts = new Intl.NumberFormat('nb-NO')
const osloDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Oslo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const osloShort = new Intl.DateTimeFormat('nb-NO', {
  timeZone: 'Europe/Oslo',
  day: 'numeric',
  month: 'short',
})

export type HeroRadarView = {
  key: string
  name: string
  merchant: string
  imageUrl?: string
  price: string
  beforePrice: string | null
  discount: number
  scoreText: string
  productHref: string
  shopHref: string | null
  label: string
  turn: number
  x: number
  y: number
}

/** First deals in the list the homepage already ranked. Does not sort again. */
export function heroRadarDeals<T>(deals: readonly T[], limit = HERO_RADAR_LIMIT) {
  if (limit <= 0) return []
  return deals.slice(0, limit)
}

/** Percent offset from the top-left of the radar. 12 o'clock is turn 0. */
export function blipOffset(turn: number, radius: number) {
  const angle = turn * Math.PI * 2
  return {
    x: round(50 + Math.sin(angle) * radius * 50),
    y: round(50 - Math.cos(angle) * radius * 50),
  }
}

export function heroFreshness(generatedAt: string, now = new Date()) {
  const updated = new Date(generatedAt)
  if (Number.isNaN(updated.getTime())) return null
  const day = osloDay.format(updated)
  const today = osloDay.format(now)
  if (day === today) return 'oppdatert i dag'
  if (day === previousOsloDay(now)) return 'oppdatert i går'
  return `oppdatert ${osloShort.format(updated)}`
}

export function heroStatsLine(input: {
  dealCount: number
  shopCount: number
  generatedAt: string
  now?: Date
}) {
  if (!Number.isFinite(input.dealCount) || input.dealCount <= 0) return null
  const dealCount = Math.round(input.dealCount)
  const shopCount = Number.isFinite(input.shopCount) && input.shopCount > 0 ? Math.round(input.shopCount) : 0
  const dealWord = dealCount === 1 ? 'deal' : 'deals'
  const shopWord = shopCount === 1 ? 'butikk' : 'butikker'
  const fresh = heroFreshness(input.generatedAt, input.now)
  const line = `${counts.format(dealCount)} ${dealWord} fra ${counts.format(shopCount)} ${shopWord}`
  return fresh ? `${line} · ${fresh}` : line
}

/**
 * Deal count is the published catalog. Shop count is the number of feeds in
 * the snapshot — the same "butikker" figure shown on the deals page — and
 * falls back to distinct merchants when that list is empty.
 */
export function heroSnapshotLine(snapshot: {
  catalog: readonly { merchant: string }[]
  successfulFeeds: readonly unknown[]
  generatedAt: string
}, now = new Date()) {
  const fromFeeds = snapshot.successfulFeeds.length
  const fromDeals = new Set(snapshot.catalog.map((deal) => deal.merchant).filter(Boolean)).size
  return heroStatsLine({
    dealCount: snapshot.catalog.length,
    shopCount: fromFeeds > 0 ? fromFeeds : fromDeals,
    generatedAt: snapshot.generatedAt,
    now,
  })
}

export function toHeroRadarViews(deals: readonly ListingCard[]): HeroRadarView[] {
  return heroRadarDeals(deals).flatMap((deal, index) => {
    const slot = RADAR_SLOTS[index]
    if (!slot) return []
    const discount = listedDiscount(deal)
    const scored = showsNumericScore(deal.scoreSource, deal.historyDays)
    const price = money.format(deal.currentPrice)
    const beforePrice = deal.referencePrice ? money.format(deal.referencePrice) : null
    const scoreText = scored ? `Deal Score ${deal.score.score}` : 'Ny'
    const before = beforePrice ? `, førpris ${beforePrice}` : ''
    const off = discount > 0 ? `, ${discount} prosent rabatt` : ''
    const scoreLabel = scored ? `${scoreText} av 100` : 'ny i utvalget'
    const offset = blipOffset(slot.turn, slot.radius)
    const imageUrl = deal.imageUrl?.startsWith('https://') ? deal.imageUrl : undefined
    return [{
      key: `${deal.merchant}-${deal.id}-${index}`,
      name: deal.name,
      merchant: deal.merchant,
      imageUrl,
      price,
      beforePrice,
      discount,
      scoreText,
      productHref: productPath(deal),
      shopHref: deal.affiliateUrl
        ? outboundHref({ affiliateUrl: deal.affiliateUrl, merchant: deal.merchant, productId: deal.id })
        : null,
      label: `${deal.name} hos ${deal.merchant}, ${price}${before}${off}. ${scoreLabel}.`,
      turn: slot.turn,
      x: offset.x,
      y: offset.y,
    }]
  })
}

function round(value: number) {
  return Math.round(value * 100) / 100
}

function previousOsloDay(now: Date) {
  const [year, month, day] = osloDay.format(now).split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  utc.setUTCDate(utc.getUTCDate() - 1)
  return osloDay.format(utc)
}
