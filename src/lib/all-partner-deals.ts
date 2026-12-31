import { dedupeMerchantProducts, externalProductId, referenceDiscount, selectIngestionCandidates } from './ingestion'
import { loadPriceHistory, loadTrackedExternalIds } from './price-history'
import { activePartnerPrograms, loadPartnerFeedResult } from './partners/registry'
import { readStoredCatalog } from './published-catalog'
import { selectDiverseDeals } from './ranking'
import { scorePartnerProduct } from './score-product'
import { groupVariants } from './variants'

const CACHE_TTL_MS = 15 * 60 * 1000

type LoadedProduct = Awaited<ReturnType<typeof loadPartnerFeedResult>>['products'][number]
type ScoredProduct = ReturnType<typeof scorePartnerProduct<LoadedProduct>>

export type FeedStatus = 'complete' | 'incomplete' | 'error'

export type FeedRejectionCounts = {
  outOfStock: number
  missingReferencePrice: number
  discountTooSmall: number
  other: number
}

export type FeedReport = {
  merchant: string
  status: FeedStatus
  products: number
  seen: number
  publishable: number
  rejections: FeedRejectionCounts
  error?: string
}

export type PartnerCatalog = {
  deals: Array<ScoredProduct & { variantCount: number }>
  catalog: Array<ScoredProduct & { variantCount: number }>
  publishableCount: number
  successfulFeeds: { merchant: string; products: number; publishable: number; seen?: number }[]
  errors: { merchant: string; error: string; status?: FeedStatus }[]
  feedStatus: FeedReport[]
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

export function getAllPartnerDeals(options?: { fresh?: boolean; concurrency?: number; retryFailed?: boolean; timeoutMs?: number; budgetMs?: number }) {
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

const KNOWN_LARGE_FEEDS = new Map<string, number>([
  ['Proshop.no', 200_000],
  ['Globaltools.no', 80_000],
  ['Familiebutikken', 20_000],
  ['AktivVinter.no', 20_000],
  ['Army Star NO', 16_000],
  ['Ritohobby.no', 12_000],
  ['Byhappyme.com', 7_000],
  ['HOME-TEX', 7_000],
])

export function prioritizePartnerPrograms<T extends { merchant: string }>(
  programs: T[],
  previous: Array<{ merchant: string; products?: number; seen?: number }> = [],
) {
  const size = new Map<string, number>()
  for (const feed of previous) size.set(feed.merchant, feed.seen ?? feed.products ?? 0)
  return [...programs].sort((left, right) => {
    const leftSize = size.get(left.merchant) ?? KNOWN_LARGE_FEEDS.get(left.merchant) ?? 0
    const rightSize = size.get(right.merchant) ?? KNOWN_LARGE_FEEDS.get(right.merchant) ?? 0
    return rightSize - leftSize
  })
}

async function loadAll(options?: { fresh?: boolean; concurrency?: number; retryFailed?: boolean; timeoutMs?: number; budgetMs?: number }): Promise<PartnerCatalog> {
  const previous = options?.fresh ? await readStoredCatalog().catch(() => null) : null
  const programs = prioritizePartnerPrograms(activePartnerPrograms(), previous?.feedStatus ?? previous?.successfulFeeds ?? [])
  const concurrency = options?.concurrency && options.concurrency > 0 ? options.concurrency : FEED_DOWNLOAD_CONCURRENCY
  const deadline = options?.budgetMs && options.budgetMs > 0 ? Date.now() + options.budgetMs : null
  let loaded = await mapWithConcurrency(programs, concurrency, (program) => loadProgram(program, options?.fresh, options?.timeoutMs, deadline))
  if (options?.retryFailed) {
    const failed = loaded.filter((entry) => entry.status !== 'complete')
    if (failed.length > 0 && (!deadline || Date.now() < deadline - 1_500)) {
      const retried = await mapWithConcurrency(failed, Math.min(2, failed.length), (entry) => loadProgram(entry.program, options?.fresh, options?.timeoutMs, deadline))
      const retryByKey = new Map(retried.map((entry) => [entry.program.key, entry]))
      loaded = loaded.map((entry) => {
        const retry = retryByKey.get(entry.program.key)
        return retry?.status === 'complete' ? retry : (retry ?? entry)
      })
    }
  }
  const collected: { merchant: string; products: LoadedProduct[]; seen: number }[] = []
  const errors: { merchant: string; error: string; status?: FeedStatus }[] = []
  const incompleteReports: FeedReport[] = []

  for (const entry of loaded) {
    if (entry.status === 'complete' && entry.products) {
      collected.push({ merchant: entry.merchant, products: entry.products, seen: entry.seen ?? entry.products.length })
    } else {
      const status = entry.status === 'incomplete' ? 'incomplete' : 'error'
      const error = entry.error ?? (status === 'incomplete' ? 'feed download incomplete' : 'Ukjent feed-feil')
      errors.push({ merchant: entry.merchant, error, status })
      incompleteReports.push({
        merchant: entry.merchant,
        status,
        products: entry.products?.length ?? 0,
        seen: entry.seen ?? 0,
        publishable: 0,
        rejections: emptyRejections(),
        error,
      })
    }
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
    seen: feed.seen,
    products: feed.products.map((product) => scorePartnerProduct(product, history?.get(externalProductId(product.merchant, product.id)), databaseChecked)),
  }))
  const scored = dedupeMerchantProducts(scoredFeeds.flatMap((feed) => feed.products))
  const catalog = groupVariants(scored.filter((product) => product.publishable)).sort(compareDeals)
  const successfulFeeds = scoredFeeds.map((feed) => ({
    merchant: feed.merchant,
    products: feed.products.length,
    publishable: catalog.filter((product) => product.merchant === feed.merchant).length,
    seen: feed.seen,
  }))
  const feedStatus: FeedReport[] = [
    ...scoredFeeds.map((feed) => ({
      merchant: feed.merchant,
      status: 'complete' as const,
      products: feed.products.length,
      seen: feed.seen,
      publishable: catalog.filter((product) => product.merchant === feed.merchant).length,
      rejections: rejectionCounts(feed.products),
    })),
    ...incompleteReports,
  ]

  return {
    deals: selectDiverseDeals(catalog),
    catalog,
    publishableCount: catalog.length,
    successfulFeeds,
    errors,
    feedStatus,
    partnerCount: programs.length,
    priceHistory: databaseChecked ? 'database' : 'unavailable',
    candidates: selectIngestionCandidates(scored, tracked ?? new Set()),
  }
}

