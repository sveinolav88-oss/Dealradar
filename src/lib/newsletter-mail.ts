import { createHash, randomBytes } from 'node:crypto'
import { outboundHref } from './outbound'
import { absoluteUrl } from './site'
import { productPath } from './urls'

export const DIGEST_DEAL_LIMIT = 10
export const DIGEST_BATCH_SIZE = 50
export const PREVIEW_UNSUBSCRIBE_TOKEN = 'forhandsvisning-ikke-en-ekte-lenke'

const money = new Intl.NumberFormat('nb-NO', { style: 'currency', currency: 'NOK', maximumFractionDigits: 0 })
const osloDay = new Intl.DateTimeFormat('nb-NO', { timeZone: 'Europe/Oslo', day: 'numeric', month: 'long' })

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,200}$/

export type DigestDealInput = {
  id: string
  name: string
  merchant: string
  imageUrl?: string
  currentPrice: number
  referencePrice?: number | null
  affiliateUrl?: string | null
}

export type DigestDeal = {
  id: string
  name: string
  merchant: string
  imageUrl?: string
  currentPrice: number
  referencePrice?: number | null
  affiliateUrl: string
  discount: number
  shopUrl: string
  dealUrl: string
}

export function normalizeEmail(value: string) {
  const email = value.trim().toLowerCase()
  if (email.length < 3 || email.length > 254) return null
  if (email.includes('..') || !EMAIL_PATTERN.test(email)) return null
  return email
}

export function newNewsletterToken() {
  return randomBytes(32).toString('base64url')
}

export function isNewsletterToken(value: string) {
  return TOKEN_PATTERN.test(value)
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function formatNok(amount: number) {
  return money.format(amount)
}

/** Keep the snapshot order. Ranking stays in the catalog, not here. */
export function selectDigestDeals<T extends DigestDealInput>(ranked: T[], limit = DIGEST_DEAL_LIMIT): DigestDeal[] {
  const picked: DigestDeal[] = []
  for (const deal of ranked) {
    if (picked.length >= limit) break
    if (!deal.id || !deal.name || !deal.merchant) continue
    if (!deal.affiliateUrl || !safeHttps(deal.affiliateUrl)) continue
    if (!Number.isFinite(deal.currentPrice) || deal.currentPrice <= 0) continue
    const discount = deal.referencePrice && deal.referencePrice > deal.currentPrice
      ? Math.round((1 - deal.currentPrice / deal.referencePrice) * 100)
      : 0
    picked.push({
      id: deal.id,
      name: deal.name,
      merchant: deal.merchant,
      imageUrl: deal.imageUrl && safeHttps(deal.imageUrl) ? deal.imageUrl : undefined,
      currentPrice: deal.currentPrice,
      referencePrice: deal.referencePrice,
      affiliateUrl: deal.affiliateUrl,
      discount,
      shopUrl: absoluteUrl(outboundHref({
        affiliateUrl: deal.affiliateUrl,
        merchant: deal.merchant,
        productId: deal.id,
      })),
      dealUrl: absoluteUrl(productPath(deal)),
    })
  }
  return picked
}

export function osloDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Oslo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const year = Number(parts.find((part) => part.type === 'year')?.value)
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  const day = Number(parts.find((part) => part.type === 'day')?.value)
  return { year, month, day }
}

/** ISO week of the Europe/Oslo calendar date, so a Thursday send has one key. */
export function digestIssueKey(date = new Date()) {
  const { year, month, day } = osloDate(date)
  const utc = new Date(Date.UTC(year, month - 1, day))
  const weekday = utc.getUTCDay() || 7
  utc.setUTCDate(utc.getUTCDate() + 4 - weekday)
  const isoYear = utc.getUTCFullYear()
  const yearStart = new Date(Date.UTC(isoYear, 0, 1))
  const week = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
  return `${isoYear}-W${String(week).padStart(2, '0')}`
}

export function digestSubject(date = new Date()) {
  return `Ukens beste deals, ${osloDay.format(date)}`
}

export function confirmUrl(token: string) {
  return absoluteUrl(`/nyhetsbrev/bekreft?${new URLSearchParams({ token })}`)
}

export function unsubscribeUrl(token: string) {
  return absoluteUrl(`/nyhetsbrev/avmeld?${new URLSearchParams({ token })}`)
}

