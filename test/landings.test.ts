import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MIN_INDEXABLE_DEALS,
  dealsForTopic,
  isTopicIndexable,
  topicBySlug,
  topicLandings,
  topicPath,
  topicSnapshotLine,
} from '../src/lib/landings'

test('search landings have unique slugs, titles and descriptions', () => {
  assert.ok(topicLandings.length >= 25 && topicLandings.length <= 35)
  const slugs = topicLandings.map((landing) => landing.slug)
  const titles = topicLandings.map((landing) => landing.title)
  const descriptions = topicLandings.map((landing) => landing.description)
  assert.equal(new Set(slugs).size, slugs.length)
  assert.equal(new Set(titles).size, titles.length)
  assert.equal(new Set(descriptions).size, descriptions.length)
  for (const landing of topicLandings) {
    assert.match(landing.slug, /^[a-z0-9-]+$/)
    assert.equal(landing.title, `Tilbud på ${landing.label} – beste priser nå`)
    assert.equal(topicPath(landing.slug), `/tilbud/${landing.slug}`)
    assert.ok(landing.intro.length > 80)
    assert.ok((landing.related ?? []).every((slug) => topicBySlug(slug)))
  }
})

test('exclusions keep nearby products off a landing page', () => {
  const champagne = topicBySlug('champagneglass')
  const stovsuger = topicBySlug('stovsuger')
  const dyne = topicBySlug('dyne')
  assert.ok(champagne && stovsuger && dyne)

  const deals = [
    { name: 'Champagneglass Noblesse 6 stk', category: 'Hjem og hage', merchant: 'Barlife.no' },
    { name: 'Bambus sengetøy champagnefarget satinvevd', category: 'Hjem og hage', merchant: 'HOME-TEX' },
    { name: 'Dreame robotstøvsuger L50 Ultra', category: 'Elektronikk', merchant: 'Proshop.no' },
    { name: '30 stk. støvsugerposer til Numatic Henry', category: 'Hjem og hage', merchant: 'Carls.nu NO' },
    { name: 'Gåsedunsdyne 200x220 cm', category: 'Hjem og hage', merchant: 'HOME-TEX' },
    { name: 'Dynetrekk 140x220 cm', category: 'Hjem og hage', merchant: 'HOME-TEX' },
  ]

  assert.deepEqual(dealsForTopic(deals, champagne).map((deal) => deal.name), ['Champagneglass Noblesse 6 stk'])
  assert.deepEqual(dealsForTopic(deals, stovsuger).map((deal) => deal.name), ['Dreame robotstøvsuger L50 Ultra'])
  assert.deepEqual(dealsForTopic(deals, dyne).map((deal) => deal.name), ['Gåsedunsdyne 200x220 cm'])
})

test('snapshot line and index rule follow the match count', () => {
  assert.equal(topicSnapshotLine(12, 45), '12 tilbud akkurat nå, opptil 45 % rabatt')
  assert.equal(topicSnapshotLine(1, 0), '1 tilbud akkurat nå')
  assert.equal(topicSnapshotLine(0, 0), 'Ingen treff akkurat nå.')
  assert.equal(isTopicIndexable(MIN_INDEXABLE_DEALS), true)
  assert.equal(isTopicIndexable(MIN_INDEXABLE_DEALS - 1), false)
})
