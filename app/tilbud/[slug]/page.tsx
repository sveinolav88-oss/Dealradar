import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { OfferListing } from '../../components/offer-listing'
import { getAllPartnerDeals } from '../../../src/lib/all-partner-deals'
import { MIN_INDEXABLE_DEALS, dealsForTopic, topicLandings } from '../../../src/lib/landings'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const landing = topicLandings.find((item) => item.slug === slug)
  if (!landing) return { title: 'Tilbud ikke funnet' }
  const result = await getAllPartnerDeals()
  const count = dealsForTopic(result.catalog, landing).length
  return {
    title: landing.title,
    description: landing.description,
    alternates: { canonical: `/tilbud/${landing.slug}` },
    robots: count >= MIN_INDEXABLE_DEALS ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { title: landing.title, description: landing.description, url: `/tilbud/${landing.slug}`, locale: 'nb_NO' },
  }
}

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const landing = topicLandings.find((item) => item.slug === slug)
  if (!landing) notFound()
  const result = await getAllPartnerDeals()
  const deals = dealsForTopic(result.catalog, landing).slice(0, 48)
  return (
    <OfferListing
      eyebrow="TILBUD"
      h1={landing.h1}
      intro={landing.intro}
      crumbs={[{ name: 'DealRadar', path: '/' }, { name: 'Tilbud', path: '/deals' }, { name: landing.h1, path: `/tilbud/${landing.slug}` }]}
      deals={deals}
    />
  )
}
