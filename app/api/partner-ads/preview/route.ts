import { NextResponse } from 'next/server'
import { isAdminAuthorized, unauthorizedResponse } from '../../../../src/lib/admin-auth'
import { getPartnerProgram, loadPartnerFeed, partnerPrograms } from '../../../../src/lib/partners/registry'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(request: Request) {
  if (!isAdminAuthorized(request.headers.get('authorization'))) return unauthorizedResponse()

  const key = new URL(request.url).searchParams.get('partner')
  const programs = key ? partnerPrograms.filter((program) => program.key === key) : partnerPrograms
  if (key && !getPartnerProgram(key)) {
    return NextResponse.json({ ok: false, error: `Unknown partner "${key}". Use one of: ${partnerPrograms.map((program) => program.key).join(', ')}` }, { status: 404 })
  }

  const results = await Promise.allSettled(programs.map(async (program) => {
    const products = await loadPartnerFeed(program, { fresh: true })
    return {
      key: program.key,
      merchant: program.merchant,
      feedId: program.feedId,
      products: products.length,
      withShopUrl: products.filter((product) => product.productUrl).length,
      withAffiliateUrl: products.filter((product) => product.affiliateUrl).length,
      sample: products.slice(0, 3).map((product) => ({
        id: product.id,
        name: product.name,
        category: product.category,
        currentPrice: product.currentPrice,
        referencePrice: product.referencePrice,
        inStock: product.inStock,
        productUrl: product.productUrl,
        affiliateUrl: product.affiliateUrl,
      })),
    }
  }))

  const feeds = results.map((result, index) => {
    if (result.status === 'fulfilled') return { ok: true, ...result.value }
    return {
      ok: false,
      key: programs[index].key,
      merchant: programs[index].merchant,
      feedId: programs[index].feedId,
      error: result.reason instanceof Error ? result.reason.message : 'Unable to read feed',
    }
  })

  return NextResponse.json({
    ok: feeds.some((feed) => feed.ok),
    partner: key,
    feeds,
  })
}
