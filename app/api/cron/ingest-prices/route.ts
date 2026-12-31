import { NextResponse } from 'next/server'
import { ingestPricesForCron } from '../../../../src/lib/cron-ingest'
import { pingIndexNow } from '../../../../src/lib/indexnow'
import { databaseConfigured } from '../../../../src/lib/persistence'
import { indexableUrls } from '../../../../src/lib/seo'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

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
    const ingested = await ingestPricesForCron()
    let indexNow: { ok: boolean; submitted?: number; status?: number; error?: string } = { ok: false }
    try {
      indexNow = await pingIndexNow(indexableUrls(ingested.result.catalog))
    } catch (error) {
      indexNow = { ok: false, error: error instanceof Error ? error.message : 'IndexNow failed' }
    }

    return NextResponse.json({
      ok: true,
      generatedAt: new Date().toISOString(),
      feeds: ingested.result.successfulFeeds,
      feedStatus: ingested.result.feedStatus,
      feedErrors: ingested.result.errors,
      priceHistory: ingested.result.priceHistory,
      publishable: ingested.catalog.publishableCount,
      dealsConsidered: ingested.result.candidates.length,
      catalogSnapshot: ingested.catalogSnapshot,
      indexNow,
      feedFetchMs: ingested.feedFetchMs,
      snapshotSaveMs: ingested.snapshotSaveMs,
      pricePersistenceMs: ingested.pricePersistenceMs,
      dealsPersisted: ingested.dealsPersisted,
      ...ingested.priceHistory,
    })
  } catch (error) {
    return NextResponse.json({
      ok: false,
      error: error instanceof Error ? error.message : 'Price ingestion failed',
    }, { status: 500 })
  }
}
