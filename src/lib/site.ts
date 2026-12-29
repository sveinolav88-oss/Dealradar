export const SITE_URL = 'https://www.dealradar.no'

/** Visible on every page so Tradedoubler can verify site ownership. */
export const TRADEDOUBLER_SITE_ID = '3517258'

export function absoluteUrl(path = '/') {
  if (path.startsWith('http')) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
