import type { MetadataRoute } from 'next'
import { campaignPath, campaigns, isCampaignActive } from './campaigns'
import { CATALOG_CATEGORIES } from './categories'
import { indexableTopics, topicLandings, type MatchableDeal } from './landings'
import { SITE_URL, absoluteUrl } from './site'
import { categoryPath, merchantSlug, productPath, shopPath } from './urls'

export type SitemapDeal = MatchableDeal & {
  id: string
  merchant: string
  score: { score: number }
}

const STATIC_PATHS: { path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }[] = [
  { path: '/', changeFrequency: 'daily', priority: 1 },
  { path: '/deals', changeFrequency: 'daily', priority: 0.9 },
  { path: '/kategorier', changeFrequency: 'daily', priority: 0.7 },
  { path: '/dagens-beste-tilbud', changeFrequency: 'daily', priority: 0.9 },
  { path: '/ukens-beste', changeFrequency: 'daily', priority: 0.8 },
  { path: '/slik-fungerer-det', changeFrequency: 'monthly', priority: 0.4 },
  { path: '/butikker', changeFrequency: 'daily', priority: 0.6 },
  { path: '/om-oss', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/kontakt', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/personvern', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/informasjonskapsler', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/affiliate', changeFrequency: 'yearly', priority: 0.2 },
]

export function robotsConfig(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

export function buildSitemap(now: Date, deals: SitemapDeal[] = []): MetadataRoute.Sitemap {
  const stamp = now
  const pages: MetadataRoute.Sitemap = STATIC_PATHS.map((page) => ({
    url: absoluteUrl(page.path),
    lastModified: stamp,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))

  for (const campaign of campaigns) {
    pages.push({
      url: absoluteUrl(campaignPath(campaign)),
      lastModified: stamp,
      changeFrequency: 'daily',
      priority: isCampaignActive(campaign, now) ? 0.8 : 0.5,
    })
  }

  for (const category of CATALOG_CATEGORIES) {
    pages.push({
      url: absoluteUrl(categoryPath(category)),
      lastModified: stamp,
      changeFrequency: 'daily',
      priority: 0.6,
    })
  }

  for (const landing of indexableTopics(deals)) {
    pages.push({
      url: absoluteUrl(`/tilbud/${landing.slug}`),
      lastModified: stamp,
      changeFrequency: 'daily',
      priority: 0.8,
    })
  }

  const seenShops = new Set<string>()
  for (const deal of deals) {
    const slug = merchantSlug(deal.merchant)
    if (seenShops.has(slug)) continue
    seenShops.add(slug)
    pages.push({
      url: absoluteUrl(shopPath(deal.merchant)),
      lastModified: stamp,
      changeFrequency: 'daily',
      priority: 0.5,
    })
  }

  for (const deal of deals) {
    pages.push({
      url: absoluteUrl(productPath(deal)),
      lastModified: stamp,
      changeFrequency: 'daily',
      priority: deal.score.score >= 90 ? 0.8 : 0.6,
    })
  }

  return pages
}

export function indexableUrls(deals: SitemapDeal[], now = new Date()) {
  return buildSitemap(now, deals).map((entry) => entry.url)
}

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'DealRadar',
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
  }
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'DealRadar',
    url: SITE_URL,
    inLanguage: 'nb-NO',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/deals?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function itemListJsonLd(name: string, deals: { name: string; id: string; merchant: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: deals.length,
    itemListElement: deals.slice(0, 30).map((deal, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: deal.name,
      url: absoluteUrl(productPath(deal)),
    })),
  }
}

export function collectionPageJsonLd(name: string, description: string, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: absoluteUrl(path),
    inLanguage: 'nb-NO',
    isPartOf: { '@type': 'WebSite', name: 'DealRadar', url: SITE_URL },
  }
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export { topicLandings }
