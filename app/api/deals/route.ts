import { NextResponse } from 'next/server';
import { demoDeals, getDemoScore } from '../../../lib/demo-deals';
import { getAllPartnerDeals } from '../../../src/lib/all-partner-deals';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  const result = await getAllPartnerDeals();
  const products = result.successfulFeeds.reduce((sum, feed) => sum + feed.products, 0);

  if (result.successfulFeeds.length > 0) {
    return NextResponse.json({
      source: 'partner-ads',
      generatedAt: new Date().toISOString(),
      feeds: result.successfulFeeds.map((feed) => feed.merchant),
      feedStats: result.successfulFeeds,
      failedFeeds: result.errors,
      priceHistory: result.priceHistory,
      products,
      publishable: result.publishableCount,
      deals: result.deals,
    }, { headers: { 'Cache-Control': 's-maxage=900, stale-while-revalidate=3600' } });
  }

  const demo = demoDeals.map((deal) => ({
    ...deal,
    score: getDemoScore(deal),
    demo: true,
    publishable: false,
    reason: 'Ingen Partner-ads produktfeed kunne hentes akkurat nå',
  }));

  return NextResponse.json({
    source: 'demo-fallback',
    generatedAt: new Date().toISOString(),
    failedFeeds: result.errors,
    priceHistory: result.priceHistory,
    deals: demo,
  }, { status: 200, headers: { 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' } });
}
