import assert from 'node:assert/strict'
import { test } from 'node:test'
import { campaignDeals } from '../src/lib/campaign-deals'
import {
  activeCampaign,
  campaignBySlug,
  campaignMetadata,
  campaignPath,
  campaignWindowLabel,
  campaigns,
  isCampaignActive,
  isMonthDayInWindow,
  osloMonthDay,
} from '../src/lib/campaigns'
import type { CatalogItem } from '../src/lib/deal-filters'
import type { CatalogDeal } from '../src/lib/published-catalog'
import { buildSitemap } from '../src/lib/seo'

const RESERVED = new Set([
  'deals',
  'kategorier',
  'butikker',
  'admin',
  'api',
  'kontakt',
  'om-oss',
  'personvern',
  'informasjonskapsler',
  'affiliate',
  'tilbud',
  'ukens-beste',
  'dagens-beste-tilbud',
  'slik-fungerer-det',
])

function at(iso: string) {
  return new Date(iso)
}

test('season windows use the Oslo calendar and do not overlap', () => {
  assert.equal(activeCampaign(at('2026-12-16T12:00:00Z'))?.slug, 'romjulssalg')
  assert.equal(activeCampaign(at('2026-12-14T22:30:00Z')), null)
  assert.equal(osloMonthDay(at('2026-12-14T23:30:00Z')).day, 15)
  assert.equal(activeCampaign(at('2026-12-14T23:30:00Z'))?.slug, 'romjulssalg')
  assert.equal(activeCampaign(at('2026-12-31T22:30:00Z'))?.slug, 'romjulssalg')
  assert.equal(activeCampaign(at('2026-12-31T23:30:00Z'))?.slug, 'januarsalg')
  assert.equal(activeCampaign(at('2027-01-31T12:00:00Z'))?.slug, 'januarsalg')
  assert.equal(activeCampaign(at('2027-02-01T12:00:00Z')), null)
  assert.equal(activeCampaign(at('2026-11-19T12:00:00Z')), null)
  assert.equal(activeCampaign(at('2026-11-20T12:00:00Z'))?.slug, 'black-friday')
  assert.equal(activeCampaign(at('2026-11-30T22:30:00Z'))?.slug, 'black-friday')
  assert.equal(activeCampaign(at('2026-11-30T23:30:00Z')), null)

  for (const year of [2026, 2028]) {
    const cursor = new Date(Date.UTC(year, 0, 1, 12))
    const end = Date.UTC(year + 1, 0, 1, 12)
    while (cursor.getTime() < end) {
      const matches = campaigns.filter((campaign) => isCampaignActive(campaign, cursor))
      assert.ok(matches.length <= 1, `${cursor.toISOString()} matched ${matches.map((item) => item.slug).join(',')}`)
      cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
  }
})

test('a window can wrap across New Year without a live campaign doing so', () => {
  const start = { month: 12, day: 15 }
  const end = { month: 1, day: 6 }
  assert.equal(isMonthDayInWindow({ month: 12, day: 20 }, start, end), true)
  assert.equal(isMonthDayInWindow({ month: 1, day: 6 }, start, end), true)
  assert.equal(isMonthDayInWindow({ month: 1, day: 7 }, start, end), false)
  assert.equal(isMonthDayInWindow({ month: 12, day: 14 }, start, end), false)
  assert.equal(campaigns.some((campaign) => campaign.start.month > campaign.end.month), false)
})

test('campaign copy, slugs and sitemap entries stay in sync', () => {
  const slugs = campaigns.map((campaign) => campaign.slug)
  assert.equal(new Set(slugs).size, slugs.length)
  for (const campaign of campaigns) {
    assert.match(campaign.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.equal(RESERVED.has(campaign.slug), false)
    assert.ok(campaign.faqs.length >= 2)
    assert.ok(campaign.intro.length > 40)
    assert.ok(campaign.offSeasonIntro.length > 40)
    assert.equal(campaignPath(campaign), `/${campaign.slug}`)
    assert.equal(campaignBySlug(campaign.slug)?.h1, campaign.h1)
  }
  assert.equal(campaignWindowLabel(campaigns[0]), '15.–31. desember')
  assert.equal(campaignWindowLabel(campaigns[1]), '1.–31. januar')

  const urls = buildSitemap(at('2026-12-16T12:00:00Z'), []).map((entry) => entry.url)
  for (const campaign of campaigns) {
    const url = `https://www.dealradar.no${campaignPath(campaign)}`
    assert.equal(urls.filter((item) => item === url).length, 1)
  }
  const romjul = buildSitemap(at('2026-12-16T12:00:00Z'), []).find((entry) => entry.url.endsWith('/romjulssalg'))
  const januar = buildSitemap(at('2026-12-16T12:00:00Z'), []).find((entry) => entry.url.endsWith('/januarsalg'))
  assert.equal(romjul?.priority, 0.8)
  assert.equal(januar?.priority, 0.5)
})

test('metadata stays indexable and tells the truth outside the window', () => {
  const romjul = campaignBySlug('romjulssalg')
  assert.ok(romjul)
  const inSeason = campaignMetadata(romjul, at('2026-12-16T12:00:00Z'))
  const offSeason = campaignMetadata(romjul, at('2026-02-01T12:00:00Z'))
  assert.equal(inSeason.description, romjul.description)
  assert.equal(offSeason.description, romjul.offSeasonDescription)
  assert.deepEqual(inSeason.alternates, { canonical: '/romjulssalg' })
  assert.deepEqual(inSeason.robots, { index: true, follow: true })
  assert.deepEqual(offSeason.robots, { index: true, follow: true })
  assert.equal(offSeason.description?.includes('ikke i gang'), true)
})

function deal(overrides: Partial<CatalogItem> & Pick<CatalogItem, 'id' | 'name' | 'merchant'>): CatalogDeal {
  return {
    category: 'Dyr',
    currentPrice: 100,
    referencePrice: 200,
    score: { score: 70, label: 'GOOD', reasons: ['50% under oppgitt referansepris'] },
    affiliateUrl: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2',
    ...overrides,
  } as CatalogDeal
}

test('seasonal lists keep homepage merchant diversity and group categories', () => {
  const deals = [
    deal({ id: 'a1', name: 'Alfa en', merchant: 'Alfa', score: { score: 90 }, category: 'Dyr' }),
    deal({ id: 'a2', name: 'Alfa to', merchant: 'Alfa', score: { score: 80 }, category: 'Dyr' }),
    deal({ id: 'a3', name: 'Alfa tre', merchant: 'Alfa', score: { score: 70 }, category: 'Dyr' }),
    deal({ id: 'b1', name: 'Beta en', merchant: 'Beta', score: { score: 60 }, category: 'Dyr' }),
    deal({ id: 'c1', name: 'Gamma en', merchant: 'Gamma', score: { score: 50 }, category: 'Klær og sko' }),
    deal({ id: 'c2', name: 'Gamma to', merchant: 'Gamma', score: { score: 40 }, category: 'Klær og sko' }),
    deal({ id: 'c3', name: 'Gamma tre', merchant: 'Gamma', score: { score: 30 }, category: 'Klær og sko' }),
  ]
  const { listing, sections } = campaignDeals(deals)
  assert.deepEqual(listing.deals.map((item) => item.merchant), ['Alfa', 'Alfa', 'Beta', 'Alfa', 'Gamma', 'Gamma', 'Gamma'])
  assert.equal(listing.capped, false)
  assert.deepEqual(sections.map((section) => section.category), ['Klær og sko', 'Dyr'])
  assert.equal(sections[0]?.href, '/kategorier/klaer-og-sko')
  assert.equal(sections[1]?.deals.length, 4)
})
