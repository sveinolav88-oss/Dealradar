import { writeFile } from 'node:fs/promises'
import { getAllPartnerDeals } from '../src/lib/all-partner-deals'
import { closePool } from '../src/lib/db'
import { saveCatalogSnapshot } from '../src/lib/persistence'
import { toPublishedCatalog } from '../src/lib/published-catalog'

const snapshotPath = new URL('../data/catalog-snapshot.json', import.meta.url)

async function main() {
  if (process.env.SKIP_CATALOG_FETCH === '1' || process.env.GITHUB_ACTIONS === 'true') {
    console.log('Skipping partner feed download; pages will use the checked-in catalog snapshot.')
    return
  }

  const started = Date.now()
  const result = await getAllPartnerDeals({ fresh: true })
  const published = toPublishedCatalog(result)
  await writeFile(snapshotPath, `${JSON.stringify(published)}\n`)
  const stored = await saveCatalogSnapshot(published)
  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  console.log(`Catalog snapshot: ${published.publishableCount} publishable deals from ${published.successfulFeeds.length}/${published.partnerCount} feeds in ${seconds}s`)
  for (const error of published.errors) console.error(`Feed error ${error.merchant}: ${error.error}`)
  if (!stored.saved) console.error(`Database snapshot not updated: ${stored.error}`)

  if (published.publishableCount === 0 && process.env.VERCEL === '1') {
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
