import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GET } from '../app/api/out/route'
import { recordClick } from '../src/lib/clicks'
import { getPool } from '../src/lib/db'
import { dealUid, isAllowedAffiliateRedirect, outboundHref } from '../src/lib/outbound'

test('affiliate redirects stay on approved tracking hosts', () => {
  assert.equal(isAllowedAffiliateRedirect('https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fp&uid=dealradar-shop-1'), true)
  assert.equal(isAllowedAffiliateRedirect('https://shop.example/p'), false)
  assert.equal(isAllowedAffiliateRedirect('http://www.partner-ads.com/no/klikbanner.php'), false)
  assert.equal(isAllowedAffiliateRedirect('https://www.partner-ads.com/no/feed_udlaes.php?feedid=1'), false)
  assert.equal(isAllowedAffiliateRedirect('https://jf79.net/c/?si=17030&li=1736463&wi=461494&pid=abc&dl=products%2Fhummel&ws='), true)
  assert.equal(isAllowedAffiliateRedirect('https://jdt8.net/c/?si=17252&li=1746123&wi=461494&pid=abc&dl=products%2Ftshirt&ws='), true)
  assert.equal(isAllowedAffiliateRedirect('https://glp8.net/c/?si=19976&li=1855160&wi=461494&pid=abc&dl=products%2Fsokk&ws='), true)
  assert.equal(isAllowedAffiliateRedirect('https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&ued=https%3A%2F%2Fwww.didriksons.com%2Fno'), true)
  assert.equal(isAllowedAffiliateRedirect('https://www.awin1.com/pclick.php?p=1&a=3203031&m=127571'), true)
  assert.equal(isAllowedAffiliateRedirect('https://www.awin1.com/pclick.php?p=1'), false)
  assert.equal(isAllowedAffiliateRedirect('https://evil.example/c/?si=17030&li=1&wi=461494'), false)
  assert.equal(isAllowedAffiliateRedirect('https://fr135.net/feed?si=1&li=1&wi=1'), false)
  assert.equal(isAllowedAffiliateRedirect('not a url'), false)
})

test('extra affiliate hosts come from the environment', () => {
  const previous = process.env.AFFILIATE_REDIRECT_HOSTS
  process.env.AFFILIATE_REDIRECT_HOSTS = 'track.example.com'
  try {
    assert.equal(isAllowedAffiliateRedirect('https://track.example.com/click?epi=1'), true)
    assert.equal(isAllowedAffiliateRedirect('https://evil.example/track.example.com'), false)
  } finally {
    if (previous == null) delete process.env.AFFILIATE_REDIRECT_HOSTS
    else process.env.AFFILIATE_REDIRECT_HOSTS = previous
  }
})

test('outbound links keep the affiliate url and identify the deal', () => {
  const affiliateUrl = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fp&uid=dealradar-shop-1'
  const href = outboundHref({ affiliateUrl, merchant: 'Shop', productId: '1' })
  const parsed = new URL(href, 'https://dealradar.no')
  assert.equal(parsed.pathname, '/api/out')
  assert.equal(parsed.searchParams.get('to'), affiliateUrl)
  assert.equal(parsed.searchParams.get('merchant'), 'Shop')
  assert.equal(parsed.searchParams.get('product'), '1')
  assert.equal(dealUid('AktivVinter.no', '30998'), 'dealradar-aktivvinter-no-30998')
})

test('the outbound route rejects anything that is not an affiliate tracker', async () => {
  const rejected = await GET(new Request('https://dealradar.no/api/out?to=https%3A%2F%2Fevil.example%2Fphish'))
  assert.equal(rejected.status, 400)
  const destination = 'https://www.partner-ads.com/no/klikbanner.php?partnerid=1&bannerid=2&htmlurl=https%3A%2F%2Fshop.example%2Fp&uid=dealradar-test-route'
  const accepted = await GET(new Request(`https://dealradar.no/api/out?to=${encodeURIComponent(destination)}&merchant=Route%20Test&product=1`))
  assert.equal(accepted.status, 302)
  assert.equal(accepted.headers.get('location'), destination)
  if (process.env.DATABASE_URL) {
    const db = getPool()
    if (db) await db.query(`delete from click_events where uid = $1`, ['dealradar-test-route'])
  }
})

test('clicks are stored when Postgres is configured', { skip: !process.env.DATABASE_URL }, async () => {
  if (process.env.DATABASE_URL?.includes('127.0.0.1') || process.env.DATABASE_URL?.includes('localhost')) {
    process.env.DATABASE_SSL = 'false'
  }
  const uid = 'dealradar-click-test'
  try {
    const result = await recordClick({
      uid,
      merchant: 'Click Test',
      productId: '1',
      affiliateUrl: 'https://www.partner-ads.com/no/klikbanner.php?uid=dealradar-click-test',
      referrer: 'https://dealradar.no/deals',
    })
    assert.equal(result.stored, true)
    const db = getPool()
    const rows = await db!.query(`select uid, merchant from click_events where uid = $1`, [uid])
    assert.equal(rows.rowCount, 1)
    assert.equal(rows.rows[0].merchant, 'Click Test')
  } finally {
    const db = getPool()
    if (db) await db.query(`delete from click_events where uid = $1`, [uid])
  }
})
