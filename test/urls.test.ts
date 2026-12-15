import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAdminAuthorized } from '../src/lib/admin-auth'
import { CATALOG_CATEGORIES, categoryFromSlug } from '../src/lib/categories'
import { categoryPath, categorySlug, findPublishedDeal, legacyCategoryRedirects, parseProductSegment, productPath, slugify } from '../src/lib/urls'

test('product urls are stable and readable', () => {
  const path = productPath({ id: '30998-34525-90861', name: 'Helly Hansen Loke, Regnjakke', merchant: 'AktivVinter.no' })
  assert.equal(path, '/deals/aktivvinter-no/helly-hansen-loke-regnjakke--30998-34525-90861')
  assert.deepEqual(parseProductSegment('helly-hansen-loke-regnjakke--30998-34525-90861'), {
    slug: 'helly-hansen-loke-regnjakke',
    id: '30998-34525-90861',
  })
  assert.equal(categoryPath('Garn'), '/kategorier/garn')
})

test('norwegian letters in slugs match category pages', () => {
  assert.equal(slugify('Klær og sko'), 'klaer-og-sko')
  assert.equal(slugify('Skjønnhet og personlig pleie'), 'skjonnhet-og-personlig-pleie')
  assert.equal(slugify('Båt'), 'bat')
  assert.equal(slugify('ÆØÅ'), 'aeoa')
  assert.equal(categoryFromSlug(categorySlug('Klær og sko')), 'Klær og sko')
  assert.equal(categoryFromSlug(categorySlug('Skjønnhet og personlig pleie')), 'Skjønnhet og personlig pleie')
  assert.equal(categoryPath('Klær og sko'), '/kategorier/klaer-og-sko')
  assert.equal(categoryPath('Skjønnhet og personlig pleie'), '/kategorier/skjonnhet-og-personlig-pleie')
  for (const category of CATALOG_CATEGORIES) {
    assert.equal(categoryFromSlug(categorySlug(category)), category)
  }

  const redirects = legacyCategoryRedirects()
  assert.deepEqual(redirects.map((redirect) => [redirect.source, redirect.destination, redirect.permanent]), [
    ['/kategorier/kl-r-og-sko', '/kategorier/klaer-og-sko', true],
    ['/kategorier/skj-nnhet-og-personlig-pleie', '/kategorier/skjonnhet-og-personlig-pleie', true],
  ])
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
