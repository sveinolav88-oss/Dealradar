import { campaignBySlug } from '../../src/lib/campaigns'
import { ogContentType, ogSize, renderOgImage } from '../../src/lib/og-card'

export const alt = 'Sesongtilbud på DealRadar'
export const size = ogSize
export const contentType = ogContentType

export default async function CampaignOg({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const campaign = campaignBySlug(slug)
  return renderOgImage(campaign?.ogTitle ?? 'Sesongtilbud', campaign?.ogSubtitle ?? 'Tilbud på DealRadar')
}
