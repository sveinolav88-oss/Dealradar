const DEFAULT_HOSTS = ['partner-ads.com', 'www.partner-ads.com']

/** Click domains seen on the approved Daisycon feeds, plus Daisycon's own hosts. */
const DAISYCON_CLICK_HOSTS = ['jf79.net', 'rkn3.net', 'fr135.net', 'jdt8.net', 'glp8.net', 'daisycon.com', 'daisycon.io', 'daisycon.net', 'daisycon.nl']

const AWIN_CLICK_HOSTS = ['awin1.com', 'www.awin1.com']

export function dealUid(merchant: string, productId: string) {
  const prefix = (process.env.PARTNER_ADS_UID_PREFIX || 'dealradar').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'dealradar'
  const merchantKey = merchant
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return `${prefix}-${merchantKey}-${productId}`.slice(0, 120)
}

export function allowedAffiliateHosts() {
  const extra = (process.env.AFFILIATE_REDIRECT_HOSTS || '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)
  return [...DEFAULT_HOSTS, ...extra]
}

/** Only approved affiliate trackers may be used as outbound redirects. */
export function isAllowedAffiliateRedirect(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return false
    if (isDaisyconClick(url)) return true
    if (isAwinClick(url)) return true
    const host = url.hostname.toLowerCase()
    const allowed = allowedAffiliateHosts()
    if (!allowed.some((entry) => host === entry || host.endsWith(`.${entry}`))) return false
    if (host === 'partner-ads.com' || host.endsWith('.partner-ads.com')) {
      return url.pathname.includes('klikbanner.php')
    }
    return true
  } catch {
    return false
  }
}

function isDaisyconClick(url: URL) {
  const host = url.hostname.toLowerCase()
  if (!DAISYCON_CLICK_HOSTS.some((entry) => host === entry || host.endsWith(`.${entry}`))) return false
  if (url.pathname.replace(/\/+$/, '') !== '/c') return false
  return Boolean(url.searchParams.get('si') && url.searchParams.get('li') && url.searchParams.get('wi'))
}

function isAwinClick(url: URL) {
  const host = url.hostname.toLowerCase()
  if (!AWIN_CLICK_HOSTS.some((entry) => host === entry || host.endsWith(`.${entry}`))) return false
  const path = url.pathname.replace(/\/+$/, '').toLowerCase()
  if (path !== '/cread.php' && path !== '/pclick.php' && path !== '/awclick.php') return false
  return Boolean(
    (url.searchParams.get('awinmid') && url.searchParams.get('awinaffid'))
    || (url.searchParams.get('m') && url.searchParams.get('a')),
  )
}

export function outboundHref(input: { affiliateUrl: string; merchant: string; productId: string }) {
  const params = new URLSearchParams({
    to: input.affiliateUrl,
    merchant: input.merchant,
    product: input.productId,
  })
  return `/api/out?${params.toString()}`
}
