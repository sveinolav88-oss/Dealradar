import { CATALOG_CATEGORIES } from './categories'
import { buildListing, type ListingCard } from './deal-filters'
import { prepareCatalog } from './present-deals'
import type { CatalogDeal } from './published-catalog'
import { categoryPath, categorySlug } from './urls'

/** Curated landing length. Diversity rules match the homepage; the limit is larger. */
export const CAMPAIGN_LIST_LIMIT = 24
export const CAMPAIGN_CATEGORY_LIMIT = 4
const MIN_CATEGORY_SECTION = 3

export type CampaignSection = {
  category: string
  href: string
  anchor: string
  deals: ListingCard[]
}

/**
 * Strongest current deals for a seasonal page.
 * `prepareCatalog` ranks by Deal Score, then discount. `buildListing` then
 * applies the same merchant diversity as the homepage. This does not change
 * ranking or the filter functions themselves.
 */
export function campaignDeals(catalog: CatalogDeal[]) {
  const prepared = prepareCatalog(catalog)
  const listing = buildListing(prepared, undefined, { diverseLimit: CAMPAIGN_LIST_LIMIT })
  const sections: CampaignSection[] = []

  for (const category of CATALOG_CATEGORIES) {
    const section = buildListing(prepared, undefined, {
      fixedCategory: category,
      diverseLimit: CAMPAIGN_CATEGORY_LIMIT,
    })
    if (section.deals.length < MIN_CATEGORY_SECTION) continue
    sections.push({
      category,
      href: categoryPath(category),
      anchor: categorySlug(category),
      deals: section.deals,
    })
  }

  return { listing, sections }
}
