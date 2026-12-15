import type { MetadataRoute } from 'next';
import { getAllPartnerDeals } from '../src/lib/all-partner-deals';
import { categoryPath, productPath } from '../src/lib/urls';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = 'https://dealradar.no';
  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/deals`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/kategorier`, changeFrequency: 'daily', priority: 0.6 },
    { url: `${base}/personvern`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${base}/affiliate`, changeFrequency: 'yearly', priority: 0.2 },
  ];

  try {
    const result = await getAllPartnerDeals();
    const liveDeals = result.deals.map((deal) => ({
      url: `${base}${productPath(deal)}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: deal.score.score >= 90 ? 0.9 : 0.7,
    }));
    const categories = [...new Set(result.deals.map((deal) => deal.category))].map((category) => ({
      url: `${base}${categoryPath(category)}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.5,
    }));
    return [...staticPages, ...categories, ...liveDeals];
  } catch {
    return staticPages;
  }
}
