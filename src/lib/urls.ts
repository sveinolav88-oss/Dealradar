export type DealRef = {
  id: string
  name: string
  merchant: string
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

export function merchantSlug(merchant: string) {
  return slugify(merchant) || 'butikk'
}

export function categorySlug(category: string) {
  return slugify(category) || 'annet'
}

export function productPath(deal: DealRef) {
  const name = slugify(deal.name) || 'produkt'
  return `/deals/${merchantSlug(deal.merchant)}/${name}--${encodeURIComponent(deal.id)}`
}

export function categoryPath(category: string) {
  return `/kategorier/${categorySlug(category)}`
}

export function shopPath(merchant: string) {
  return `/butikker/${merchantSlug(merchant)}`
}

/** Old category slugs from before æ/ø/å were transliterated. Permanent redirects keep them alive. */
export function legacyCategoryRedirects() {
  return [
    { source: '/kategorier/kl-r-og-sko', destination: categoryPath('Klær og sko'), permanent: true as const },
    { source: '/kategorier/skj-nnhet-og-personlig-pleie', destination: categoryPath('Skjønnhet og personlig pleie'), permanent: true as const },
  ]
}

export function parseProductSegment(segment: string) {
  const separator = segment.indexOf('--')
  if (separator <= 0) return null
  const id = segment.slice(separator + 2)
  try {
    return { slug: segment.slice(0, separator), id: decodeURIComponent(id) }
  } catch {
    return { slug: segment.slice(0, separator), id }
  }
}

export function findPublishedDeal<T extends DealRef>(
  deals: T[],
  input: { merchant?: string; product?: string; id?: string; legacySlug?: string },
) {
  const parsed = input.product ? parseProductSegment(input.product) : null
  const id = parsed?.id || input.id
  if (id) {
    const matches = deals.filter((deal) => deal.id === id)
    const byMerchant = input.merchant ? matches.find((deal) => merchantSlug(deal.merchant) === input.merchant) : undefined
    if (byMerchant) return byMerchant
    const byLegacyName = input.legacySlug ? matches.find((deal) => slugify(deal.name) === input.legacySlug) : undefined
    if (byLegacyName) return byLegacyName
    if (matches.length === 1) return matches[0]
  }
  if (input.legacySlug) {
    const named = deals.filter((deal) => slugify(deal.name) === input.legacySlug)
    if (named.length === 1) return named[0]
  }
  return null
}
