import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAdminAuthorized } from '../src/lib/admin-auth'
import { categoryPath, findPublishedDeal, parseProductSegment, productPath } from '../src/lib/urls'

test('product urls are stable and readable', () => {
  const path = productPath({ id: '30998-34525-90861', name: 'Helly Hansen Loke, Regnjakke', merchant: 'AktivVinter.no' })
  assert.equal(path, '/deals/aktivvinter-no/helly-hansen-loke-regnjakke--30998-34525-90861')
  assert.deepEqual(parseProductSegment('helly-hansen-loke-regnjakke--30998-34525-90861'), {
    slug: 'helly-hansen-loke-regnjakke',
    id: '30998-34525-90861',
  })
  assert.equal(categoryPath('Garn'), '/kategorier/garn')
})

test('legacy id urls resolve to the published deal', () => {
  const deals = [
    { id: '1', name: 'Same id', merchant: 'SolarCamp.no' },
    { id: '1', name: 'Same id', merchant: 'Satana.no' },
    { id: '2', name: 'Unique jacket', merchant: 'AktivVinter.no' },
  ]
  assert.equal(findPublishedDeal(deals, { merchant: 'satana-no', product: 'same-id--1' })?.merchant, 'Satana.no')
  assert.equal(findPublishedDeal(deals, { legacySlug: 'unique-jacket', id: '2' })?.merchant, 'AktivVinter.no')
  assert.equal(findPublishedDeal(deals, { id: '1' }), null)
})

test('admin auth fails closed until ADMIN_PASSWORD is set', () => {
  const previousUser = process.env.ADMIN_USER
  const previousPassword = process.env.ADMIN_PASSWORD
  delete process.env.ADMIN_PASSWORD
  try {
    assert.equal(isAdminAuthorized(`Basic ${btoa('admin:secret')}`), false)
    process.env.ADMIN_USER = 'radar'
    process.env.ADMIN_PASSWORD = 's3cret'
    assert.equal(isAdminAuthorized(`Basic ${btoa('radar:s3cret')}`), true)
    assert.equal(isAdminAuthorized(`Basic ${btoa('radar:nope')}`), false)
    assert.equal(isAdminAuthorized(null), false)
  } finally {
    if (previousUser == null) delete process.env.ADMIN_USER
    else process.env.ADMIN_USER = previousUser
    if (previousPassword == null) delete process.env.ADMIN_PASSWORD
    else process.env.ADMIN_PASSWORD = previousPassword
  }
})
