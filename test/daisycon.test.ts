import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateDealScore } from '../src/lib/deal-engine'
import {
  createDaisyconParser,
  daisyconRequestUrl,
  parseDaisyconXml,
  pricedInNok,
  withDaisyconSubId,
} from '../src/lib/daisycon'
import { dedupeMerchantProducts } from '../src/lib/ingestion'
import { merchantSlug } from '../src/lib/urls'

const fashion = `<?xml version="1.0" encoding="utf-8"?>
<datafeed>
  <programs><program><program_info>
    <id><![CDATA[17030]]></id>
    <name><![CDATA[Familiebutikken (NO)]]></name>
    <currency><![CDATA[NOK]]></currency>
  </program_info>
  <products><product><product_info>
    <title><![CDATA[Hummel Sanne Tights Parisian Night (140 / 10 år)]]></title>
    <brand><![CDATA[Hummel]]></brand>
    <description><![CDATA[Tights fra Hummel.<br/>Mykt jerseystoff.]]></description>
    <sku><![CDATA[27859-140-10-ar]]></sku>
    <ean><![CDATA[5715598037011]]></ean>
    <category><![CDATA[Barneklær]]></category>
    <category_path><![CDATA[Barneklær|Jenteklær|Leggings Jente]]></category_path>
    <in_stock><![CDATA[false]]></in_stock>
    <link><![CDATA[https://jf79.net/c/?si=17030&li=1736463&wi=461494&pid=67ace60e194aedf510608ced32fe4eb0&dl=products%2Fhummel-sanne-tights%3Fattrcomb%3D1-7&ws=]]></link>
    <price><![CDATA[209.4]]></price>
    <price_old><![CDATA[349]]></price_old>
    <currency><![CDATA[NOK]]></currency>
    <images>
      <image><size><![CDATA[small]]></size><tag><![CDATA[detail]]></tag><location><![CDATA[https://cdn.example/detail.webp]]></location></image>
      <image><size><![CDATA[large]]></size><tag><![CDATA[default]]></tag><location><![CDATA[https://cdn.example/default.webp]]></location></image>
    </images>
  </product_info></product></products></program></programs>
</datafeed>`

const general = `<?xml version="1.0" encoding="utf-8"?>
<datafeed>
  <product_info>
    <title><![CDATA[Sengetøy - 100 % bomullssatin]]></title>
    <brand><![CDATA[By Night]]></brand>
    <description><![CDATA[N/A]]></description>
    <sku><![CDATA[523-master]]></sku>
    <category><![CDATA[Sengetøy]]></category>
    <category_path><![CDATA[Hjem og hage|Sengetøy]]></category_path>
    <in_stock><![CDATA[true]]></in_stock>
    <in_stock_amount><![CDATA[12]]></in_stock_amount>
    <link><![CDATA[https://fr135.net/c/?si=15499&li=1673885&wi=461494&pid=d4ca60c59a52cba3f0a5fd4153d67025&dl=shop%2Fsengetoy.html&ws=]]></link>
    <price><![CDATA[248]]></price>
    <price_old><![CDATA[549]]></price_old>
    <currency><![CDATA[EUR]]></currency>
    <images><image><tag><![CDATA[default]]></tag><location><![CDATA[https://www.home-tex.no/images/523_A-p.webp]]></location></image></images>
  </product_info>
  <product_info>
    <title><![CDATA[Vinorage glassluke]]></title>
    <sku><![CDATA[87094]]></sku>
    <in_stock><![CDATA[true]]></in_stock>
    <link><![CDATA[https://fr135.net/c/?si=20111&li=1&wi=461494&pid=wine&dl=hatch.html&ws=]]></link>
    <price><![CDATA[99999.99]]></price>
    <price_old><![CDATA[99999.99]]></price_old>
    <currency><![CDATA[NOK]]></currency>
  </product_info>
</datafeed>`

test('parses Daisycon fashion and general rows, prices, stock, image and tracking link', () => {
  const fashionResult = parseDaisyconXml(fashion, 'Familiebutikken')
  assert.equal(fashionResult.programName, 'Familiebutikken (NO)')
  assert.equal(fashionResult.programCurrency, 'NOK')
  assert.equal(fashionResult.seen, 1)
  const [tights] = fashionResult.products
  assert.equal(tights.id, '27859-140-10-ar')
  assert.equal(tights.brand, 'Hummel')
  assert.equal(tights.ean, '5715598037011')
  assert.equal(tights.description, 'Tights fra Hummel. Mykt jerseystoff.')
  assert.equal(tights.category, 'Baby og barn')
  assert.equal(tights.currentPrice, 209.4)
  assert.equal(tights.referencePrice, 349)
  assert.equal(tights.inStock, false)
  assert.equal(tights.imageUrl, 'https://cdn.example/default.webp')
  assert.equal(tights.affiliateUrl?.includes('dl=products%2Fhummel-sanne-tights%3Fattrcomb%3D1-7'), true)
  assert.equal(merchantSlug(tights.merchant), 'familiebutikken')
  assert.equal(calculateDealScore({
    currentPrice: tights.currentPrice,
    referencePrice: tights.referencePrice,
    inStock: tights.inStock,
  }).publishable, false)

  const generalResult = parseDaisyconXml(general, 'HOME-TEX', { assumeNok: true })
  assert.equal(generalResult.seen, 2)
  assert.equal(generalResult.products.length, 1)
  const [bedding] = generalResult.products
  assert.equal(bedding.merchant, 'HOME-TEX')
  assert.equal(merchantSlug(bedding.merchant), 'home-tex')
  assert.equal(bedding.category, 'Hjem og hage')
  assert.equal(bedding.currentPrice, 248)
  assert.equal(bedding.referencePrice, 549)
  assert.equal(bedding.inStock, true)
  assert.equal(bedding.description, null)
  assert.equal(bedding.imageUrl, 'https://www.home-tex.no/images/523_A-p.webp')
  assert.equal(calculateDealScore({
    currentPrice: bedding.currentPrice,
    referencePrice: bedding.referencePrice,
    inStock: true,
  }).publishable, true)
})

