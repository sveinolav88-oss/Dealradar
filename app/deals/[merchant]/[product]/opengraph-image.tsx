import { getPublishedCatalog } from '../../../../src/lib/published-catalog'
import { ogContentType, ogSize, renderOgImage } from '../../../../src/lib/og-card'
import { findPublishedDeal } from '../../../../src/lib/urls'

export const alt = 'DealRadar-tilbud'
export const size = ogSize
export const contentType = ogContentType
export const runtime = 'nodejs'

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })

export default async function DealOg({ params }: { params: Promise<{ merchant: string; product: string }> }) {
  const { merchant, product } = await params
  try {
    const result = await getPublishedCatalog()
    const deal = findPublishedDeal(result.catalog, { merchant, product })
    if (deal) {
      return renderOgImage(deal.name.slice(0, 80), `${money.format(deal.currentPrice)} hos ${deal.merchant}`)
    }
  } catch {
    // Fall through to a generic card if the feeds are unavailable.
  }
  const label = product.split('--')[0]?.replace(/-/g, ' ') || 'Tilbud'
  return renderOgImage(label, 'DealRadar')
}
