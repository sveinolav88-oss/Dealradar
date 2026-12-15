import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { calculateDealScore } from '../src/lib/deal-engine'
import {
  buildPartnerAdsAffiliateUrl,
  decodeFeedXml,
  parseInStock,
  parsePartnerAdsXml,
  parsePrice,
  partnerAdsFeedError,
} from '../src/lib/partner-ads'

const aktivvinter = readFileSync(new URL('./fixtures/aktivvinter.xml', import.meta.url), 'utf8')
const kulesokker = readFileSync(new URL('./fixtures/kulesokker.xml', import.meta.url), 'utf8')
const ritohobby = readFileSync(new URL('./fixtures/ritohobby.xml', import.meta.url), 'utf8')
const bymollerError = readFileSync(new URL('./fixtures/bymoller-error.txt', import.meta.url), 'utf8')

test('parses real Partner-ads produkt tags, prices, EAN and unwrapped shop URLs', () => {
  const products = parsePartnerAdsXml(aktivvinter, 'AktivVinter.no')
  assert.equal(products.length, 2)

  const [jacket, outfit] = products
  assert.equal(jacket.id, '30998-34525-90861')
  assert.equal(jacket.name, 'Helly Hansen Loke, Regnjakke, Herre, Washed Navy')
  assert.equal(jacket.brand, 'Helly Hansen')
  assert.equal(jacket.ean, '7040059787807')
  assert.equal(jacket.currentPrice, 760)
  assert.equal(jacket.referencePrice, 1359)
  assert.equal(jacket.inStock, true)
  assert.equal(jacket.productUrl, 'https://aktivvinter.no/helly-hansen-loke-regnjakke-herre-washed-navy-30998')
  assert.equal(jacket.imageUrl?.includes('aktivvinter.no'), true)
  assert.equal(outfit.inStock, false)
  assert.equal(outfit.id, 'kit-3493')

  const score = calculateDealScore({
    currentPrice: jacket.currentPrice,
    referencePrice: jacket.referencePrice,
    inStock: jacket.inStock,
  })
  assert.equal(score.publishable, true)
  assert.equal(calculateDealScore({
    currentPrice: outfit.currentPrice,
    referencePrice: outfit.referencePrice,
    inStock: outfit.inStock,
  }).publishable, false)
})

test('drops PIM test products from the Kule Sokker fixture', () => {
  assert.equal(parsePartnerAdsXml(kulesokker, 'Kule Sokker').length, 0)
})

test('reads category paths and backorder stock from the Ritohobby fixture', () => {
  const [product] = parsePartnerAdsXml(ritohobby, 'Ritohobby.no')
  assert.equal(product.category, 'Hobby og leker')
  assert.equal(product.inStock, false)
  assert.equal(product.currentPrice, 55.95)
  assert.equal(product.productUrl, 'https://ritohobby.no/156-drops-andes?variant=197')
})

test('still parses English product tags without swallowing the wrapper', () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<products>
  <product>
    <id>abc-1</id>
    <name>English <![CDATA[Widget]]></name>
    <price>199,50</price>
    <oldprice>1.234,50</oldprice>
    <category>Home &gt; Kitchen</category>
    <stock>10</stock>
    <url>https://shop.example/widget</url>
    <ean>12345670</ean>
  </product>
</products>`
  const [product] = parsePartnerAdsXml(xml, 'Example')
  assert.equal(product.id, 'abc-1')
  assert.equal(product.name, 'English Widget')
  assert.equal(product.currentPrice, 199.5)
  assert.equal(product.referencePrice, 1234.5)
  assert.equal(product.category, 'Hjem og hage')
  assert.equal(product.inStock, true)
  assert.equal(product.productUrl, 'https://shop.example/widget')
  assert.equal(product.ean, '12345670')
})

test('treats a Partner-ads error body as a failed feed, even when it contains "<"', () => {
  const message = partnerAdsFeedError(bymollerError)
  assert.match(message ?? '', /Feedid findes ikke/)
  assert.match(message ?? '', /gjetter ikke en ny id/)
  assert.equal(partnerAdsFeedError(aktivvinter), null)
  assert.equal(parsePartnerAdsXml(bymollerError, 'ByMoller NO').length, 0)
})

test('decodes iso-8859-1 feeds using the XML declaration', () => {
  const bytes = Buffer.from(
    '<?xml version="1.0" encoding="iso-8859-1"?><produkter><produkt><produktnavn>\u00C6blemost</produktnavn><produktid>1</produktid><nypris>42,00</nypris><lagerantall>0</lagerantall></produkt></produkter>',
    'latin1',
  )
  const xml = decodeFeedXml(bytes, 'application/octet-stream; charset=iso-8859-1')
  const [product] = parsePartnerAdsXml(xml, 'Test')
  assert.equal(product.name, 'Æblemost')
  assert.equal(product.currentPrice, 42)
  assert.equal(product.inStock, false)
})

test('stock counts do not treat 10 as out of stock', () => {
  assert.equal(parseInStock('10'), true)
  assert.equal(parseInStock('0'), false)
  assert.equal(parseInStock('in stock'), true)
  assert.equal(parseInStock('out_of_stock'), false)
  assert.equal(parseInStock('backorder'), false)
  assert.equal(parsePrice('1,234.50'), 1234.5)
  assert.equal(parsePrice('959.00'), 959)
})

test('builds a product deeplink with uid from the approved template', () => {
  const url = buildPartnerAdsAffiliateUrl(
    'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=78802&htmlurl=PRODUKTLINK',
    'https://aktivvinter.no/helly-hansen-loke-regnjakke-herre-washed-navy-30998',
    'dealradar-aktivvinter-30998-34525-90861',
  )
  assert.ok(url)
  const parsed = new URL(url as string)
  assert.equal(parsed.searchParams.get('bannerid'), '78802')
  assert.equal(parsed.searchParams.get('htmlurl'), 'https://aktivvinter.no/helly-hansen-loke-regnjakke-herre-washed-navy-30998')
  assert.equal(parsed.searchParams.get('uid'), 'dealradar-aktivvinter-30998-34525-90861')
  assert.equal(parsed.searchParams.get('htmlurl')?.includes('klikbanner'), false)
})