test('EUR rows need a NOK program or an explicit Norwegian feed', () => {
  assert.equal(pricedInNok('EUR', '', false), false)
  assert.equal(pricedInNok('EUR', 'NOK', false), true)
  assert.equal(pricedInNok('EUR', '', true), true)
  assert.equal(pricedInNok('SEK', 'NOK', true), false)
  assert.equal(parseDaisyconXml(general, 'HOME-TEX').products.length, 0)
  assert.equal(parseDaisyconXml(general, 'HOME-TEX', { assumeNok: true }).products.length, 1)
})

test('the tracking link keeps Daisycon encoding and only fills an empty ws sub-id', () => {
  const link = 'https://jf79.net/c/?si=17030&li=1736463&wi=461494&pid=abc&dl=products%2Fhummel%3Fattrcomb%3D1-7&ws='
  const tracked = withDaisyconSubId(link, 'dealradar-familiebutikken-27859')
  assert.equal(tracked, 'https://jf79.net/c/?si=17030&li=1736463&wi=461494&pid=abc&dl=products%2Fhummel%3Fattrcomb%3D1-7&ws=dealradar-familiebutikken-27859')
  assert.equal(withDaisyconSubId(link.replace('ws=', 'ws=already'), 'uid'), link.replace('ws=', 'ws=already'))
  assert.equal(withDaisyconSubId('http://jf79.net/c/?si=1', 'uid'), null)
})

test('a feed token is optional and pagination is added without dropping the approved URL', () => {
  const source = 'https://daisycon.io/datafeed/?media_id=461494&standard_id=7&program_id=17030&type=xml'
  const plain = new URL(daisyconRequestUrl(source, ''))
  assert.equal(plain.searchParams.get('records'), '4000')
  assert.equal(plain.searchParams.get('program_id'), '17030')
  assert.equal(plain.searchParams.has('token'), false)
  const tokenised = new URL(daisyconRequestUrl(source, 'secret-token'))
  assert.equal(tokenised.searchParams.get('token'), 'secret-token')
  assert.equal(tokenised.searchParams.get('media_id'), '461494')
})

test('stream parser matches a full parse when tags are split across chunks', () => {
  const parser = createDaisyconParser('Familiebutikken')
  for (let index = 0; index < fashion.length; index += 19) parser.push(fashion.slice(index, index + 19))
  const streamed = parser.finish()
  assert.equal(streamed.truncated, false)
  assert.deepEqual(streamed.products, parseDaisyconXml(fashion, 'Familiebutikken').products)
  assert.equal(streamed.programName, 'Familiebutikken (NO)')
})

test('a large Daisycon feed keeps the steepest in-stock discounts', () => {
  const rows = [
    ['a', '10', '100', 'true'],
    ['b', '90', '100', 'true'],
    ['c', '40', '100', 'false'],
    ['d', '20', '100', 'true'],
    ['e', '100', '100', 'true'],
  ]
  const xml = `<datafeed>${rows.map(([id, price, old, stock]) => `
    <product_info><sku>${id}</sku><title>Vare ${id}</title><price>${price}</price><price_old>${old}</price_old><in_stock>${stock}</in_stock><currency>NOK</currency><link>https://jf79.net/c/?si=1&amp;li=1&amp;wi=461494&amp;pid=${id}&amp;ws=</link></product_info>`).join('')}</datafeed>`
  const parser = createDaisyconParser('Familiebutikken', { limit: 3 })
  parser.push(xml.slice(0, 90))
  parser.push(xml.slice(90))
  const parsed = parser.finish()
  assert.equal(parsed.seen, 5)
  assert.equal(parsed.truncated, true)
  assert.deepEqual(parsed.products.map((product) => product.id), ['a', 'd', 'c'])
})

test('duplicate products from two feeds of one shop collapse to the first copy', () => {
  const product = { id: '1', merchant: 'Copenhagen Health NO', name: 'B12' }
  assert.deepEqual(dedupeMerchantProducts([product, { ...product }, { ...product, id: '2' }]).map((item) => item.id), ['1', '2'])
})
