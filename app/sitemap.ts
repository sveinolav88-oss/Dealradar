import type { MetadataRoute } from 'next';
import { getPublishedCatalog } from '../src/lib/published-catalog';
import { buildSitemap } from '../src/lib/seo';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  try {
    const result = await getPublishedCatalog();
    const stamp = Number.isFinite(Date.parse(result.generatedAt)) ? new Date(result.generatedAt) : now;
    return buildSitemap(stamp, result.catalog);
  } catch {
    return buildSitemap(now, []);
  }
}
