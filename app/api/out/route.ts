import { NextResponse } from 'next/server'
import { recordClick } from '../../../src/lib/clicks'
import { isAllowedAffiliateRedirect } from '../../../src/lib/outbound'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const destination = url.searchParams.get('to')
  if (!destination || !isAllowedAffiliateRedirect(destination)) {
    return NextResponse.json({ error: 'Ugyldig affiliate-lenke' }, { status: 400 })
  }

  const target = new URL(destination)
  await recordClick({
    uid: target.searchParams.get('uid'),
    merchant: url.searchParams.get('merchant'),
    productId: url.searchParams.get('product'),
    affiliateUrl: target.toString(),
    referrer: request.headers.get('referer'),
  })

  return NextResponse.redirect(target, 302)
}
