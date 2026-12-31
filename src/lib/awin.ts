import https from 'node:https'
import { createGunzip } from 'node:zlib'
import { normalizeCatalogCategory } from './categories'
import type { FeedProduct } from './feed-adapter'
import { createFeedWindow, isPlaceholderProduct, MAX_PRODUCTS_PER_FEED, parseInStock, parsePrice } from './partner-ads'
import { MAX_REFERENCE_MULTIPLE } from './score-product'

export const AWIN_PUBLISHER_ID = '3203031'
export const DIDRIKSONS_ADVERTISER_ID = '127571'

const AWIN_FEED_HOSTS = ['productdata.awin.com', 'ui.awin.com', 'api.awin.com', 'datafeed.api.productserve.com']

export type AwinFeedListRow = {
  advertiserId: string
  advertiserName: string
  region: string
  membership: string
  format: string
  feedId: string
  feedName: string
  language: string
  products: number
  url: string
}

export function awinDatafeedApiKey() {
  return process.env.AWIN_DATAFEED_API_KEY?.trim() || ''
}

export function awinPublisherId() {
  return process.env.AWIN_PUBLISHER_ID?.trim() || AWIN_PUBLISHER_ID
}

export function awinFeedOverrideUrl() {
  return process.env.AWIN_DIDRIKSONS_FEED_URL?.trim() || process.env.DIDRIKSONS_FEED_URL?.trim() || ''
}

/** Awin stays off until a data-feed key or a Create-a-Feed download URL is configured. */
export function awinConfigured() {
  return Boolean(awinDatafeedApiKey() || awinFeedOverrideUrl())
}

export function awinFeedListUrl(publisherId = awinPublisherId(), apiKey = awinDatafeedApiKey()) {
  if (!apiKey) throw new Error('AWIN_DATAFEED_API_KEY is not set')
  return `https://ui.awin.com/productdata-darwin-download/publisher/${encodeURIComponent(publisherId)}/${encodeURIComponent(apiKey)}/1/feedList`
}

export function parseAwinFeedList(csv: string): AwinFeedListRow[] {
  const rows = parseCsv(csv)
  if (rows.length < 2) return []
  const header = rows[0].map(normalizeHeader)
  const index = (names: string[]) => header.findIndex((name) => names.includes(name))
  const advertiserId = index(['advertiser id', 'advertiserid', 'merchant id'])
  const advertiserName = index(['advertiser name', 'advertisername', 'merchant name'])
  const region = index(['primary region', 'region'])
  const membership = index(['membership status', 'membership'])
  const format = index(['datafeed format', 'format'])
  const feedId = index(['feed id', 'feedid'])
  const feedName = index(['feed name', 'feedname'])
  const language = index(['language'])
  const products = index(['no of products', 'number of products', 'products'])
  const url = index(['url', 'download url'])
  if (advertiserId < 0 || feedId < 0) return []

  return rows.slice(1).flatMap((row) => {
    const id = cell(row, advertiserId)
    const fid = cell(row, feedId)
    if (!id || !fid) return []
    return [{
      advertiserId: id,
      advertiserName: cell(row, advertiserName),
      region: cell(row, region),
      membership: cell(row, membership),
      format: cell(row, format),
      feedId: fid,
      feedName: cell(row, feedName),
      language: cell(row, language),
      products: Number(cell(row, products)) || 0,
      url: cell(row, url),
    }]
  })
}

/** Prefer the joined Norwegian Didriksons feed with the most products. */
export function selectAwinFeed(rows: AwinFeedListRow[], advertiserId = DIDRIKSONS_ADVERTISER_ID) {
  const matches = rows.filter((row) => row.advertiserId === advertiserId)
  if (matches.length === 0) return null
  const joined = matches.filter((row) => /^(active|joined|yes)$/i.test(row.membership.trim()) || !row.membership.trim())
  const pool = joined.length > 0 ? joined : matches
  const norwegian = pool.filter((row) => isNorwegianFeed(row))
  const ranked = (norwegian.length > 0 ? norwegian : pool).slice().sort((a, b) => b.products - a.products)
  return ranked[0] ?? null
}

