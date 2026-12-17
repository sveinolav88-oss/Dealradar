import { NextResponse } from 'next/server'
import { getAllPartnerDeals } from '../../../../src/lib/all-partner-deals'
import { pingIndexNow } from '../../../../src/lib/indexnow'
import { databaseConfigured, persistDealSnapshot, saveCatalogSnapshot } from '../../../../src/lib/persistence'
import { toPublishedCatalog } from '../../../../src/lib/published-catalog'
import { indexableUrls } from '../../../../src/lib/seo'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return request.headers.get('authorization') === `Bearer ${secret}`
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  if (!databaseConfigured()) {
    return NextResponse.json({ ok: false, error: 'DATABASE_URL is not configured' }, { status: 503 })
  }

  try {
    const result = await getAllPartnerDeals({
      fresh: true,
      concurrency: 8,
      retryFailed: true,
      timeoutMs: 50_000,
    })
    const snapshot = await persistDealSnapshot(result.candidates)
    const { catalog, ...catalogSnapshot } = await saveCatalogSnapshot(toPublishedCatalog(result))
    let indexNow: { ok: boolean; submitted?: number; status?: number; error?: string } = { ok: false }
    try {
      indexNow = await pingIndexNow(indexableUrls(result.catalog))
    } catch (error) {
      indexNow = { ok: false, error: error instanceof Error ? error.message : 'IndexNow failed' }
    }

    return NextResponse.json({
      ok: true,
      generatedAt: new Date().toISOString(),
      feeds: result.successfulFeeds,
      feedErrors: result.errors,
      priceHistory: result.priceHistory,
      publishable: catalog.publishableCount,
      dealsConsidered: result.candidates.length,
      catalogSnapshot,
      indexNow,
      ...snapshot,
    })
  } catch (error) {
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : 'Price ingestion failed',
    }, { status: 500 })
  }
}
