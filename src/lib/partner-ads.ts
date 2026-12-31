import https from 'node:https'
import { normalizeCatalogCategory } from './categories'
import { FeedProduct } from './feed-adapter'

type XmlNode = Record<string, string>

const PRODUCT_BLOCK = /<(produkt|product|item|vare)\b[^>]*>([\s\S]*?)<\/\1>/gi

/**
 * Partner-ads product feeds are Danish/Norwegian XML (`<produkt>`,
 * `<produktnavn>`, `<produktid>`), not the English tag names. The block
 * matcher is applied first and field extraction runs on the inner XML only,
 * so the wrapper tag is not swallowed as a single field.
 */
export function parsePartnerAdsXml(xml: string, merchant: string): FeedProduct[] {
  const products: FeedProduct[] = []

  for (const match of xml.matchAll(PRODUCT_BLOCK)) {
    const node = readFields(match[2] ?? '')
    const product = productFromNode(node, merchant)
    if (product) products.push(product)
  }

  return products
}

export function partnerAdsFeedError(xml: string): string | null {
  const trimmed = xml.trim()
  if (!trimmed) return 'Partner-ads feed was empty'

  const hasProduct = /<(produkt|product|item|vare)\b/i.test(trimmed)
  if (/fejl\s*:|feedid findes ikke/i.test(trimmed) && !hasProduct) {
    return explainFeedError(trimmed)
  }
  if (!trimmed.includes('<')) return 'Partner-ads feed did not return XML'
  if (!/<(produkter|products|produkt|product|item|vare)\b/i.test(trimmed)) {
    return 'Partner-ads feed did not contain a product list'
  }
  return null
}

export function explainFeedError(message: string) {
  const clean = message.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (/feedid findes ikke/i.test(clean)) {
    return `${clean} Feed-ID-en må rettes hos Partner-ads. DealRadar gjetter ikke en ny id.`
  }
  return clean
}

export function decodeFeedXml(bytes: Uint8Array, contentType?: string | null) {
  const head = Buffer.from(bytes.subarray(0, 240)).toString('latin1')
  const charset = feedCharset(head, contentType)
  return decoderFor(charset).decode(bytes)
}

export function parsePrice(raw: string): number | null {
  const cleaned = raw.trim().replace(/[^0-9,.-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.' || cleaned === ',') return null

  let normalized = cleaned
  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = cleaned.replace(/,/g, '')
    }
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.')
  }

  const value = Number(normalized)
  return Number.isFinite(value) ? value : null
}

export function parseInStock(raw: string): boolean {
  const value = raw.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!value) return true
  if (['in stock', 'in_stock', 'instock', 'yes', 'true', 'ja', 'på lager', 'pa lager'].includes(value)) return true
  if (['0', 'out of stock', 'out_of_stock', 'outofstock', 'sold out', 'unavailable', 'backorder', 'preorder', 'nej', 'no', 'false', 'ikke', 'ikke på lager', 'ikke pa lager'].includes(value)) {
    return false
  }
  if (/^\d+$/.test(value)) return Number(value) > 0
  if (/\b(out of stock|out_of_stock|sold out|unavailable|backorder|preorder|ikke|not in stock)\b/.test(value)) return false
  return true
}

/** Obvious feed placeholders, such as Kule Sokker's PIM test rows, are not deals. */
export function isPlaceholderProduct(name: string) {
  return /\b(test[\s-]?product|pim[\s-]?test|dummy[\s-]?product)\b/i.test(name)
}

export function topLevelCategory(value: string) {
  const first = value.split('>').map((part) => part.trim()).find(Boolean)
  return first || 'Annet'
}

