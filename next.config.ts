import type { NextConfig } from 'next';
import { legacyCategoryRedirects } from './src/lib/urls';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
  async redirects() {
    return legacyCategoryRedirects();
  },
};

export default nextConfig;