export function unsubscribeHeaders(token: string): Record<string, string> {
  return {
    'List-Unsubscribe': `<${unsubscribeUrl(token)}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}

export function idempotencyKey(prefix: string, parts: string[]) {
  const hash = createHash('sha256').update([...parts].sort().join('\n')).digest('hex').slice(0, 32)
  return `${prefix}-${hash}`.slice(0, 256)
}

export function chunkItems<T>(items: T[], size: number) {
  const chunks: T[][] = []
  const step = Math.max(1, size)
  for (let index = 0; index < items.length; index += step) chunks.push(items.slice(index, index + step))
  return chunks
}

export function renderConfirmEmail(token: string) {
  const confirm = confirmUrl(token)
  const unsubscribe = unsubscribeUrl(token)
  const subject = 'Bekreft at du vil ha Ukens beste deals'
  const text = [
    'Bekreft e-posten din',
    '',
    'Du ba om Ukens beste deals fra DealRadar. Trykk på lenken for å bekrefte:',
    confirm,
    '',
    'Du blir ikke med før du har bekreftet. Vil du ikke ha e-posten likevel, kan du se bort fra denne meldingen.',
    '',
    `Meld deg av: ${unsubscribe}`,
    'Personvern: https://www.dealradar.no/personvern',
  ].join('\n')
  const html = renderDocument(subject, `
    <p style="margin:0 0 8px;font-size:14px;font-weight:700;letter-spacing:.04em;color:#0a7d62;">DEALRADAR</p>
    <h1 style="margin:0 0 16px;font-size:32px;line-height:1.2;color:#102019;">Bekreft e-posten din</h1>
    <p style="margin:0 0 24px;font-size:18px;line-height:1.5;color:#24312c;">Du ba om Ukens beste deals. Trykk på knappen for å bekrefte. Du blir ikke med før du har gjort det.</p>
    <p style="margin:0 0 24px;"><a href="${escapeHtml(confirm)}" style="display:inline-block;background:#04382c;color:#ffffff;text-decoration:none;font-size:18px;font-weight:700;padding:16px 22px;border-radius:12px;">Bekreft e-posten</a></p>
    <p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:#3d4f48;">Vil du ikke ha e-posten likevel, kan du se bort fra denne meldingen.</p>
    <p style="margin:0;font-size:16px;line-height:1.5;"><a href="${escapeHtml(unsubscribe)}" style="color:#0a7d62;">Meld meg av</a></p>
  `)
  return { subject, html, text, headers: unsubscribeHeaders(token) }
}

export function renderDigest(deals: DigestDeal[], unsubscribeToken: string, date = new Date()) {
  const subject = digestSubject(date)
  const unsubscribe = unsubscribeUrl(unsubscribeToken)
  const cards = deals.map(renderDealCard).join('')
  const textLines = [
    subject,
    '',
    'Her er de sterkeste dealene i katalogen nå. Knappen til butikken er en annonselenke.',
    '',
    ...deals.flatMap((deal) => [
      `Annonse: ${deal.name}`,
      `${deal.merchant} · ${formatNok(deal.currentPrice)}${deal.discount > 0 ? ` · ${deal.discount} % under oppgitt førpris` : ''}`,
      `Til butikken (annonselenke): ${deal.shopUrl}`,
      `Se dealen på DealRadar: ${deal.dealUrl}`,
      '',
    ]),
    `Meld deg av: ${unsubscribe}`,
    'Personvern: https://www.dealradar.no/personvern',
  ]
  const inner = `
    <p style="margin:0 0 8px;font-size:14px;font-weight:700;letter-spacing:.04em;color:#0a7d62;">DEALRADAR</p>
    <h1 style="margin:0 0 12px;font-size:32px;line-height:1.2;color:#102019;">Ukens beste deals</h1>
    <p style="margin:0 0 24px;font-size:18px;line-height:1.5;color:#24312c;">Her er de sterkeste dealene i katalogen nå. Knappen til butikken er en annonselenke. Det koster ikke ekstra for deg.</p>
    ${cards || '<p style="font-size:18px;color:#24312c;">Ingen deals å vise akkurat nå.</p>'}
    <p style="margin:28px 0 0;font-size:18px;line-height:1.5;color:#24312c;">Du får denne e-posten fordi du ba om Ukens beste deals og bekreftet adressen.</p>
    <p style="margin:12px 0 0;font-size:18px;line-height:1.5;"><a href="${escapeHtml(unsubscribe)}" style="color:#0a7d62;font-weight:700;">Meld meg av</a></p>
    <p style="margin:8px 0 0;font-size:16px;line-height:1.5;"><a href="https://www.dealradar.no/personvern" style="color:#0a7d62;">Personvern</a> · <a href="https://www.dealradar.no" style="color:#0a7d62;">dealradar.no</a></p>
  `
  return {
    subject,
    html: renderDocument(subject, inner),
    text: textLines.join('\n'),
    inner,
    headers: unsubscribeHeaders(unsubscribeToken),
  }
}

function renderDealCard(deal: DigestDeal) {
  const name = escapeHtml(deal.name)
  const merchant = escapeHtml(deal.merchant)
  const price = escapeHtml(formatNok(deal.currentPrice))
  const discount = deal.discount > 0
    ? `<p style="margin:0 0 12px;font-size:18px;line-height:1.4;color:#0a7d62;font-weight:700;">${deal.discount} % under oppgitt førpris</p>`
    : ''
  const image = deal.imageUrl
    ? `<img src="${escapeHtml(deal.imageUrl)}" alt="${name}" width="520" style="display:block;width:100%;max-width:520px;height:auto;border-radius:12px;margin:0 0 14px;background:#f4f7fb;" />`
    : ''
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#f7fbf9;border:1px solid #d5ebe3;border-radius:16px;">
      <tr><td style="padding:18px;">
        <p style="margin:0 0 10px;font-size:13px;font-weight:700;letter-spacing:.06em;color:#0a7d62;">ANNONSE</p>
        ${image}
        <p style="margin:0 0 4px;font-size:16px;color:#3d4f48;">${merchant}</p>
        <p style="margin:0 0 8px;font-size:22px;line-height:1.3;font-weight:700;color:#102019;">${name}</p>
        <p style="margin:0 0 8px;font-size:28px;line-height:1.2;font-weight:700;color:#102019;">${price}</p>
        ${discount}
        <p style="margin:0 0 10px;"><a href="${escapeHtml(deal.shopUrl)}" style="display:inline-block;background:#04382c;color:#ffffff;text-decoration:none;font-size:18px;font-weight:700;padding:14px 18px;border-radius:12px;">Til butikken · Annonselenke</a></p>
        <p style="margin:0;font-size:16px;line-height:1.4;"><a href="${escapeHtml(deal.dealUrl)}" style="color:#0a7d62;">Se dealen på DealRadar</a></p>
      </td></tr>
    </table>
  `
}

function renderDocument(title: string, inner: string) {
  return `<!DOCTYPE html>
<html lang="nb">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#eef6f3;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef6f3;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;">
        <tr><td style="padding:28px 22px;font-family:Arial,Helvetica,sans-serif;">${inner}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function safeHttps(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}