function productFromNode(node: XmlNode, merchant: string): FeedProduct | null {
  const id = first(node, ['produktid', 'productid', 'vareid', 'sku', 'id'])
  const name = first(node, ['produktnavn', 'productname', 'varenavn', 'name', 'title'])
  const prices = feedPrices(node)
  if (!id || !name || isPlaceholderProduct(name) || prices.current == null || prices.current <= 0) return null
  const currentPrice = prices.current
  const referencePrice = prices.reference
  const categoryPath = first(node, ['kategorinavn', 'category', 'categoryname', 'kategori']) || 'Annet'
  const imageUrl = first(node, ['billedurl', 'imageurl', 'image', 'pictureurl'])
  const { productUrl } = resolveProductUrl(node)
  const explicitAffiliate = first(node, ['affiliateurl', 'trackingurl', 'trackurl'])
  const stockRaw = first(node, ['lagerantall', 'lagerstatus', 'instock', 'stock', 'availability', 'lager'])

  return {
    id,
    ean: normalizeEan(first(node, ['ean', 'ean13', 'gtin', 'barcode', 'strekkode'])),
    brand: first(node, ['brand', 'brandname', 'merke']) || null,
    name,
    merchant,
    category: normalizeCatalogCategory({
      name,
      brand: first(node, ['brand', 'brandname', 'merke']) || null,
      merchant,
      category: categoryPath,
    }),
    currentPrice,
    referencePrice: referencePrice != null && referencePrice > 0 ? referencePrice : null,
    imageUrl: imageUrl || undefined,
    productUrl: productUrl || undefined,
    affiliateUrl: explicitAffiliate || null,
    inStock: parseInStock(stockRaw),
  }
}

function resolveProductUrl(node: XmlNode) {
  const direct = first(node, ['produkturl', 'producturl', 'url', 'link'])
  const vareUrl = first(node, ['vareurl'])
  const candidate = direct || vareUrl
  const unwrapped = unwrapTrackingUrl(candidate)
  if (unwrapped) return { productUrl: unwrapped, trackingUrl: vareUrl || direct }
  return { productUrl: candidate, trackingUrl: '' }
}

/** Feed `vareurl` values are already Partner-ads click links. Unwrap the shop URL. */
export function unwrapTrackingUrl(value: string) {
  if (!value) return ''
  try {
    const url = new URL(value)
    const destination = url.searchParams.get('htmlurl')
    if (url.hostname.endsWith('partner-ads.com') && destination) return destination
  } catch {
    return ''
  }
  return ''
}

function readFields(inner: string) {
  const node: XmlNode = {}
  for (const field of inner.matchAll(/<([\w:-]+)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) {
    const tag = field[1].toLowerCase()
    if (tag === 'beskrivelse' || tag === 'description') continue
    node[tag] = field[2]
  }
  return node
}

function first(node: XmlNode, keys: string[]) {
  for (const key of keys) {
    const value = node[key]
    if (value && value.trim()) return decodeXml(value)
  }
  return ''
}

function stripCdata(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
}

function safeCodePoint(code: number) {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return ''
  try {
    return String.fromCodePoint(code)
  } catch {
    return ''
  }
}

function decodeXml(value: string) {
  let text = stripCdata(value)
  text = text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => safeCodePoint(Number(dec)))
  for (let pass = 0; pass < 2; pass += 1) {
    text = text
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#39;/g, "'")
  }
  return repairUtf8Mojibake(text.trim())
}

/**
 * A few Partner-ads rows are UTF-8 inside an ISO-8859-1 feed. `5,0×70` then
 * shows up as `5,0Ã—70`. Repair only strings that round-trip as UTF-8.
 */
function repairUtf8Mojibake(value: string) {
  if (!value.includes('Ã') && !value.includes('Â')) return value
  try {
    const repaired = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(value, 'latin1'))
    return repaired.includes('\uFFFD') ? value : repaired
  } catch {
    return value
  }
}

function normalizeEan(value: string) {
  const digits = value.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 14 ? digits : null
}

