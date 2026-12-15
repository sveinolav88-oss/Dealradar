import { externalProductId, referenceDiscount, selectIngestionCandidates } from './ingestion'
import { loadPriceHistory, loadTrackedExternalIds } from './price-history'
import { activePartnerPrograms, loadPartnerFeed } from './partners/registry'
import { selectDiverseDeals } from './ranking'
import { scorePartnerProduct } from './score-product'
import { groupVariants } from './variants'

const CACHE_TTL_MS = 15 * 60 * 1000

type LoadedProduct = Awaited<ReturnType<typeof loadPartnerFeed>>[number]
type ScoredProduct = ReturnType<typeof scorePartnerProduct<LoadedProduct>>

export type PartnerCatalog = {
  deals: Array<ScoredProduct & { variantCount: number }>
  catalog: Array<ScoredProduct & { variantCount: number }>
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
  const programs = activePartnerPrograms()
  const results = await Promise.allSettled(programs.map((program) => loadPartnerFeed(program, { fresh: options?.fresh })))
  const collected: { merchant: string; products: LoadedProduct[] }[] = []
  const errors: { merchant: string; error: string }[] = []

  results.forEach((result, index) => {
    const merchant = programs[index].merchant
    if (result.status === 'fulfilled') collected.push({ merchant, products: result.value })
    else errors.push({ merchant, error: result.reason instanceof Error ? result.reason.message : 'Ukjent feed-feil' })
  })

  if (errors.length > 0) {
    console.error(`DealRadar feed errors: ${errors.map((entry) => `${entry.merchant}: ${entry.error}`).join(' | ')}`)
  }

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
  const catalog = groupVariants(scored.filter((product) => product.publishable)).sort(compareDeals)

  return {
    deals: selectDiverseDeals(catalog),
    catalog,
    publishableCount: catalog.length,
    successfulFeeds: scoredFeeds.map((feed) => ({
      merchant: feed.merchant,
      products: feed.products.length,
      publishable: catalog.filter((product) => product.merchant === feed.merchant).length,
    })),
    errors,
    partnerCount: programs.length,
    priceHistory: databaseChecked ? 'database' : 'unavailable',
    candidates: selectIngestionCandidates(scored, tracked ?? new Set()),
  }
}

function compareDeals(a: ScoredProduct, b: ScoredProduct) {
  const scoreDiff = b.score.score - a.score.score
  if (scoreDiff) return scoreDiff
  return referenceDiscount(b) - referenceDiscount(a) || a.name.localeCompare(b.name, 'nb')
}
