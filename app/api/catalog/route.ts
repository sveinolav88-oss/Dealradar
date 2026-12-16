import { NextResponse } from 'next/server'
import { CATALOG_CATEGORIES } from '../../../src/lib/categories'
import { buildListing, CATEGORY_DIVERSE_LIMIT, HOME_DIVERSE_LIMIT } from '../../../src/lib/deal-filters'
import { parseListingQuery } from '../../../src/lib/listing-query'
import { prepareCatalog } from '../../../src/lib/present-deals'
import { getPublishedCatalog } from '../../../src/lib/published-catalog'

export const revalidate = 300

const CACHE = { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' }

/** Filtered pages of the catalog snapshot. Does not download merchant feeds. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const fast = (params.get('fast') ?? '').trim()
  const fixedCategory = (CATALOG_CATEGORIES as readonly string[]).includes(fast) ? fast : null
  const page = Number(params.get('side'))
  const catalog = prepareCatalog((await getPublishedCatalog()).catalog)
  const listing = buildListing(catalog, parseListingQuery(params), {
    fixedCategory,
    diverseLimit: fixedCategory ? CATEGORY_DIVERSE_LIMIT : HOME_DIVERSE_LIMIT,
    page: Number.isFinite(page) ? page : 1,
  })
  return NextResponse.json(listing, { headers: CACHE })
}
