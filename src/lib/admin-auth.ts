import { NextResponse } from 'next/server'

export function isAdminAuthorized(authorization: string | null) {
  const password = process.env.ADMIN_PASSWORD || ''
  const user = process.env.ADMIN_USER || 'admin'
  if (!password || !authorization?.startsWith('Basic ')) return false

  let decoded = ''
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(authorization.slice(6)), (char) => char.charCodeAt(0)))
  } catch {
    return false
  }

  const separator = decoded.indexOf(':')
  if (separator < 0) return false
  return safeEqual(decoded.slice(0, separator), user) && safeEqual(decoded.slice(separator + 1), password)
}

export function unauthorizedResponse() {
  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="DealRadar", charset="UTF-8"' },
  })
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let mismatch = 0
  for (let index = 0; index < a.length; index += 1) mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return mismatch === 0
}
