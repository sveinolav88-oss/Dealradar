import https from 'node:https'
import { normalizeCatalogCategory } from './categories'
import type { FeedProduct } from './feed-adapter'
import { createFeedWindow, isPlaceholderProduct, MAX_PRODUCTS_PER_FEED, parseInStock, parsePrice } from './partner-ads'

/** Products requested per Daisycon page. Large feeds must be paged or the download stops around five minutes. */
export const DAISYCON_PAGE_SIZE = 4000

const PAGE_LIMIT = 40
const DAISYCON_REQUESTS = 2

export type DaisyconParseResult = {
  products: FeedProduct[]
  seen: number
  truncated: boolean
  programName: string | null
  programCurrency: string | null
}

export type DaisyconRead = DaisyconParseResult & {
  pages: number
  total: number | null
  complete: boolean
  incompleteReason?: string
}

/**
 * Daisycon product feeds (general standard_id=1, fashion standard_id=7, and
 * home/garden standard_id=8) wrap each row in `<product_info>`. Prices are NOK
 * on the Norwegian programs. Some rows still say EUR; when the program currency
 * is NOK those amounts match the shop's NOK prices and are kept.
 */
export function parseDaisyconXml(xml: string, merchant: string, options?: { assumeNok?: boolean; limit?: number }): DaisyconParseResult {
  const parser = createDaisyconParser(merchant, options)
  parser.push(xml)
  return parser.finish()
}

export function createDaisyconParser(merchant: string, options?: { assumeNok?: boolean; limit?: number }) {
  const assumeNok = options?.assumeNok === true
  const window = createFeedWindow(options?.limit ?? MAX_PRODUCTS_PER_FEED)
  let pending = ''
  let programName = ''
  let programCurrency = ''

  const ingest = (fragment: string) => {
    captureProgram(fragment)
    for (const inner of productInners(fragment)) {
      window.note()
      const rank = quickRank(inner)
      if (rank && window.canSkip(rank.discount, rank.inStock)) continue
      const product = productFromBlock(inner, merchant, programCurrency, assumeNok)
      if (product) window.add(product)
    }
  }

  const captureProgram = (fragment: string) => {
    if (programCurrency && programName) return
    const info = /<program_info>([\s\S]*?)<\/program_info>/i.exec(fragment)
    if (!info) return
    programName = programName || cleanText(tagValue(info[1], 'name'))
    programCurrency = programCurrency || cleanText(tagValue(info[1], 'currency')).toUpperCase()
  }

  return {
    push(chunk: string) {
      if (!chunk) return
      const step = 64_000
      for (let offset = 0; offset < chunk.length; offset += step) {
        pending += chunk.slice(offset, offset + step)
        const end = lastClose(pending, '</product_info>')
        if (end < 0) {
          if (pending.length > 2_000_000) pending = copyString(pending.slice(-4096))
          continue
        }
        ingest(pending.slice(0, end))
        pending = copyString(pending.slice(end))
      }
    },
    finish(): DaisyconParseResult {
      return {
        products: window.products(),
        seen: window.seen,
        truncated: window.truncated,
        programName: programName || null,
        programCurrency: programCurrency || null,
      }
    },
  }
}

/** First-page URL. `records` pages the feed. A token is added only when one is configured. */
export function daisyconRequestUrl(feedUrl: string, token?: string | null) {
  const url = new URL(feedUrl)
  if (url.protocol !== 'https:') throw new Error('Daisycon feed URL must use HTTPS')
  if (!url.searchParams.has('records')) url.searchParams.set('records', String(DAISYCON_PAGE_SIZE))
  const value = (token ?? process.env.DAISYCON_FEED_TOKEN)?.trim()
  if (value && !url.searchParams.has('token')) url.searchParams.set('token', value)
  return url.toString()
}

/**
 * Fills Daisycon's empty `ws` sub-id and leaves the rest of the tracking URL untouched.
 * Rebuilding the URL with the URL API would re-encode `dl` and can break the click.
 */
export function withDaisyconSubId(link: string, uid?: string | null) {
  const trimmed = link.trim()
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:') return null
  } catch {
    return null
  }
  if (!uid || !/([?&]ws=)(?=&|$)/.test(trimmed)) return trimmed
  return trimmed.replace(/([?&]ws=)(?=&|$)/, `$1${encodeURIComponent(uid)}`)
}