export function parseAwinCsv(csv: string, merchant: string, options?: { limit?: number }): FeedProduct[] {
  const parser = createAwinCsvParser(merchant, options)
  parser.push(csv)
  return parser.finish()
}

export function createAwinCsvParser(merchant: string, options?: { limit?: number }) {
  const window = createFeedWindow(options?.limit ?? MAX_PRODUCTS_PER_FEED)
  let header: string[] | null = null
  let pending = ''

  const ingestLine = (line: string) => {
    if (!line.trim()) return
    const values = parseCsvLine(line)
    if (!header) {
      header = values.map(normalizeHeader)
      return
    }
    window.note()
    const row = Object.fromEntries(header.map((name, index) => [name, values[index] ?? '']))
    const rank = rankAwinRow(row)
    if (rank && window.canSkip(rank.discount, rank.inStock)) return
    const product = productFromAwinRow(row, merchant)
    if (product) window.add(product)
  }

  return {
    push(chunk: string) {
      pending += chunk
      const lines = splitCsvRecords(pending)
      pending = lines.pop() ?? ''
      for (const line of lines) ingestLine(line)
    },
    finish() {
      if (pending.trim()) ingestLine(pending)
      return window.products()
    },
    get seen() { return window.seen },
  }
}

export function parseAwinJsonl(text: string, merchant: string, options?: { limit?: number }): FeedProduct[] {
  const window = createFeedWindow(options?.limit ?? MAX_PRODUCTS_PER_FEED)
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    let raw: unknown
    try {
      raw = JSON.parse(line)
    } catch {
      continue
    }
    if (!raw || typeof raw !== 'object') continue
    const record = raw as Record<string, unknown>
    if (record.error) continue
    window.note()
    const product = productFromAwinJson(record, merchant)
    if (!product) continue
    const discount = product.referencePrice && product.referencePrice > product.currentPrice
      ? 1 - product.currentPrice / product.referencePrice
      : 0
    if (window.canSkip(discount, product.inStock !== false)) continue
    window.add(product)
  }
  return window.products()
}

/** Adds DealRadar's click id when the Awin URL has an empty clickref. */
export function withAwinClickref(link: string, uid?: string | null) {
  const trimmed = link.trim()
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
  } catch {
    return null
  }
  if (!uid) return trimmed
  if (/[?&]clickref=/.test(trimmed)) {
    return trimmed.replace(/([?&]clickref=)(?=&|$)/, `$1${encodeURIComponent(uid)}`)
  }
  return `${trimmed}${trimmed.includes('?') ? '&' : '?'}clickref=${encodeURIComponent(uid)}`
}

export async function fetchAwinFeed(merchant: string, options?: { timeoutMs?: number; advertiserId?: string }) {
  if (!awinConfigured()) return []
  const budget = options?.timeoutMs ?? 25_000
  const deadline = Date.now() + budget
  const advertiserId = options?.advertiserId ?? DIDRIKSONS_ADVERTISER_ID
  const downloadUrl = await resolveAwinDownloadUrl(advertiserId, deadline)
  const remaining = deadline - Date.now()
  if (remaining < 1_500) throw new Error('Awin feed timed out before download')
  const body = await downloadAwinBody(downloadUrl, remaining)
  const products = looksLikeJsonl(body)
    ? parseAwinJsonl(body, merchant)
    : parseAwinCsv(body, merchant)
  if (products.length === 0) throw new Error('Awin feed did not contain usable Norwegian products')
  console.info(`DealRadar feed ${merchant}: kept ${products.length} from Awin`)
  return products
}

async function resolveAwinDownloadUrl(advertiserId: string, deadline: number) {
  const override = awinFeedOverrideUrl()
  if (override) {
    assertAwinFeedUrl(override)
    return override
  }
  const remaining = deadline - Date.now()
  if (remaining < 1_500) throw new Error('Awin feed list timed out')
  const csv = await downloadAwinBody(awinFeedListUrl(), Math.min(12_000, remaining))
  const selected = selectAwinFeed(parseAwinFeedList(csv), advertiserId)
  if (!selected) throw new Error(`Awin feed list has no programme ${advertiserId}`)
  if (selected.url) {
    assertAwinFeedUrl(selected.url)
    return selected.url
  }
  const key = awinDatafeedApiKey()
  if (!key) throw new Error('Awin feed list did not include a download URL')
  return constructedDownloadUrl(key, selected.feedId)
}

