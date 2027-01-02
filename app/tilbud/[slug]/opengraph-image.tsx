import { topicBySlug } from '../../../src/lib/landings'
import { ogContentType, ogSize, renderOgImage } from '../../../src/lib/og-card'

export const alt = 'Tilbud på DealRadar'
export const size = ogSize
export const contentType = ogContentType

export default async function TopicOg({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const landing = topicBySlug(slug)
  return renderOgImage(landing?.h1 ?? 'Tilbud', 'Søk i publiserte deals på DealRadar')
}
