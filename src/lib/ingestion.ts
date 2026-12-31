import { isValidAffiliateUrl } from './affiliate-guard'
import { isPlaceholderProduct } from './partner-ads'

/** Kept under the cron time budget. Tracked products are refreshed first. */
export const PRICE_INGEST_LIMIT = 400

export type IngestibleProduct = {
  id: string
  merchant: string
  name: string
  currentPrice: number
  referencePrice?: number | null
  productUrl?: string
  affiliateUrl?: string | null
  inStock?: boolean
}

export function externalProductId(merchant: string, id: string) {
  return `${merchant}:${id}`
}

/** Two feeds for one shop can list the same id. The first copy wins. */
export function dedupeMerchantProducts<T extends { id: string; merchant: string }>(products: T[]) {
  const seen = new Set<string>()
  const unique: T[] = []
  for (const product of products) {
    const key = `${product.merchant}\0${product.id}`
    if (seen.has(key)) continue
    seen.add(key)
    unique.push(product)
  }
  return unique
}

export function referenceDiscount(product: { currentPrice: number; referencePrice?: number | null }) {
  if (!product.referencePrice || product.referencePrice <= product.currentPrice) return 0
  return 1 - product.currentPrice / product.referencePrice
}

export function selectIngestionCandidates<T extends IngestibleProduct>(products: T[], tracked: Set<string>, limit = PRICE_INGEST_LIMIT) {
  const eligible = products.filter((product) => (
    product.inStock !== false
    && Boolean(product.productUrl)
    && isValidAffiliateUrl(product.affiliateUrl)
    && !isPlaceholderProduct(product.name)
  ))
  const byDiscount = (a: T, b: T) => referenceDiscount(b) - referenceDiscount(a) || a.id.localeCompare(b.id)
  const queues = new Map<string, T[]>()
  const trackedCount = new Map<string, number>()

  for (const product of eligible) {
    const id = externalProductId(product.merchant, product.id)
    const known = tracked.has(id)
    if (!known && referenceDiscount(product) <= 0) continue
    const queue = queues.get(product.merchant) ?? []
    queue.push(product)
    queues.set(product.merchant, queue)
    if (known) trackedCount.set(product.merchant, (trackedCount.get(product.merchant) ?? 0) + 1)
  }

  for (const [merchant, queue] of queues) {
    const known = queue.filter((product) => tracked.has(externalProductId(product.merchant, product.id))).sort(byDiscount)
    const unseen = queue.filter((product) => !tracked.has(externalProductId(product.merchant, product.id))).sort(byDiscount)
    queues.set(merchant, interleave(unseen, known))
  }

  const merchants = [...queues.keys()].sort((left, right) => {
    const leftNew = (trackedCount.get(left) ?? 0) === 0 ? 0 : 1
    const rightNew = (trackedCount.get(right) ?? 0) === 0 ? 0 : 1
    return leftNew - rightNew || left.localeCompare(right, 'nb')
  })

  const selected: T[] = []
  let added = true
  while (selected.length < limit && added) {
    added = false
    for (const merchant of merchants) {
      const next = queues.get(merchant)?.shift()
      if (!next) continue
      selected.push(next)
      added = true
      if (selected.length >= limit) break
    }
  }
  return selected
}

function interleave<T>(unseen: T[], known: T[]) {
  const mixed: T[] = []
  const length = Math.max(unseen.length, known.length)
  for (let index = 0; index < length; index += 1) {
    if (index < unseen.length) mixed.push(unseen[index])
    if (index < known.length) mixed.push(known[index])
  }
  return mixed
}
