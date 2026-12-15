import type { MetadataRoute } from 'next';
import { robotsConfig } from '../src/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return robotsConfig();
}