function constructedDownloadUrl(apiKey: string, feedId: string) {
  const columns = [
    'aw_deep_link', 'product_name', 'aw_product_id', 'merchant_product_id', 'merchant_image_url',
    'description', 'merchant_category', 'search_price', 'currency', 'brand_name', 'ean', 'product_GTIN',
    'in_stock', 'stock_quantity', 'rrp_price', 'product_price_old', 'merchant_deep_link',
    'merchant_product_category_path',
  ].join(',')
  return `https://productdata.awin.com/datafeed/download/apikey/${encodeURIComponent(apiKey)}/language/any/fid/${encodeURIComponent(feedId)}/columns/${columns}/format/csv/delimiter/%2C/compression/gzip/adultcontent/0/`
}

function productFromAwinRow(row: Record<string, string>, merchant: string): FeedProduct | null {
  const affiliateUrl = awinAffiliateUrl(first(row, ['aw_deep_link', 'aw deep link', 'deep_link']))
  const name = first(row, ['product_name', 'title', 'product name'])
  const id = first(row, ['aw_product_id', 'merchant_product_id', 'id', 'product_id'])
  const currentPrice = parseAwinPrice(first(row, ['search_price', 'price', 'store_price']))
  if (!affiliateUrl || !id || !name || isPlaceholderProduct(name)) return null
  if (currentPrice == null || currentPrice <= 0 || currentPrice >= 99_999) return null
  if (!pricedInNok(first(row, ['currency', 'currency_code']))) return null

  const reference = bestAwinReferencePrice(row, currentPrice)
  const brand = first(row, ['brand_name', 'brand']) || null
  const category = first(row, ['merchant_product_category_path', 'merchant_category', 'category_name', 'product_type', 'google_product_category'])
  const image = httpsUrl(first(row, ['merchant_image_url', 'aw_image_url', 'image_link', 'image_url', 'large_image']))
  const productUrl = httpsUrl(first(row, ['merchant_deep_link', 'link', 'product_url']))
  const stock = first(row, ['in_stock', 'availability', 'stock_status'])
  const quantity = first(row, ['stock_quantity', 'quantity'])

  return {
    id,
    ean: normalizeEan(first(row, ['ean', 'product_gtin', 'gtin', 'upc'])),
    brand,
    name,
    merchant,
    description: cleanDescription(first(row, ['description', 'product_short_description'])),
    category: normalizeCatalogCategory({ name, brand, merchant, category }),
    currentPrice,
    referencePrice: reference,
    imageUrl: image || undefined,
    productUrl: productUrl || undefined,
    affiliateUrl,
    inStock: stock ? parseInStock(stock) : quantity ? parseInStock(quantity) : true,
  }
}

function productFromAwinJson(record: Record<string, unknown>, merchant: string): FeedProduct | null {
  const basic = asRecord(record.product_basic) ?? record
  const priceInfo = asRecord(record.price_and_availability) ?? asRecord(record.price) ?? record
  const link = stringValue(record.aw_deep_link) || stringValue(basic.aw_deep_link) || stringValue(record.deep_link)
  const name = stringValue(basic.title) || stringValue(record.title) || stringValue(record.product_name)
  const id = stringValue(basic.id) || stringValue(record.id) || stringValue(record.aw_product_id)
  const price = parseAwinPrice(stringValue(priceInfo.price) || stringValue(record.price) || nestedPrice(priceInfo.price))
  const row: Record<string, string> = {
    aw_deep_link: link,
    product_name: name,
    aw_product_id: id,
    search_price: price == null ? '' : String(price),
    currency: stringValue(priceInfo.currency) || nestedCurrency(priceInfo.price) || stringValue(record.currency),
    brand_name: stringValue(basic.brand) || stringValue(record.brand_name),
    merchant_category: stringValue(basic.product_type) || stringValue(record.merchant_category),
    merchant_image_url: stringValue(basic.image_link) || stringValue(record.image_link),
    merchant_deep_link: stringValue(basic.link) || stringValue(record.link),
    description: stringValue(basic.description) || stringValue(record.description),
    ean: stringValue(basic.gtin) || stringValue(record.ean),
    in_stock: stringValue(priceInfo.availability) || stringValue(record.in_stock),
    rrp_price: nestedPrice(priceInfo.rrp) || stringValue(record.rrp_price),
    product_price_old: nestedPrice(priceInfo.price_old) || nestedPrice(priceInfo.product_price_old) || stringValue(record.product_price_old) || stringValue(record.price_old),
    rrp: stringValue(record.rrp),
  }
  return productFromAwinRow(row, merchant)
}

