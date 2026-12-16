import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ListingCard } from '../src/lib/deal-filters'
import { outboundHref } from '../src/lib/outbound'
import {
  HERO_RADAR_LIMIT,
  RADAR_SLOTS,
  blipOffset,
  heroFreshness,
  heroRadarDeals,
  heroSnapshotLine,
  heroStatsLine,
  toHeroRadarViews,
} from '../src/lib/hero-radar'

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })
const counts = new Intl.NumberFormat('nb-NO')
const osloShort = new Intl.DateTimeFormat('nb-NO', { timeZone: 'Europe/Oslo', day: 'numeric', month: 'short' })

function card(extra: Partial<ListingCard> = {}): ListingCard {
  return {
    id: '2082407',
    name: 'APC KVM',
    merchant: 'Proshop.no',
    category: 'Elektronikk',
    currentPrice: 280,
    referencePrice: 2097,
    imageUrl: 'https://www.proshop.no/Images/600x800/2082407.jpg',
    affiliateUrl: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=1',
    scoreSource: 'feed',
    historyDays: 0,
    score: { score: 65, label: 'GOOD', reasons: [] },
    ...extra,
  }
}

test('radar deals keep the homepage order and stop at the blip slots', () => {
  const ranked = [
    card({ id: 'low', name: 'Billig', score: { score: 10, label: '', reasons: [] } }),
    card({ id: 'high', name: 'Dyr', currentPrice: 20, score: { score: 99, label: '', reasons: [] } }),
    ...Array.from({ length: 8 }, (_, index) => card({ id: `n${index}`, name: `Vare ${index}` })),
  ]
  const picked = heroRadarDeals(ranked)
  assert.equal(picked.length, HERO_RADAR_LIMIT)
  assert.equal(picked.length, RADAR_SLOTS.length)
  assert.equal(picked[0]?.id, 'low')
  assert.equal(picked[1]?.id, 'high')
  assert.equal(heroRadarDeals(ranked, 0).length, 0)
})

test('blips are placed clockwise from the top of the radar', () => {
  assert.deepEqual(blipOffset(0, 1), { x: 50, y: 0 })
  assert.deepEqual(blipOffset(0.25, 1), { x: 100, y: 50 })
  const views = toHeroRadarViews([card(), card({ id: '2', name: 'Annen' })])
  assert.equal(views[0]?.turn, RADAR_SLOTS[0].turn)
  assert.deepEqual({ x: views[0]?.x, y: views[0]?.y }, blipOffset(RADAR_SLOTS[0].turn, RADAR_SLOTS[0].radius))
  assert.equal(views[1]?.turn, RADAR_SLOTS[1].turn)
})

test('featured deal uses the product path, outbound shop link, and Norwegian prices', () => {
  const [view] = toHeroRadarViews([card({ imageUrl: 'http://example.com/x.jpg' })])
  assert.ok(view)
  assert.equal(view.imageUrl, undefined)
  assert.equal(view.price, money.format(280))
  assert.equal(view.beforePrice, money.format(2097))
  assert.equal(view.discount, 87)
  assert.equal(view.scoreText, 'Ny')
  assert.equal(view.productHref.includes('2082407'), true)
  assert.equal(view.shopHref, outboundHref({
    affiliateUrl: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=1',
    merchant: 'Proshop.no',
    productId: '2082407',
  }))
  assert.equal(
    view.label,
    `APC KVM hos Proshop.no, ${view.price}, førpris ${view.beforePrice}, 87 prosent rabatt. ny i utvalget.`,
  )
})

test('a deal with three days of history shows Deal Score', () => {
  const [view] = toHeroRadarViews([card({
    scoreSource: 'history',
    historyDays: 3,
    score: { score: 86, label: 'GREAT', reasons: [] },
    affiliateUrl: null,
    referencePrice: null,
    currentPrice: 499,
  })])
  assert.ok(view)
  assert.equal(view.scoreText, 'Deal Score 86')
  assert.equal(view.shopHref, null)
  assert.equal(view.beforePrice, null)
  assert.equal(view.discount, 0)
  assert.match(view.label, /Deal Score 86 av 100\.$/)
})

test('stats are computed in Norwegian and never invent a count', () => {
  const now = new Date('2026-12-16T12:00:00.000Z')
  const catalog = Array.from({ length: 3161 }, (_, index) => ({ merchant: `Butikk ${index % 10}` }))
  const line = heroSnapshotLine({
    catalog,
    successfulFeeds: Array.from({ length: 43 }, () => ({})),
    generatedAt: '2026-12-16T09:21:37.755Z',
  }, now)
  assert.equal(line, `${counts.format(3161)} deals fra 43 butikker · oppdatert i dag`)
  assert.equal(heroStatsLine({ dealCount: 0, shopCount: 43, generatedAt: '2026-12-16T09:21:37.755Z', now }), null)
  assert.equal(heroSnapshotLine({ catalog: [], successfulFeeds: [], generatedAt: '2026-12-16T09:21:37.755Z' }, now), null)
})

test('one deal and one shop use the singular, and an empty feed list counts merchants', () => {
  const now = new Date('2026-12-16T12:00:00.000Z')
  const line = heroSnapshotLine({
    catalog: [{ merchant: 'En butikk' }],
    successfulFeeds: [],
    generatedAt: 'not-a-date',
  }, now)
  assert.equal(line, '1 deal fra 1 butikk')
})

test('freshness follows the Oslo calendar, including summer time', () => {
  const winter = new Date('2026-12-16T12:00:00.000Z')
  assert.equal(heroFreshness('2026-12-16T09:21:37.755Z', winter), 'oppdatert i dag')
  assert.equal(heroFreshness('2026-12-15T20:00:00.000Z', winter), 'oppdatert i går')
  const older = new Date('2026-12-14T12:00:00.000Z')
  assert.equal(heroFreshness(older.toISOString(), winter), `oppdatert ${osloShort.format(older)}`)
  const summer = new Date('2026-07-16T00:30:00.000Z')
  assert.equal(heroFreshness('2026-07-15T20:00:00.000Z', summer), 'oppdatert i går')
  assert.equal(heroFreshness('2026-07-15T22:30:00.000Z', summer), 'oppdatert i dag')
  assert.equal(heroFreshness('1970-01-01T00:00:00.000Z', winter)?.includes('i dag'), false)
})
