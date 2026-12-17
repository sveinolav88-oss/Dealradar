import { writeFile } from 'node:fs/promises'
import { FEED_DOWNLOAD_CONCURRENCY, getAllPartnerDeals } from '../src/lib/all-partner-deals'
import { closePool } from '../src/lib/db'
import { saveCatalogSnapshot } from '../src/lib/persistence'
import { readStoredCatalog, toPublishedCatalog } from '../src/lib/published-catalog'

const snapshotPath = new URL('../data/catalog-snapshot.json', import.meta.url)

async function main() {
  if (process.env.SKIP_CATALOG_FETCH === '1' || process.env.GITHUB_ACTIONS === 'true') {
    console.log('Skipping partner feed download; pages will use the checked-in catalog snapshot.')
    return
  }

  // Preview and production builds start together. A second full download aborts
  // sockets on the shared feed host, and the thin result used to replace the
  // stored catalog. Preview reuses the database snapshot instead.
  if (process.env.VERCEL_ENV === 'preview') {
    const stored = await readStoredCatalog()
    if (stored) {
      await writeFile(snapshotPath, `${JSON.stringify(stored)}\n`)
      console.log(`Preview build reused the stored catalog: ${stored.publishableCount} deals from ${stored.successfulFeeds.length} feeds.`)
    } else {
      console.log('Preview build skipped the feed download and has no stored catalog yet.')
    }
    return
  }

  const started = Date.now()
  const result = await getAllPartnerDeals({
    fresh: true,
    concurrency: FEED_DOWNLOAD_CONCURRENCY,
    retryFailed: true,
    timeoutMs: 90_000,
  })
  const published = toPublishedCatalog(result)
  const stored = await saveCatalogSnapshot(published)
  const snapshot = stored.catalog
  await writeFile(snapshotPath, `${JSON.stringify(snapshot)}\n`)
  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  console.log(`Catalog snapshot: ${snapshot.publishableCount} publishable deals from ${snapshot.successfulFeeds.length}/${snapshot.partnerCount} feeds in ${seconds}s`)
  for (const error of result.errors) console.error(`Feed error ${error.merchant}: ${error.error}`)
  if (!stored.saved) console.error(`Database snapshot not updated: ${'error' in stored ? stored.error : stored.reason}`)

  if (snapshot.publishableCount === 0 && process.env.VERCEL === '1') {
    throw new Error('Catalog refresh produced no publishable deals')
  }
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(async () => {
    await closePool()
  })
