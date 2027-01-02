import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OfferListing } from '../../components/offer-listing'
import { listingForTopic } from '../../../src/lib/landing-listing'
import { getPublishedCatalog } from '../../../src/lib/published-catalog'
import {
  isTopicIndexable,
  relatedTopics,
  topicBySlug,
  topicFaqs,
  topicLandings,
  topicPath,
} from '../../../src/lib/landings'

export const revalidate = 300

export function generateStaticParams() {
  return topicLandings.map((landing) => ({ slug: landing.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const landing = topicBySlug(slug)
  if (!landing) return { title: 'Tilbud ikke funnet' }
  const result = await getPublishedCatalog()
  const listing = listingForTopic(result.catalog, landing)
  const path = topicPath(landing.slug)
  return {
    title: landing.title,
    description: landing.description,
    alternates: { canonical: path },
    robots: isTopicIndexable(listing.matched.length) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: landing.title, description: landing.description, url: path, locale: 'nb_NO' },
  }
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const landing = topicBySlug(slug)
  if (!landing) notFound()
  const result = await getPublishedCatalog()
  const listing = listingForTopic(result.catalog, landing)
  const path = topicPath(landing.slug)
  return (
    <OfferListing
      eyebrow="TILBUD"
      h1={landing.h1}
      intro={landing.intro}
      snapshot={listing.snapshot}
      matchedCount={listing.matched.length}
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Tilbud', path: '/deals' }, { name: landing.h1, path }]}
      deals={listing.deals}
      relatedDeals={listing.relatedDeals}
      faqs={topicFaqs(landing)}
      relatedLandings={relatedTopics(landing)}
      categoryLinks={landing.categoryLinks}
      canonicalPath={path}
      showPopularSearches
      excludeSlug={landing.slug}
      empty="Når partnerfeedene har tilbud som passer dette søket, vises de her."
    />
  )
}
