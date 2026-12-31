import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  awinConfigured,
  bestAwinReferencePrice,
  parseAwinCsv,
  parseAwinFeedList,
  parseAwinJsonl,
  selectAwinFeed,
  withAwinClickref,
} from '../src/lib/awin'
import { merchantSlug } from '../src/lib/urls'

const feedList = `Advertiser ID,Advertiser Name,Primary Region,Membership Status,Datafeed Format,Feed ID,Feed Name,Language,Vertical,Last Imported,Last Checked,No of products,URL
127571,Didriksons NO,NO,active,Awin,55501,Didriksons Norway,Norwegian,Fashion,2026-12-29 03:00:00,2026-12-29 04:00:00,840,https://productdata.awin.com/datafeed/download/apikey/secret/fid/55501/format/csv/
127571,Didriksons SE,SE,active,Awin,55502,Didriksons Sweden,Swedish,Fashion,2026-12-29 03:00:00,2026-12-29 04:00:00,900,https://productdata.awin.com/datafeed/download/apikey/secret/fid/55502/format/csv/
999,Other Shop,NO,active,Awin,1,Other,Norwegian,Fashion,2026-12-29 03:00:00,2026-12-29 04:00:00,10,https://productdata.awin.com/datafeed/download/apikey/secret/fid/1/format/csv/`

const products = `aw_deep_link,product_name,aw_product_id,search_price,currency,brand_name,merchant_category,merchant_image_url,merchant_deep_link,in_stock,rrp_price,ean,description
https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&ued=https%3A%2F%2Fwww.didriksons.no%2Fjakke,Regnjakke Bergen,DD1,799,NOK,Didriksons,Klær,https://cdn.example/jakke.jpg,https://www.didriksons.no/jakke,1,1299,1234567890123,Vanntett jakke
https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&ued=https%3A%2F%2Fwww.didriksons.no%2Fsek,Swedish jacket,DD2,799,SEK,Didriksons,Clothes,https://cdn.example/sek.jpg,https://www.didriksons.se/jakke,1,1299,,
https://shop.example/no-track,Missing tracker,DD3,100,NOK,Didriksons,Klær,,,,1,,,`

test('Awin stays unconfigured until a data-feed key or download URL is set', () => {
  const previousKey = process.env.AWIN_DATAFEED_API_KEY
  const previousUrl = process.env.AWIN_DIDRIKSONS_FEED_URL
  const previousAlt = process.env.DIDRIKSONS_FEED_URL
  delete process.env.AWIN_DATAFEED_API_KEY
  delete process.env.AWIN_DIDRIKSONS_FEED_URL
  delete process.env.DIDRIKSONS_FEED_URL
  try {
    assert.equal(awinConfigured(), false)
    process.env.AWIN_DATAFEED_API_KEY = 'feed-key'
    assert.equal(awinConfigured(), true)
  } finally {
    if (previousKey == null) delete process.env.AWIN_DATAFEED_API_KEY
    else process.env.AWIN_DATAFEED_API_KEY = previousKey
    if (previousUrl == null) delete process.env.AWIN_DIDRIKSONS_FEED_URL
    else process.env.AWIN_DIDRIKSONS_FEED_URL = previousUrl
    if (previousAlt == null) delete process.env.DIDRIKSONS_FEED_URL
    else process.env.DIDRIKSONS_FEED_URL = previousAlt
  }
})

test('the Norwegian Didriksons feed is chosen over other regions', () => {
  const selected = selectAwinFeed(parseAwinFeedList(feedList))
  assert.ok(selected)
  assert.equal(selected.feedId, '55501')
  assert.equal(selected.advertiserName, 'Didriksons NO')
  assert.match(selected.url, /fid\/55501/)
})

test('Awin CSV rows keep NOK prices, tracking links and categories', () => {
  const parsed = parseAwinCsv(products, 'Didriksons')
  assert.equal(parsed.length, 1)
  const [jacket] = parsed
  assert.equal(jacket.id, 'DD1')
  assert.equal(jacket.name, 'Regnjakke Bergen')
  assert.equal(jacket.currentPrice, 799)
  assert.equal(jacket.referencePrice, 1299)
  assert.equal(jacket.category, 'Klær og sko')
  assert.equal(jacket.inStock, true)
  assert.equal(jacket.ean, '1234567890123')
  assert.equal(merchantSlug(jacket.merchant), 'didriksons')
  assert.equal(jacket.affiliateUrl?.startsWith('https://www.awin1.com/cread.php?'), true)
})

test('Awin JSONL rows from an enhanced feed are accepted', () => {
  const line = JSON.stringify({
    aw_deep_link: 'https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&ued=https%3A%2F%2Fwww.didriksons.no%2Fjakke',
    product_basic: {
      id: 'DD9',
      title: 'Parkas',
      brand: 'Didriksons',
      image_link: 'https://cdn.example/parkas.jpg',
      link: 'https://www.didriksons.no/parkas',
      product_type: 'Jakker',
    },
    price_and_availability: {
      price: '1499 NOK',
      currency: 'NOK',
      availability: 'in stock',
    },
  })
  const [parkas] = parseAwinJsonl(`${line}\n{"error":500,"message":"stop"}\n`, 'Didriksons')
  assert.equal(parkas.id, 'DD9')
  assert.equal(parkas.currentPrice, 1499)
  assert.equal(parkas.category, 'Klær og sko')
})

test('Awin falls back to product_price_old when rrp_price is not a real discount', () => {
  const csv = `aw_deep_link,product_name,aw_product_id,search_price,currency,brand_name,merchant_category,merchant_image_url,merchant_deep_link,in_stock,rrp_price,product_price_old
https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&ued=https%3A%2F%2Fwww.didriksons.no%2Fjakke,Regnjakke Bergen,DD1,799,NOK,Didriksons,Klær,https://cdn.example/jakke.jpg,https://www.didriksons.no/jakke,1,799,1299`
  const [jacket] = parseAwinCsv(csv, 'Didriksons')
  assert.equal(jacket.currentPrice, 799)
  assert.equal(jacket.referencePrice, 1299)
  assert.equal(bestAwinReferencePrice({ rrp_price: '799', product_price_old: '1299' }, 799), 1299)
  assert.equal(bestAwinReferencePrice({ rrp_price: '9000', product_price_old: '1299' }, 799), 1299)
})

test('an empty Awin clickref is filled without rewriting the rest of the URL', () => {
  const link = 'https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&clickref=&ued=https%3A%2F%2Fshop.example%2Fp'
  assert.equal(
    withAwinClickref(link, 'dealradar-didriksons-dd1'),
    'https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&clickref=dealradar-didriksons-dd1&ued=https%3A%2F%2Fshop.example%2Fp',
  )
  const appended = withAwinClickref('https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031', 'uid-1')
  assert.equal(appended, 'https://www.awin1.com/cread.php?awinmid=127571&awinaffid=3203031&clickref=uid-1')
})