export async function fetchDaisyconFeed(feedUrl: string, merchant: string, options?: { fresh?: boolean; timeoutMs?: number; assumeNok?: boolean }) {
  const read = await readDaisyconFeed(feedUrl, merchant, options)
  return read.products
}

export async function readDaisyconFeed(feedUrl: string, merchant: string, options?: { fresh?: boolean; timeoutMs?: number; assumeNok?: boolean }): Promise<DaisyconRead> {
  const budget = options?.timeoutMs ?? (options?.fresh ? 50_000 : 35_000)
  const deadline = Date.now() + budget
  const started = Date.now()
  const parser = createDaisyconParser(merchant, { assumeNok: options?.assumeNok === true })
  let next: string | null = daisyconRequestUrl(feedUrl)
  const seenUrls = new Set<string>()
  let pages = 0
  let total: number | null = null
  let failure: Error | null = null

  while (next && pages < PAGE_LIMIT && Date.now() < deadline) {
    if (seenUrls.has(next)) break
    seenUrls.add(next)
    const remaining = deadline - Date.now()
    if (remaining < 1_500) break
    try {
      const page = await withDaisyconSlot(() => requestDaisycon(next!, Math.min(25_000, remaining)))
      if (page.status === 429) {
        await drain(page.body)
        const waitMs = Math.min(Math.max(page.retryAfter ?? 2, 1), 8) * 1000
        if (Date.now() + waitMs >= deadline) {
          failure = new Error('Daisycon feed was rate limited')
          break
        }
        await sleep(waitMs)
        seenUrls.delete(next)
        continue
      }
      if (page.status < 200 || page.status >= 300) {
        await drain(page.body)
        failure = new Error(`Daisycon feed returned HTTP ${page.status}`)
        break
      }
      if (page.total != null) total = page.total
      await readBody(page.body, page.contentType, parser)
      pages += 1
      next = page.nextUrl ? applyToken(page.nextUrl) : null
    } catch (error) {
      failure = error instanceof Error ? error : new Error('Daisycon feed request failed')
      break
    }
  }

  const parsed = parser.finish()
  if (parsed.products.length === 0 && (failure || pages === 0)) {
    throw failure ?? new Error('Daisycon feed was not read')
  }
  if (parsed.seen === 0 && pages > 0) {
    throw new Error('Daisycon feed did not contain a product list')
  }
  const incomplete = Boolean(failure) || Boolean(next)
  const incompleteReason = incomplete
    ? (failure?.message ?? 'Daisycon feed ended before the last page')
    : undefined
  if (incomplete) {
    console.error(`DealRadar feed ${merchant} ended early (${incompleteReason}); saw ${parsed.seen}, download incomplete`)
  }
  console.info(`DealRadar feed ${merchant}: kept ${parsed.products.length} of ${parsed.seen} from ${pages} Daisycon pages in ${Date.now() - started}ms`)
  return {
    ...parsed,
    pages,
    total,
    complete: !incomplete,
    incompleteReason,
  }
}

