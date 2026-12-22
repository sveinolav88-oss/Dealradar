import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { calculateDealScore } from '../src/lib/deal-engine'
import {
  buildPartnerAdsAffiliateUrl,
  createPartnerAdsParser,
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

test('a feed that only sends glpris uses it as the current price', () => {
  const xml = `<?xml version="1.0" encoding="iso-8859-1"?><produkter><produkt><produktid>43511734403114</produktid><produktnavn>Exterior Wood Cleaner / 100 ml</produktnavn><glpris>80.95</glpris><lagerantall>in stock</lagerantall><vareurl>https://www.partner-ads.com/no/klikbanner.php?bannerid=109618&amp;partnerid=57447&amp;htmlurl=https://rubiomonocoat.no/products/cleaner</vareurl></produkt></produkter>`
  const [product] = parsePartnerAdsXml(xml, 'Rubio Monocoat NO')
  assert.equal(product.currentPrice, 80.95)
  assert.equal(product.referencePrice, null)
  assert.equal(product.productUrl, 'https://rubiomonocoat.no/products/cleaner')
  assert.equal(product.category, 'Hjem og hage')
})

test('utf-8 bytes inside an iso-8859-1 feed are repaired', () => {
  const xml = '<?xml version="1.0" encoding="iso-8859-1"?><produkter><produkt><produktid>523736</produktid><produktnavn>NKT 5,0×70</produktnavn><nypris>390</nypris><glpris>716</glpris></produkt></produkter>'
  const decoded = decodeFeedXml(Buffer.from(xml, 'utf8'))
  const [product] = parsePartnerAdsXml(decoded, 'Globaltools.no')
  assert.equal(product.name, 'NKT 5,0×70')
  assert.equal(product.category, 'Verktøy')
})

test('stock counts do not treat 10 as out of stock', () => {
  assert.equal(parseInStock('10'), true)
  assert.equal(parseInStock('0'), false)
  assert.equal(parseInStock('in stock'), true)
  assert.equal(parseInStock('out_of_stock'), false)
  assert.equal(parseInStock('backorder'), false)
  assert.equal(parseInStock('false'), false)
  assert.equal(parseInStock('true'), true)
  assert.equal(parsePrice('1,234.50'), 1234.5)
  assert.equal(parsePrice('959.00'), 959)
})

test('stream parser matches a full parse, including tags split across chunks', () => {
  for (const [xml, merchant] of [
    [aktivvinter, 'AktivVinter.no'],
    [kulesokker, 'Kule Sokker'],
    [ritohobby, 'Ritohobby.no'],
  ] as const) {
    const parser = createPartnerAdsParser(merchant)
    for (let index = 0; index < xml.length; index += 17) parser.push(xml.slice(index, index + 17))
    const streamed = parser.finish()
    assert.equal(streamed.truncated, false)
    assert.deepEqual(streamed.products, parsePartnerAdsXml(xml, merchant))
  }
})

test('a large feed keeps the steepest in-stock discounts', () => {
  const rows = [
    ['a', '10', '100', 'in stock'],
    ['b', '90', '100', 'in stock'],
    ['c', '40', '100', 'out of stock'],
    ['d', '20', '100', 'in stock'],
    ['e', '100', '100', 'in stock'],
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?><produkter>${rows.map(([id, price, old, stock]) => `
    <produkt><produktid>${id}</produktid><produktnavn>Vare ${id}</produktnavn><nypris>${price}</nypris><glpris>${old}</glpris><lagerantall>${stock}</lagerantall></produkt>`).join('')}</produkter>`
  const parser = createPartnerAdsParser('Proshop.no', 3)
  parser.push(xml.slice(0, 80))
  parser.push(xml.slice(80))
  const parsed = parser.finish()
  assert.equal(parsed.seen, 5)
  assert.equal(parsed.truncated, true)
  assert.deepEqual(parsed.products.map((product) => product.id), ['a', 'd', 'c'])
})

test('full-price rows do not use up the cap ahead of later markdowns', () => {
  const rows = [
    ...Array.from({ length: 6 }, (_, index) => [`full-${index}`, '100', '100', 'in stock']),
    ['sale-steep', '25', '100', 'in stock'],
    ['sale-mild', '70', '100', 'out of stock'],
  ]
  const xml = `<?xml version="1.0" encoding="UTF-8"?><produkter>${rows.map(([id, price, old, stock]) => `
    <produkt><produktid>${id}</produktid><produktnavn>Vare ${id}</produktnavn><nypris>${price}</nypris><glpris>${old}</glpris><lagerantall>${stock}</lagerantall></produkt>`).join('')}</produkter>`
  const parser = createPartnerAdsParser('Army Star NO', 3)
  parser.push(xml)
  const parsed = parser.finish()
  assert.equal(parsed.seen, 8)
  assert.equal(parsed.truncated, true)
  assert.deepEqual(parsed.products.map((product) => product.id), ['sale-steep', 'sale-mild', 'full-0'])
  assert.equal(parsed.products.filter((product) => (product.referencePrice ?? 0) > product.currentPrice).length, 2)
})

test('a single large chunk still keeps a late steep discount', () => {
  const filler = Array.from({ length: 800 }, (_, index) => (
    `<produkt><produktid>p${index}</produktid><produktnavn>Vare ${index}</produktnavn><nypris>80</nypris><glpris>100</glpris><lagerantall>in stock</lagerantall><beskrivelse>${'x'.repeat(200)}</beskrivelse></produkt>`
  )).join('')
  const best = '<produkt><produktid>best</produktid><produktnavn>Beste vare</produktnavn><nypris>10</nypris><glpris>100</glpris><lagerantall>in stock</lagerantall></produkt>'
  const parser = createPartnerAdsParser('Proshop.no', 5)
  parser.push(filler + best)
  const parsed = parser.finish()
  assert.equal(parsed.products.some((product) => product.id === 'best'), true)
  assert.equal(parsed.truncated, true)
  assert.ok(parsed.seen > 5)
})

test('feed downloads do not use the Next.js data cache', () => {
  const source = readFileSync(new URL('../src/lib/partner-ads.ts', import.meta.url), 'utf8')
  const start = source.indexOf('export async function fetchPartnerAdsFeed')
  const fn = source.slice(start, source.indexOf('function requestFeed', start))
  assert.equal(fn.includes('revalidate'), false)
  assert.equal(fn.includes('arrayBuffer'), false)
  assert.match(fn, /requestFeed\(/)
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
