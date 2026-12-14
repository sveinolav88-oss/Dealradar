import { externalProductId, referenceDiscount, selectIngestionCandidates } from './ingestion'
import { loadPriceHistory, loadTrackedExternalIds } from './price-history'
import { loadPartnerFeed, partnerPrograms } from './partners/registry'
import { scorePartnerProduct } from './score-product'

const CACHE_TTL_MS = 15 * 60 * 1000

type LoadedProduct = Awaited<ReturnType<typeof loadPartnerFeed>>[number]
type ScoredProduct = ReturnType<typeof scorePartnerProduct<LoadedProduct>>

export type PartnerCatalog = {
  deals: ScoredProduct[]
  publishableCount: number
  successfulFeeds: { merchant: string; products: number; publishable: number }[]
  errors: { merchant: string; error: string }[]
  partnerCount: number
  priceHistory: 'database' | 'unavailable'
  candidates: ScoredProduct[]
}

let cached: { at: number; value: PartnerCatalog } | null = null
let inflight: Promise<PartnerCatalog> | null = null

export function clearPartnerDealsCache() {
  cached = null
  inflight = null
}

export function getAllPartnerDeals(options?: { fresh?: boolean }) {
  if (!options?.fresh && cached && Date.now() - cached.at < CACHE_TTL_MS) return Promise.resolve(cached.value)
  if (!options?.fresh && inflight) return inflight

  const pending = loadAll(options).then((value) => {
    cached = { at: Date.now(), value }
    return value
  }).finally(() => {
    if (inflight === pending) inflight = null
  })

  if (!options?.fresh) inflight = pending
  return pending
}

async function loadAll(options?: { fresh?: boolean }): Promise<PartnerCatalog> {
  const results = await Promise.allSettled(partnerPrograms.map((program) => loadPartnerFeed(program, { fresh: options?.fresh })))
  const collected: { merchant: string; products: LoadedProduct[] }[] = []
  const errors: { merchant: string; error: string }[] = []

  results.forEach((result, index) => {
    const merchant = partnerPrograms[index].merchant
    if (result.status === 'fulfilled') collected.push({ merchant, products: result.value })
    else errors.push({ merchant, error: result.reason instanceof Error ? result.reason.message : 'Ukjent feed-feil' })
  })

  const products = collected.flatMap((feed) => feed.products)
  const tracked = await loadTrackedExternalIds()
  const history = tracked
    ? await loadPriceHistory(products.map((product) => externalProductId(product.merchant, product.id)).filter((id) => tracked.has(id)))
    : null
  const databaseChecked = history != null

  const scoredFeeds = collected.map((feed) => ({
    merchant: feed.merchant,
    products: feed.products.map((product) => scorePartnerProduct(product, history?.get(externalProductId(product.merchant, product.id)), databaseChecked)),
  }))
  const scored = scoredFeeds.flatMap((feed) => feed.products)
  const publishable = scored.filter((product) => product.publishable).sort(compareDeals)

  return {
    deals: publishable.slice(0, 100),
    publishableCount: publishable.length,
    successfulFeeds: scoredFeeds.map((feed) => ({
      merchant: feed.merchant,
      products: feed.products.length,
      publishable: feed.products.filter((product) => product.publishable).length,
    })),
    errors,
    partnerCount: partnerPrograms.length,
    priceHistory: databaseChecked ? 'database' : 'unavailable',
    candidates: selectIngestionCandidates(scored, tracked ?? new Set()),
  }
}

function compareDeals(a: ScoredProduct, b: ScoredProduct) {
  const scoreDiff = b.score.score - a.score.score
  if (scoreDiff) return scoreDiff
  return referenceDiscount(b) - referenceDiscount(a) || a.name.localeCompare(b.name, 'nb')
}