function normalizeCharset(value: string) {
  const charset = value.trim().toLowerCase().replace(/['"]/g, '')
  if (['latin1', 'latin-1', 'iso8859-1', 'iso-8859-1', 'iso_8859-1'].includes(charset)) return 'iso-8859-1'
  if (charset === 'utf8') return 'utf-8'
  if (charset === 'windows-1252' || charset === 'cp1252') return 'windows-1252'
  return charset
}

/**
 * Largest product set kept from one feed. Proshop is hundreds of megabytes
 * and a couple of hundred thousand rows; the deals page only needs the
 * steepest discounts (at most 30 of the top 100 from one shop). The limit
 * is not a prefix of the file: every row is streamed, and a markdown
 * (glpris > nypris) replaces a worse row already in the window. Full-price
 * rows therefore cannot crowd out later sales from Army Star or Proshop.
 */
export const MAX_PRODUCTS_PER_FEED = 2000

const PRODUCT_TAGS = ['produkt', 'product', 'item', 'vare'] as const

export type PartnerAdsParseResult = {
  products: FeedProduct[]
  seen: number
  truncated: boolean
}

/**
 * Incremental Partner-ads parser. Push decoded XML chunks; complete product
 * blocks are read immediately so the full feed never has to sit in memory.
 */
export function createPartnerAdsParser(merchant: string, limit = Number.POSITIVE_INFINITY) {
  const window = new ProductWindow(limit)
  let pending = ''

  const ingest = (fragment: string) => {
    for (const inner of productInners(fragment)) {
      const rank = quickRank(inner)
      if (rank && window.canSkip(rank.discount, rank.inStock)) {
        window.note()
        continue
      }
      const product = productFromNode(readFields(inner), merchant)
      if (!product) continue
      window.note()
      window.add(product)
    }
  }

  return {
    push(chunk: string) {
      if (!chunk) return
      // A single network chunk must not become one giant regex over the feed.
      // Proshop is ~280MB; match captures for the whole file exhaust the heap.
      const step = 64_000
      for (let offset = 0; offset < chunk.length; offset += step) {
        pending += chunk.slice(offset, offset + step)
        const end = lastProductEnd(pending)
        if (end < 0) {
          if (pending.length > 2_000_000) pending = copyString(pending.slice(-4096))
          continue
        }
        ingest(pending.slice(0, end))
        pending = copyString(pending.slice(end))
      }
    },
    finish(): PartnerAdsParseResult {
      return {
        products: window.products(),
        seen: window.seen,
        truncated: window.truncated,
      }
    },
  }
}

/** Copy so a sliced tail does not keep the previous chunk alive. */
function copyString(value: string) {
  if (!value) return ''
  return Buffer.from(value, 'utf8').toString('utf8')
}

class ProductWindow {
  seen = 0
  private readonly kept: FeedProduct[] = []
  private heap: FeedProduct[] | null = null

  constructor(private readonly limit: number) {}

  get truncated() {
    return this.heap != null
  }

  note() {
    this.seen += 1
  }

  canSkip(discount: number, inStock: boolean) {
    if (!this.heap || this.heap.length === 0) return false
    const worst = this.heap[0]
    const worstDiscount = feedDiscount(worst)
    if (discount > worstDiscount) return false
    if (discount < worstDiscount) return true
    return !(inStock && worst.inStock === false)
  }

  add(product: FeedProduct) {
    if (!Number.isFinite(this.limit) || (this.heap == null && this.kept.length < this.limit)) {
      this.kept.push(product)
      return
    }
    if (!this.heap) {
      this.heap = []
      for (const item of this.kept) this.push(item)
      this.kept.length = 0
    }
    if (this.heap.length > 0 && compareFeedPriority(product, this.heap[0]) < 0) {
      this.pop()
      this.push(product)
    }
  }

  products() {
    if (!this.heap) return this.kept
    return [...this.heap].sort(compareFeedPriority)
  }

  private push(product: FeedProduct) {
    const heap = this.heap!
    heap.push(product)
    let index = heap.length - 1
    while (index > 0) {
      const parent = (index - 1) >> 1
      if (!worseFeedProduct(heap[index], heap[parent])) break
      ;[heap[index], heap[parent]] = [heap[parent], heap[index]]
      index = parent
    }
  }

  private pop() {
    const heap = this.heap!
    const last = heap.pop()
    if (!heap.length || !last) return
    heap[0] = last
    let index = 0
    while (true) {
      const left = index * 2 + 1
      const right = left + 1
      let worst = index
      if (left < heap.length && worseFeedProduct(heap[left], heap[worst])) worst = left
      if (right < heap.length && worseFeedProduct(heap[right], heap[worst])) worst = right
      if (worst === index) break
      ;[heap[index], heap[worst]] = [heap[worst], heap[index]]
      index = worst
    }
  }
}

/** Top-N window shared with the Daisycon parser. Higher discounts stay. */
export function createFeedWindow(limit = Number.POSITIVE_INFINITY) {
  const window = new ProductWindow(limit)
  return {
    note() { window.note() },
    canSkip(discount: number, inStock: boolean) { return window.canSkip(discount, inStock) },
    add(product: FeedProduct) { window.add(product) },
    products() { return window.products() },
    get seen() { return window.seen },
    get truncated() { return window.truncated },
  }
}

/** `glpris` is the selling price when a feed does not send `nypris`, as Rubio Monocoat does. */
function feedPrices(node: XmlNode) {
  const currentRaw = first(node, ['nypris', 'price', 'currentprice', 'pris'])
  const referenceRaw = first(node, ['glpris', 'oldprice', 'referenceprice', 'forpris'])
  const reference = referenceRaw ? parsePrice(referenceRaw) : null
  if (!currentRaw.trim() && reference != null && reference > 0) return { current: reference, reference: null }
  const current = currentRaw ? parsePrice(currentRaw) : null
  return { current, reference }
}

function plainTag(inner: string, tag: string) {
  const open = `<${tag}>`
  const start = inner.indexOf(open)
  if (start < 0) return ''
  const from = start + open.length
  const end = inner.indexOf(`</${tag}>`, from)
  if (end < 0) return ''
  return inner.slice(from, end)
}

/** Price and stock only, so rows that cannot enter the cap skip field decoding. */
function quickRank(inner: string) {
  const id = plainTag(inner, 'produktid') || plainTag(inner, 'productid') || plainTag(inner, 'vareid') || plainTag(inner, 'sku') || plainTag(inner, 'id')
  const currentRaw = plainTag(inner, 'nypris') || plainTag(inner, 'price') || plainTag(inner, 'currentprice') || plainTag(inner, 'pris')
  const referenceRaw = plainTag(inner, 'glpris') || plainTag(inner, 'oldprice') || plainTag(inner, 'referenceprice') || plainTag(inner, 'forpris')
  const referenceParsed = referenceRaw ? parsePrice(referenceRaw) : null
  const currentMissing = !currentRaw.trim()
  const price = currentMissing && referenceParsed != null && referenceParsed > 0
    ? referenceParsed
    : parsePrice(currentRaw)
  if (!id.trim() || price == null || price <= 0) return null
  const reference = currentMissing ? null : referenceParsed
  const stockRaw = plainTag(inner, 'lagerantall') || plainTag(inner, 'lagerstatus') || plainTag(inner, 'instock') || plainTag(inner, 'stock') || plainTag(inner, 'availability') || plainTag(inner, 'lager')
  const discount = reference != null && reference > price ? 1 - price / reference : 0
  return { discount, inStock: parseInStock(stockRaw) }
}

function feedDiscount(product: FeedProduct) {
  if (!product.referencePrice || product.referencePrice <= product.currentPrice) return 0
  return 1 - product.currentPrice / product.referencePrice
}

/** Lower (negative) when `a` should be kept ahead of `b`. */
function compareFeedPriority(a: FeedProduct, b: FeedProduct) {
  const discount = feedDiscount(b) - feedDiscount(a)
  if (discount) return discount
  const stock = Number(b.inStock !== false) - Number(a.inStock !== false)
  if (stock) return stock
  return a.id.localeCompare(b.id)
}

function worseFeedProduct(a: FeedProduct, b: FeedProduct) {
  return compareFeedPriority(a, b) > 0
}

function lastProductEnd(buffer: string) {
  let end = -1
  for (const tag of PRODUCT_TAGS) {
    const close = `</${tag}>`
    let index = buffer.lastIndexOf(close)
    if (index < 0) index = buffer.toLowerCase().lastIndexOf(close)
    if (index >= 0) end = Math.max(end, index + close.length)
  }
  return end
}

function productInners(fragment: string) {
  const inners: string[] = []
  const re = /<(produkt|product|item|vare)\b[^>]*>([\s\S]*?)<\/\1>/gi
  for (const match of fragment.matchAll(re)) inners.push(match[2] ?? '')
  return inners
}

function feedCharset(head: string, contentType?: string | null) {
  const declared = /encoding=["']([^"']+)["']/i.exec(head)?.[1]
  const header = /charset=([^;\s]+)/i.exec(contentType ?? '')?.[1]
  return normalizeCharset(declared || header || 'utf-8')
}

function concatBytes(parts: Uint8Array[]) {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const merged = new Uint8Array(total)
  let offset = 0
  for (const part of parts) {
    merged.set(part, offset)
    offset += part.length
  }
  return merged
}

/**
 * Creates a Partner-ads deeplink from an actual link template supplied by
 * Partner-ads. DealRadar never guesses the Partner-ads tracking domain or IDs.
 * The template should be copied from Partner-ads' generated PRODUCT/text link.
 */
export function buildPartnerAdsAffiliateUrl(template: string, productUrl: string, uid?: string) {
  if (!template || !productUrl) return null

  try {
    const trackingUrl = new URL(template)
    const destination = new URL(productUrl)

    trackingUrl.searchParams.set('htmlurl', destination.toString())
    if (uid) trackingUrl.searchParams.set('uid', uid)

    return trackingUrl.toString()
  } catch {
    return null
  }
}

/**
 * Stream the feed with Node's HTTP client, not Next's patched `fetch`.
 * The Next data cache buffers the entire body before the app can read it.
 * Proshop is about 280MB, and the production function dies with
 * "Zone Allocation failed" once that string is allocated. Parsing 64KB
 * windows keeps the sitemap and category renders off this path entirely;
 * only the catalog refresh and the daily cron download feeds.
 */
export async function fetchPartnerAdsFeed(feedUrl: string, merchant: string, options?: { fresh?: boolean; timeoutMs?: number }): Promise<FeedProduct[]> {
  const read = await readPartnerAdsFeed(feedUrl, merchant, options)
  return read.products
}

export async function readPartnerAdsFeed(feedUrl: string, merchant: string, options?: { fresh?: boolean; timeoutMs?: number }): Promise<{ products: FeedProduct[]; seen: number; complete: boolean; incompleteReason?: string }> {
  if (!feedUrl.startsWith('https://')) throw new Error('Partner-ads feed URL must use HTTPS')

  const bodyTimeoutMs = options?.timeoutMs ?? (options?.fresh ? 55_000 : 35_000)
  const started = Date.now()
  const response = await requestFeed(feedUrl, bodyTimeoutMs)
  if (response.status < 200 || response.status >= 300) {
    await drainBody(response.body)
    throw new Error(`Partner-ads feed returned HTTP ${response.status}`)
  }

  const parser = createPartnerAdsParser(merchant, MAX_PRODUCTS_PER_FEED)
  const prelude: Uint8Array[] = []
  let preludeBytes = 0
  let decoder: XmlDecoder | null = null
  let head = ''

  const consume = (bytes: Uint8Array, stream: boolean) => {
    const text = decoder!.decode(bytes, { stream })
    if (head.length < 4000) head += text.slice(0, 4000 - head.length)
    parser.push(text)
  }

  let finished = false
  let readError: Error | null = null
  try {
    for await (const value of response.body) {
      const bytes = value instanceof Uint8Array ? value : Buffer.from(value)
      if (!decoder) {
        prelude.push(bytes)
        preludeBytes += bytes.byteLength
        if (preludeBytes < 240) continue
        const merged = concatBytes(prelude)
        prelude.length = 0
        const preview = new TextDecoder('iso-8859-1').decode(merged.subarray(0, 240))
        decoder = decoderFor(feedCharset(preview, response.contentType))
        consume(merged, true)
        continue
      }
      consume(bytes, true)
    }

    if (!decoder) {
      const merged = concatBytes(prelude)
      const preview = new TextDecoder('iso-8859-1').decode(merged.subarray(0, 240))
      decoder = decoderFor(feedCharset(preview, response.contentType))
      consume(merged, false)
    } else {
      const tail = decoder.decode()
      if (tail) {
        if (head.length < 4000) head += tail.slice(0, 4000 - head.length)
        parser.push(tail)
      }
    }
    finished = true
  } catch (error) {
    readError = error instanceof Error ? error : new Error('Partner-ads feed request failed')
  } finally {
    if (!finished) response.body.destroy()
  }

  const parsed = parser.finish()
  if (readError && parsed.products.length === 0) throw readError
  if (readError) {
    console.error(`DealRadar feed ${merchant} ended early (${readError.message}); saw ${parsed.seen}, download incomplete`)
  }
  if (parsed.products.length === 0) {
    const error = partnerAdsFeedError(head)
    if (error) throw new Error(error)
  }
  console.info(`DealRadar feed ${merchant}: kept ${parsed.products.length} of ${parsed.seen} in ${Date.now() - started}ms`)

  return {
    products: parsed.products,
    seen: parsed.seen,
    complete: !readError && finished,
    incompleteReason: readError ? readError.message : undefined,
  }
}

type FeedBody = AsyncIterable<Uint8Array> & { destroy: () => void; resume: () => void }

function requestFeed(url: string, timeoutMs: number, redirectsLeft = 3): Promise<{ status: number; contentType: string | null; body: FeedBody }> {
  return new Promise((resolve, reject) => {
    let settled = false
    const absolute = setTimeout(() => {
      req.destroy(new Error(`Partner-ads feed timed out after ${timeoutMs}ms`))
    }, timeoutMs)
    const stop = () => clearTimeout(absolute)
    const fail = (error: unknown) => {
      stop()
      if (settled) return
      settled = true
      reject(error instanceof Error ? error : new Error('Partner-ads feed request failed'))
    }
    const req = https.get(url, {
      headers: { accept: 'application/xml, text/xml, */*', 'user-agent': 'DealRadar/1.0' },
    }, (res) => {
      const status = res.statusCode ?? 0
      const location = res.headers.location
      if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
        stop()
        res.resume()
        const next = new URL(location, url)
        if (next.protocol !== 'https:') {
          fail(new Error('Partner-ads feed URL must use HTTPS'))
          return
        }
        settled = true
        resolve(requestFeed(next.toString(), timeoutMs, redirectsLeft - 1))
        return
      }
      // Do not listen for "data" here. That flips the stream into flowing mode
      // and drops bytes that arrive before the parser starts reading.
      res.on('end', stop)
      res.on('close', stop)
      const rawType = res.headers['content-type']
      const contentType = Array.isArray(rawType) ? rawType[0] ?? null : rawType ?? null
      settled = true
      resolve({ status, contentType, body: res })
    })
    req.on('error', fail)
  })
}

async function drainBody(body: FeedBody) {
  try {
    for await (const chunk of body) void chunk
  } catch {
    body.destroy()
  }
}

type XmlDecoder = { decode(input?: Uint8Array, options?: { stream?: boolean }): string }

function decoderFor(charset: string): XmlDecoder {
  // Node's TextDecoder treats iso-8859-1 as windows-1252, so a UTF-8 "×"
  // (bytes C3 97) cannot be repaired afterwards. Keep the raw Latin-1 bytes.
  if (charset === 'iso-8859-1' || charset === 'latin1') return latin1Decoder()
  try {
    return new TextDecoder(charset)
  } catch {
    return latin1Decoder()
  }
}

function latin1Decoder(): XmlDecoder {
  return {
    decode(input?: Uint8Array) {
      if (!input || input.byteLength === 0) return ''
      return Buffer.from(input).toString('latin1')
    },
  }
}