function rankAwinRow(row: Record<string, string>) {
  const price = parseAwinPrice(first(row, ['search_price', 'price', 'store_price']))
  if (price == null || price <= 0 || price >= 99_999) return null
  const reference = bestAwinReferencePrice(row, price)
  const discount = reference != null ? 1 - price / reference : 0
  const stock = first(row, ['in_stock', 'availability'])
  return { discount, inStock: stock ? parseInStock(stock) : true }
}

const AWIN_REFERENCE_KEYS = ['rrp_price', 'product_price_old', 'rrp', 'previous_price', 'old_price', 'was_price']

/** Pick the highest valid before-price. Skip empty, non-discount, and >8× feed errors. */
export function bestAwinReferencePrice(row: Record<string, string>, currentPrice: number) {
  let best: number | null = null
  for (const key of AWIN_REFERENCE_KEYS) {
    const parsed = parseAwinPrice(first(row, [key]))
    if (parsed == null || parsed <= currentPrice || parsed >= 99_999) continue
    if (parsed > currentPrice * MAX_REFERENCE_MULTIPLE) continue
    if (best == null || parsed > best) best = parsed
  }
  return best
}

function parseAwinPrice(raw: string) {
  if (!raw) return null
  const amount = raw.includes(' ') ? raw.split(/\s+/)[0] ?? raw : raw
  return parsePrice(amount)
}

function pricedInNok(currency: string) {
  const value = currency.trim().toUpperCase()
  return !value || value === 'NOK'
}

function isNorwegianFeed(row: AwinFeedListRow) {
  const haystack = `${row.region} ${row.language} ${row.feedName} ${row.advertiserName}`.toLowerCase()
  return /\b(no|nb|nor|norway|norge|norwegian|norsk)\b/.test(haystack)
}

function looksLikeJsonl(body: string) {
  const first = body.trim().split(/\r?\n/, 1)[0] ?? ''
  return first.startsWith('{')
}

function assertAwinFeedUrl(value: string) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('Awin feed URL is invalid')
  }
  if (url.protocol !== 'https:') throw new Error('Awin feed URL must use HTTPS')
  const host = url.hostname.toLowerCase()
  if (!AWIN_FEED_HOSTS.some((entry) => host === entry || host.endsWith(`.${entry}`))) {
    throw new Error('Awin feed URL host is not allowed')
  }
}

async function downloadAwinBody(url: string, timeoutMs: number) {
  assertAwinFeedUrl(url)
  const response = await requestAwin(url, timeoutMs)
  if (response.status < 200 || response.status >= 300) {
    response.body.destroy()
    throw new Error(`Awin feed returned HTTP ${response.status}`)
  }
  const chunks: Buffer[] = []
  try {
    for await (const chunk of response.body) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    }
  } catch (error) {
    response.body.destroy()
    throw error instanceof Error ? error : new Error('Awin feed download failed')
  }
  const raw = Buffer.concat(chunks)
  const gzip = response.gzip || (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b) || /\/compression\/gzip\b/i.test(url)
  if (!gzip) return raw.toString('utf8')
  return await gunzipBuffer(raw)
}

function gunzipBuffer(raw: Buffer) {
  return new Promise<string>((resolve) => {
    const gunzip = createGunzip()
    const chunks: Buffer[] = []
    gunzip.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    gunzip.on('error', () => {
      // Some Awin URLs mention gzip even when the body is already plain text.
      resolve(raw.toString('utf8'))
    })
    gunzip.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    gunzip.end(raw)
  })
}