type PartnerProgram = ReturnType<typeof activePartnerPrograms>[number]

async function loadProgram(program: PartnerProgram, fresh?: boolean, timeoutMs?: number, deadline?: number | null): Promise<{
  program: PartnerProgram
  merchant: string
  products?: LoadedProduct[]
  seen?: number
  status: FeedStatus
  error?: string
}> {
  const remaining = deadline ? deadline - Date.now() : null
  if (remaining != null && remaining < 1_500) {
    return { program, merchant: program.merchant, status: 'error', error: 'feed budget exhausted before download' }
  }
  const feedTimeout = timeoutMs && remaining != null ? Math.min(timeoutMs, remaining) : timeoutMs
  try {
    const loaded = await loadPartnerFeedResult(program, { fresh, timeoutMs: feedTimeout })
    if (!loaded.complete) {
      return {
        program,
        merchant: program.merchant,
        products: loaded.products,
        seen: loaded.seen,
        status: 'incomplete',
        error: loaded.incompleteReason ?? 'feed download incomplete',
      }
    }
    return { program, merchant: program.merchant, products: loaded.products, seen: loaded.seen, status: 'complete' }
  } catch (error) {
    return { program, merchant: program.merchant, status: 'error', error: feedErrorMessage(error) }
  }
}

function rejectionCounts(products: ScoredProduct[]): FeedRejectionCounts {
  const counts = emptyRejections()
  for (const product of products) {
    if (product.publishable) continue
    if (product.inStock === false) counts.outOfStock += 1
    else if (!product.referencePrice || product.referencePrice <= product.currentPrice) counts.missingReferencePrice += 1
    else if (referenceDiscount(product) < 0.25) counts.discountTooSmall += 1
    else counts.other += 1
  }
  return counts
}

function emptyRejections(): FeedRejectionCounts {
  return { outOfStock: 0, missingReferencePrice: 0, discountTooSmall: 0, other: 0 }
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
