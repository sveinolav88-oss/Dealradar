import assert from 'node:assert/strict'
import { test } from 'node:test'
import { categoryCopy } from '../src/lib/category-copy'
import { groupAcrossShops, isReliableGtin } from '../src/lib/cross-shop'
import { showsNumericScore } from '../src/lib/score-copy'
import { selectWeeklyDeals } from '../src/lib/weekly'

const ean = '7040059787807'

function product(extra: Record<string, unknown>) {
  return {
    id: '1',
    name: 'Didriksons Arvid Fiberdunjakke',
    merchant: 'AktivVinter.no',
    currentPrice: 900,
    referencePrice: 1400,
    score: { score: 70 },
    ean,
    brand: 'Didriksons',
    ...extra,
  }
}

test('the same barcode in two shops becomes the cheaper card', () => {
  assert.equal(isReliableGtin(ean), true)
  assert.equal(isReliableGtin('7040059787808'), false)
  assert.equal(isReliableGtin('0000000000000'), false)
  const grouped = groupAcrossShops([
    product({ id: 'a', merchant: 'AktivVinter.no', currentPrice: 900 }),
    product({ id: 'b', merchant: 'Satana.no', currentPrice: 750, score: { score: 66 } }),
    product({ id: 'c', name: 'Ullsokker', merchant: 'Kule Sokker', ean: null, currentPrice: 99 }),
  ])
  assert.equal(grouped.length, 2)
  const jacket = grouped.find((deal) => deal.name.includes('Didriksons'))
  assert.equal(jacket?.id, 'b')
  assert.equal(jacket?.currentPrice, 750)
  assert.equal(jacket?.shopCount, 2)
  assert.equal(grouped.find((deal) => deal.id === 'c')?.shopCount, 1)
})

test('the same title in two shops becomes one card even when one barcode is missing', () => {
  const grouped = groupAcrossShops([
    product({ id: 'a', name: 'Furmaster Ullskrape røytekarde - 6,5cm', merchant: 'Sportshund', ean: '4016598566640', brand: 'Karlie Flamingo', currentPrice: 69 }),
    product({ id: 'b', name: 'Furmaster Ullskrape røytekarde - 6,5cm', merchant: 'Tropehagen.no', ean: null, brand: null, currentPrice: 69 }),
  ])
  assert.equal(grouped.length, 1)
  assert.equal(grouped[0]?.shopCount, 2)
})

test('different products that share a bad or mismatched barcode stay apart', () => {
  const grouped = groupAcrossShops([
    product({ id: 'jacket', name: 'Helly Hansen Verglas jakke', merchant: 'AktivVinter.no' }),
    product({ id: 'pants', name: 'Helly Hansen Verglas bukse', merchant: 'Satana.no', currentPrice: 400 }),
    product({ id: 'copy', merchant: 'Kule Sokker', ean: '7040059787808' }),
  ])
  assert.equal(grouped.length, 3)
  assert.equal(grouped.every((deal) => deal.shopCount === 1), true)
})

test('a numeric score waits for three days of history', () => {
  assert.equal(showsNumericScore('history', 3), true)
  assert.equal(showsNumericScore('history', 2), false)
  assert.equal(showsNumericScore('feed', undefined), false)
  assert.equal(showsNumericScore('history', undefined), true)
})

test('category copy does not promise a score for every animal product', () => {
  const copy = categoryCopy('Dyr')
  assert.equal(/se dyr som passerer/i.test(`${copy.title} ${copy.description} ${copy.intro}`), false)
  assert.match(copy.description, /hund/i)
  assert.equal(categoryCopy('Elektronikk').title, 'Elektronikk på tilbud')
  assert.equal(categoryCopy('Verktøy').title, 'Verktøy på tilbud')
})

test('weekly picks use the snapshot flag and otherwise the current top list', () => {
  const deals = [
    product({ id: 'drop', weekMove: 'drop', currentPrice: 500, score: { score: 80 } }),
    product({ id: 'flat', weekMove: null, merchant: 'Satana.no', ean: null, name: 'Annen vare helt flat', score: { score: 90 } }),
  ]
  const week = selectWeeklyDeals(deals)
  assert.equal(week.basis, 'week')
  assert.deepEqual(week.deals.map((deal) => deal.id), ['drop'])

  const current = selectWeeklyDeals(deals.map((deal) => ({ ...deal, weekMove: null })))
  assert.equal(current.basis, 'current')
  assert.equal(current.deals.length, 2)
})
