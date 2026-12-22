import { dedupeMerchantProducts, externalProductId, referenceDiscount, selectIngestionCandidates } from './ingestion'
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

export function getAllPartnerDeals(options?: { fresh?: boolean; concurrency?: number; retryFailed?: boolean; timeoutMs?: number }) {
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

/** Downloads this many feeds at once. Forty-three at once gets the socket aborted. */
export const FEED_DOWNLOAD_CONCURRENCY = 4

async function loadAll(options?: { fresh?: boolean; concurrency?: number; retryFailed?: boolean; timeoutMs?: number }): Promise<PartnerCatalog> {
  const programs = activePartnerPrograms()
  const concurrency = options?.concurrency && options.concurrency > 0 ? options.concurrency : 8
  let loaded = await mapWithConcurrency(programs, concurrency, (program) => loadProgram(program, options?.fresh, options?.timeoutMs))
  if (options?.retryFailed) {
    const failed = loaded.filter((entry) => entry.error)
    if (failed.length > 0) {
      const retried = await mapWithConcurrency(failed, Math.min(2, failed.length), (entry) => loadProgram(entry.program, options?.fresh, options?.timeoutMs))
      const retryByKey = new Map(retried.map((entry) => [entry.program.key, entry]))
      loaded = loaded.map((entry) => retryByKey.get(entry.program.key) ?? entry)
    }
  }
  const collected: { merchant: string; products: LoadedProduct[] }[] = []
  const errors: { merchant: string; error: string }[] = []

  for (const entry of loaded) {
    if (entry.products) collected.push({ merchant: entry.merchant, products: entry.products })
    else errors.push({ merchant: entry.merchant, error: entry.error ?? 'Ukjent feed-feil' })
  }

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
  const scored = dedupeMerchantProducts(scoredFeeds.flatMap((feed) => feed.products))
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

type PartnerProgram = ReturnType<typeof activePartnerPrograms>[number]

async function loadProgram(program: PartnerProgram, fresh?: boolean, timeoutMs?: number): Promise<{
  program: PartnerProgram
  merchant: string
  products?: LoadedProduct[]
  error?: string
}> {
  try {
    return { program, merchant: program.merchant, products: await loadPartnerFeed(program, { fresh, timeoutMs }) }
  } catch (error) {
    return { program, merchant: program.merchant, error: feedErrorMessage(error) }
  }
}

function feedErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : 'Ukjent feed-feil'
  if (message === 'aborted' || message === 'The operation was aborted.') {
    return 'connection aborted while downloading the feed'
  }
  return message
}

export async function runWithConcurrency<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length)
  let cursor = 0
  const workers = Array.from({ length: Math.min(Math.max(limit, 1), items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await task(items[index])
    }
  })
  await Promise.all(workers)
  return results
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>) {
  return runWithConcurrency(items, limit, task)
}

function compareDeals(a: ScoredProduct, b: ScoredProduct) {
  const scoreDiff = b.score.score - a.score.score
  if (scoreDiff) return scoreDiff
  return referenceDiscount(b) - referenceDiscount(a) || a.name.localeCompare(b.name, 'nb')
}
