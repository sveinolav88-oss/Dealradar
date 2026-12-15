import type { MetadataRoute } from 'next';
import { getAllPartnerDeals } from '../src/lib/all-partner-deals';
import { buildSitemap } from '../src/lib/seo';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  try {
    const result = await getAllPartnerDeals();
    return buildSitemap(now, result.catalog);
  } catch {
    return buildSitemap(now, []);
  }
}
