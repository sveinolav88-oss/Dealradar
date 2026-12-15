import { categoryFromSlug } from '../../../src/lib/categories'
import { ogContentType, ogSize, renderOgImage } from '../../../src/lib/og-card'

export const alt = 'DealRadar-kategori'
export const size = ogSize
export const contentType = ogContentType

export default async function CategoryOg({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const name = categoryFromSlug(slug) ?? 'Kategori'
  return renderOgImage(name, 'Tilbud i denne kategorien på DealRadar')
}
