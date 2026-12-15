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
  const head = new TextDecoder('iso-8859-1').decode(bytes.subarray(0, 240))
  const declared = /encoding=["']([^"']+)["']/i.exec(head)?.[1]
  const header = /charset=([^;\s]+)/i.exec(contentType ?? '')?.[1]
  const charset = normalizeCharset(declared || header || 'utf-8')
  try {
    return new TextDecoder(charset).decode(bytes)
  } catch {
    return new TextDecoder('iso-8859-1').decode(bytes)
  }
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
  if (['0', 'out of stock', 'out_of_stock', 'outofstock', 'sold out', 'unavailable', 'backorder', 'preorder', 'nej', 'no', 'ikke', 'ikke på lager', 'ikke pa lager'].includes(value)) {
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
  const currentPrice = parsePrice(first(node, ['nypris', 'price', 'currentprice', 'pris']))
  if (!id || !name || isPlaceholderProduct(name) || currentPrice == null || currentPrice <= 0) return null

  const referenceRaw = first(node, ['glpris', 'oldprice', 'referenceprice', 'forpris'])
  const referencePrice = referenceRaw ? parsePrice(referenceRaw) : null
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
  return text.trim()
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

export async function fetchPartnerAdsFeed(feedUrl: string, merchant: string, options?: { fresh?: boolean }): Promise<FeedProduct[]> {
  if (!feedUrl.startsWith('https://')) throw new Error('Partner-ads feed URL must use HTTPS')

  const request: RequestInit & { next?: { revalidate: number } } = {
    signal: AbortSignal.timeout(30000),
  }
  if (options?.fresh) request.cache = 'no-store'
  else request.next = { revalidate: 900 }

  const response = await fetch(feedUrl, request)
  if (!response.ok) throw new Error(`Partner-ads feed returned HTTP ${response.status}`)

  const xml = decodeFeedXml(new Uint8Array(await response.arrayBuffer()), response.headers.get('content-type'))
  const error = partnerAdsFeedError(xml)
  if (error) throw new Error(error)

  return parsePartnerAdsXml(xml, merchant)
}