function requestAwin(url: string, timeoutMs: number, redirectsLeft = 3): Promise<{
  status: number
  gzip: boolean
  body: NodeJS.ReadableStream & { destroy: () => void; pipe: NodeJS.ReadableStream['pipe'] }
}> {
  return new Promise((resolve, reject) => {
    let settled = false
    const absolute = setTimeout(() => {
      req.destroy(new Error(`Awin feed timed out after ${timeoutMs}ms`))
    }, timeoutMs)
    const stop = () => clearTimeout(absolute)
    const fail = (error: unknown) => {
      stop()
      if (settled) return
      settled = true
      reject(error instanceof Error ? error : new Error('Awin feed request failed'))
    }
    const req = https.get(url, {
      headers: { accept: 'text/csv, application/json, */*', 'accept-encoding': 'gzip', 'user-agent': 'DealRadar/1.0' },
    }, (res) => {
      const status = res.statusCode ?? 0
      const location = res.headers.location
      if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
        stop()
        res.resume()
        const next = new URL(location, url)
        if (next.protocol !== 'https:') {
          fail(new Error('Awin feed URL must use HTTPS'))
          return
        }
        settled = true
        resolve(requestAwin(next.toString(), timeoutMs, redirectsLeft - 1))
        return
      }
      const encoding = String(res.headers['content-encoding'] ?? '').toLowerCase()
      res.on('end', stop)
      res.on('close', stop)
      settled = true
      resolve({
        status,
        gzip: encoding.includes('gzip'),
        body: res,
      })
    })
    req.on('error', fail)
  })
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let pending = ''
  const push = (chunk: string) => {
    pending += chunk
    const records = splitCsvRecords(pending)
    pending = records.pop() ?? ''
    for (const record of records) {
      if (record.trim()) rows.push(parseCsvLine(record))
    }
  }
  push(text)
  if (pending.trim()) rows.push(parseCsvLine(pending))
  return rows
}

function splitCsvRecords(text: string) {
  const records: string[] = []
  let current = ''
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (char === '"') {
      quoted = !quoted
      current += char
      continue
    }
    if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[index + 1] === '\n') index += 1
      records.push(current)
      current = ''
      continue
    }
    current += char
  }
  records.push(current)
  return records
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"'
        index += 1
      } else {
        quoted = !quoted
      }
      continue
    }
    if (!quoted && char === ',') {
      values.push(current)
      current = ''
      continue
    }
    current += char
  }
  values.push(current)
  return values
}

function normalizeHeader(value: string) {
  return value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[_-]+/g, ' ')
}

function cell(row: string[], index: number) {
  return index >= 0 ? (row[index] ?? '').trim() : ''
}

function first(row: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = row[normalizeHeader(key)] ?? row[key]
    if (value?.trim()) return value.trim()
  }
  return ''
}

function awinAffiliateUrl(value: string) {
  const trimmed = httpsUrl(value)
  if (!trimmed) return null
  try {
    const host = new URL(trimmed).hostname.toLowerCase()
    return host === 'awin1.com' || host.endsWith('.awin1.com') ? trimmed : null
  } catch {
    return null
  }
}

function httpsUrl(value: string) {
  const trimmed = value.trim()
  try {
    const url = new URL(trimmed)
    return url.protocol === 'https:' ? trimmed : null
  } catch {
    return null
  }
}

function normalizeEan(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 14 ? digits : null
}

function cleanDescription(value: string) {
  const text = value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (!text) return null
  return text.length > 280 ? `${text.slice(0, 279).trimEnd()}…` : text
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' ? value as Record<string, unknown> : null
}

function stringValue(value: unknown) {
  if (value == null) return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim()
  return ''
}

function nestedPrice(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  const record = asRecord(value)
  if (!record) return ''
  return stringValue(record.amount) || stringValue(record.value) || stringValue(record.price)
}

function nestedCurrency(value: unknown) {
  const record = asRecord(value)
  return record ? stringValue(record.currency) : ''
}
