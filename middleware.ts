import { NextResponse, type NextRequest } from 'next/server'
import { isAdminAuthorized, unauthorizedResponse } from './src/lib/admin-auth'

export function middleware(request: NextRequest) {
  if (isAdminAuthorized(request.headers.get('authorization'))) return NextResponse.next()
  return unauthorizedResponse()
}

export const config = {
  matcher: ['/admin/:path*', '/api/partner-ads/preview'],
}