function applyToken(feedUrl: string) {
  const token = process.env.DAISYCON_FEED_TOKEN?.trim()
  if (!token || /[?&]token=/.test(feedUrl)) return feedUrl
  try {
    const url = new URL(feedUrl)
    if (url.protocol !== 'https:') return null
  } catch {
    return null
  }
  return `${feedUrl}${feedUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
}

function productInners(fragment: string) {
  const inners: string[] = []
  const re = /<product_info\b[^>]*>([\s\S]*?)<\/product_info>/gi
  for (const match of fragment.matchAll(re)) inners.push(match[1] ?? '')
  return inners
}

function lastClose(buffer: string, close: string) {
  const index = buffer.toLowerCase().lastIndexOf(close)
  return index < 0 ? -1 : index + close.length
}

function quickRank(inner: string) {
  const price = parsePrice(tagValue(inner, 'price'))
  if (price == null || price <= 0 || price >= 99_999) return null
  const reference = parsePrice(tagValue(inner, 'price_old'))
  const discount = reference != null && reference > price && reference < 99_999 ? 1 - price / reference : 0
  return { discount, inStock: daisyconStock(tagValue(inner, 'in_stock'), tagValue(inner, 'in_stock_amount')) }
}

function productFromBlock(inner: string, merchant: string, programCurrency: string, assumeNok: boolean): FeedProduct | null {
  const link = decodeXml(tagValue(inner, 'link'))
  const affiliateUrl = httpsUrl(link)
  const name = cleanText(tagValue(inner, 'title'))
  const currency = cleanText(tagValue(inner, 'currency'))
  const currentPrice = parsePrice(tagValue(inner, 'price'))
  const id = cleanText(tagValue(inner, 'sku')) || cleanText(tagValue(inner, 'ean')) || productPid(link)
  if (!affiliateUrl || !id || !name || isPlaceholderProduct(name)) return null
  if (currentPrice == null || currentPrice <= 0 || currentPrice >= 99_999) return null
  if (!pricedInNok(currency, programCurrency, assumeNok)) return null

  const reference = parsePrice(tagValue(inner, 'price_old'))
  const brand = cleanText(tagValue(inner, 'brand')) || null
  const category = [tagValue(inner, 'category_path'), tagValue(inner, 'category'), tagValue(inner, 'google_category_path')]
    .map(cleanText)
    .find(Boolean) || ''

  return {
    id,
    ean: normalizeEan(tagValue(inner, 'ean')),
    brand,
    name,
    merchant,
    description: cleanDescription(tagValue(inner, 'description')),
    category: normalizeCatalogCategory({
      name,
      brand,
      merchant,
      category: category.replace(/\|/g, ' > '),
    }),
    currentPrice,
    referencePrice: reference != null && reference > 0 && reference < 99_999 ? reference : null,
    imageUrl: defaultImage(inner),
    productUrl: shopUrl(link),
    affiliateUrl,
    inStock: daisyconStock(tagValue(inner, 'in_stock'), tagValue(inner, 'in_stock_amount')),
  }
}

/** Program currency wins. EUR on a NOK program is a mislabeled Norwegian price. */
export function pricedInNok(productCurrency: string, programCurrency: string, assumeNok: boolean) {
  const product = productCurrency.trim().toUpperCase()
  const program = programCurrency.trim().toUpperCase()
  if (!product || product === 'NOK') return true
  if (product === 'EUR' && (program === 'NOK' || assumeNok)) return true
  return false
}

function daisyconStock(inStock: string, amount: string) {
  const status = decodeXml(inStock).trim()
  if (status) return parseInStock(status)
  const count = decodeXml(amount).trim()
  if (count) return parseInStock(count)
  return true
}

function defaultImage(inner: string) {
  const images = tagValue(inner, 'images')
  let best = ''
  let bestScore = -1
  for (const block of images.matchAll(/<image\b[^>]*>([\s\S]*?)<\/image>/gi)) {
    const location = decodeXml(tagValue(block[1] ?? '', 'location'))
    if (!location.startsWith('https://')) continue
    const tag = decodeXml(tagValue(block[1] ?? '', 'tag')).toLowerCase()
    const size = decodeXml(tagValue(block[1] ?? '', 'size')).toLowerCase()
    const score = (tag === 'default' ? 4 : 0) + (size === 'large' ? 2 : size === 'medium' ? 1 : 0)
    if (score > bestScore) {
      best = location
      bestScore = score
    }
  }
  return best || undefined
}

function shopUrl(link: string) {
  try {
    const dl = new URL(link).searchParams.get('dl')
    if (dl && /^https:\/\//i.test(dl)) return dl
  } catch {
    return undefined
  }
  return undefined
}

function productPid(link: string) {
  try {
    return new URL(link).searchParams.get('pid')?.trim() || ''
  } catch {
    return ''
  }
}

function tagValue(inner: string, tag: string) {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i').exec(inner)
  return match?.[1] ?? ''
}

function cleanText(value: string) {
  return decodeXml(value).replace(/\s+/g, ' ').trim()
}

function cleanDescription(value: string) {
  const text = decodeXml(value).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  if (!text || /^n\/?a$/i.test(text)) return null
  return text.length > 280 ? `${text.slice(0, 279).trimEnd()}…` : text
}

function decodeXml(value: string) {
  let text = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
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
  return text.trim()
}

function safeCodePoint(code: number) {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return ''
  try {
    return String.fromCodePoint(code)
  } catch {
    return ''
  }
}

function normalizeEan(value: string) {
  const digits = decodeXml(value).replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 14 ? digits : null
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

function copyString(value: string) {
  if (!value) return ''
  return Buffer.from(value, 'utf8').toString('utf8')
}

let inFlight = 0
const waiters: Array<() => void> = []

function withDaisyconSlot<T>(task: () => Promise<T>) {
  return new Promise<T>((resolve, reject) => {
    const run = () => {
      inFlight += 1
      task().then(resolve, reject).finally(() => {
        inFlight -= 1
        waiters.shift()?.()
      })
    }
    if (inFlight < DAISYCON_REQUESTS) run()
    else waiters.push(run)
  })
}

type FeedBody = AsyncIterable<Uint8Array> & { destroy: () => void }

function requestDaisycon(url: string, timeoutMs: number, redirectsLeft = 3): Promise<{
  status: number
  contentType: string | null
  nextUrl: string | null
  total: number | null
  retryAfter: number | null
  body: FeedBody
}> {
  return new Promise((resolve, reject) => {
    let settled = false
    const absolute = setTimeout(() => {
      req.destroy(new Error(`Daisycon feed timed out after ${timeoutMs}ms`))
    }, timeoutMs)
    const stop = () => clearTimeout(absolute)
    const fail = (error: unknown) => {
      stop()
      if (settled) return
      settled = true
      reject(error instanceof Error ? error : new Error('Daisycon feed request failed'))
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
          fail(new Error('Daisycon feed URL must use HTTPS'))
          return
        }
        settled = true
        resolve(requestDaisycon(next.toString(), timeoutMs, redirectsLeft - 1))
        return
      }
      const header = (name: string) => {
        const value = res.headers[name]
        return Array.isArray(value) ? value[0] ?? null : value ?? null
      }
      const retryRaw = header('retry-after')
      const totalRaw = header('x-total-count')
      const total = totalRaw != null && /^\d+$/.test(totalRaw) ? Number(totalRaw) : null
      const retryAfter = retryRaw != null && /^\d+$/.test(retryRaw) ? Number(retryRaw) : null
      res.on('end', stop)
      res.on('close', stop)
      settled = true
      resolve({
        status,
        contentType: header('content-type'),
        nextUrl: header('x-next-url'),
        total,
        retryAfter,
        body: res,
      })
    })
    req.on('error', fail)
  })
}

async function readBody(body: FeedBody, contentType: string | null, parser: ReturnType<typeof createDaisyconParser>) {
  const prelude: Uint8Array[] = []
  let preludeBytes = 0
  let decoder: TextDecoder | null = null
  let finished = false
  const consume = (bytes: Uint8Array, stream: boolean) => {
    parser.push(decoder!.decode(bytes, { stream }))
  }
  try {
    for await (const value of body) {
      const bytes = value instanceof Uint8Array ? value : Buffer.from(value)
      if (!decoder) {
        prelude.push(bytes)
        preludeBytes += bytes.byteLength
        if (preludeBytes < 80) continue
        const merged = concatBytes(prelude)
        prelude.length = 0
        decoder = decoderFor(charsetOf(merged, contentType))
        consume(merged, true)
        continue
      }
      consume(bytes, true)
    }
    if (!decoder) {
      const merged = concatBytes(prelude)
      decoder = decoderFor(charsetOf(merged, contentType))
      consume(merged, false)
    } else {
      const tail = decoder.decode()
      if (tail) parser.push(tail)
    }
    finished = true
  } finally {
    if (!finished) body.destroy()
  }
}

function charsetOf(bytes: Uint8Array, contentType: string | null) {
  const head = new TextDecoder('utf-8').decode(bytes.subarray(0, 240))
  const declared = /encoding=["']([^"']+)["']/i.exec(head)?.[1]
  const header = /charset=([^;\s]+)/i.exec(contentType ?? '')?.[1]
  const charset = (declared || header || 'utf-8').trim().toLowerCase().replace(/['"]/g, '')
  if (charset === 'utf8') return 'utf-8'
  if (['latin1', 'latin-1', 'iso8859-1', 'iso-8859-1'].includes(charset)) return 'iso-8859-1'
  return charset
}

function decoderFor(charset: string) {
  try {
    return new TextDecoder(charset)
  } catch {
    return new TextDecoder('utf-8')
  }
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

async function drain(body: FeedBody) {
  try {
    for await (const chunk of body) void chunk
  } catch {
    body.destroy()
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
