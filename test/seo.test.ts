import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { INDEXNOW_KEY, indexNowPayload } from '../src/lib/indexnow'
import { dealsForTopic, indexableTopics, topicLandings } from '../src/lib/landings'
import { buildSitemap, robotsConfig } from '../src/lib/seo'

const sampleDeals = [
  { id: '1', name: 'Didriksons parkas', brand: 'Didriksons', category: 'Vintersport', merchant: 'AktivVinter.no', score: { score: 70 } },
  { id: '2', name: 'Helly Hansen skijakke', brand: 'Helly Hansen', category: 'Vintersport', merchant: 'AktivVinter.no', score: { score: 80 } },
  { id: '3', name: 'Dunjakke dame', brand: null, category: 'Klær og sko', merchant: 'Satana.no', score: { score: 66 } },
  { id: '4', name: 'Ullsokker', brand: null, category: 'Klær og sko', merchant: 'Kule Sokker', score: { score: 65 } },
]

test('robots points at the www sitemap and hides admin and api', () => {
  const robots = robotsConfig()
  assert.equal(robots.sitemap, 'https://www.dealradar.no/sitemap.xml')
  assert.deepEqual(robots.rules, { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] })
})

test('sitemap includes home, lists, indexable landings and each deal', () => {
  const entries = buildSitemap(new Date('2026-12-15T00:00:00Z'), sampleDeals)
  const urls = entries.map((entry) => entry.url)
  assert.ok(urls.includes('https://www.dealradar.no/'))
  assert.ok(urls.includes('https://www.dealradar.no/deals'))
  assert.ok(urls.includes('https://www.dealradar.no/kategorier'))
  assert.ok(urls.includes('https://www.dealradar.no/kategorier/vintersport'))
  assert.ok(urls.includes('https://www.dealradar.no/kategorier/klaer-og-sko'))
  assert.ok(urls.includes('https://www.dealradar.no/kategorier/skjonnhet-og-personlig-pleie'))
  assert.ok(urls.includes('https://www.dealradar.no/kategorier/elektronikk'))
  assert.equal(urls.some((url) => url.includes('/kategorier/kl-r-og-sko')), false)
  assert.equal(urls.some((url) => url.includes('/kategorier/skj-nnhet')), false)
  assert.ok(urls.includes('https://www.dealradar.no/dagens-beste-tilbud'))
  assert.ok(urls.includes('https://www.dealradar.no/romjulssalg'))
  assert.ok(urls.includes('https://www.dealradar.no/januarsalg'))
  assert.ok(urls.includes('https://www.dealradar.no/black-friday'))
  assert.ok(urls.includes('https://www.dealradar.no/ukens-beste'))
  assert.ok(urls.includes('https://www.dealradar.no/slik-fungerer-det'))
  assert.ok(urls.includes('https://www.dealradar.no/butikker'))
  assert.ok(urls.includes('https://www.dealradar.no/butikker/aktivvinter-no'))
  assert.ok(urls.includes('https://www.dealradar.no/om-oss'))
  assert.ok(urls.includes('https://www.dealradar.no/kontakt'))
  assert.ok(urls.includes('https://www.dealradar.no/personvern'))
  assert.ok(urls.includes('https://www.dealradar.no/informasjonskapsler'))
  assert.ok(urls.includes('https://www.dealradar.no/tilbud/vinterjakker'))
  assert.equal(urls.some((url) => url.includes('/tilbud/skijakke')), false)
  assert.equal(urls.some((url) => url.includes('/tilbud/hundeutstyr')), false)
  assert.equal(urls.some((url) => url.includes('/tilbud/sengetoy')), false)
  assert.ok(entries.every((entry) => entry.lastModified instanceof Date))
  assert.equal(urls.filter((url) => url.includes('/deals/')).length, sampleDeals.length)
})

test('topic pages need at least three matching deals before they are indexed', () => {
  assert.equal(dealsForTopic(sampleDeals, topicLandings[0]).length, 3)
  assert.equal(indexableTopics(sampleDeals).some((landing) => landing.slug === 'vinterjakker'), true)
  assert.equal(indexableTopics(sampleDeals).some((landing) => landing.slug === 'skijakke'), false)
  assert.equal(indexableTopics(sampleDeals).some((landing) => landing.slug === 'sokker'), false)
})

test('hundeutstyr includes Dogsome and dog gear in Dyr, then becomes indexable', () => {
  const landing = topicLandings.find((item) => item.slug === 'hundeutstyr')
  assert.ok(landing)
  const deals = [
    { id: 'd1', name: 'Eira Refleks Jakke', brand: 'Dogsome', category: 'Dyr', merchant: 'Dogsome.no', score: { score: 70 } },
    { id: 'd2', name: 'Non-Stop Belt Bag', brand: null, category: 'Dyr', merchant: 'Dogsome.no', score: { score: 66 } },
    { id: 'd3', name: 'Julius K9 Kobbel', brand: 'Julius K9', category: 'Dyr', merchant: 'Dogsome.no', score: { score: 68 } },
    { id: 'd4', name: 'Hurtta halsbånd', brand: 'Hurtta', category: 'Dyr', merchant: 'Utefugl.no', score: { score: 65 } },
    { id: 'd5', name: 'Dueblanding Champion', brand: null, category: 'Dyr', merchant: 'Utefugl.no', score: { score: 65 } },
    { id: 'd6', name: 'Stripet sokk med søt hund', brand: null, category: 'Klær og sko', merchant: 'Kule Sokker', score: { score: 70 } },
  ]
  const matched = dealsForTopic(deals, landing)
  assert.deepEqual(matched.map((deal) => deal.id), ['d1', 'd2', 'd3', 'd4'])
  assert.equal(indexableTopics(deals).some((item) => item.slug === 'hundeutstyr'), true)
  assert.equal(indexableTopics(deals.slice(0, 2)).some((item) => item.slug === 'hundeutstyr'), false)
  const urls = buildSitemap(new Date('2026-12-15T00:00:00Z'), deals).map((entry) => entry.url)
  assert.ok(urls.includes('https://www.dealradar.no/tilbud/hundeutstyr'))
})

test('IndexNow payload uses the public key file', () => {
  const keyFile = readFileSync(new URL(`../public/${INDEXNOW_KEY}.txt`, import.meta.url), 'utf8').trim()
  assert.equal(keyFile, INDEXNOW_KEY)
  const payload = indexNowPayload(['https://www.dealradar.no/deals', 'https://example.com/nope', 'https://www.dealradar.no/deals'])
  assert.equal(payload.host, 'www.dealradar.no')
  assert.equal(payload.keyLocation, `https://www.dealradar.no/${INDEXNOW_KEY}.txt`)
  assert.deepEqual(payload.urlList, ['https://www.dealradar.no/deals'])
})
