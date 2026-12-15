import type { FeedProduct } from '../feed-adapter'
import { dealUid } from '../outbound'
import { buildPartnerAdsAffiliateUrl, fetchPartnerAdsFeed } from '../partner-ads'

export type PartnerProgram = {
  key: string
  merchant: string
  programId: string
  partnerId: string
  bannerId: string
  feedId: string
  feedUrl: string
  affiliateTemplate: string
  commissionPercent: number
  cookieDays?: number
  discountCode?: string
  approved: boolean
  /** Set false to keep the program in the registry without fetching it. */
  enabled?: boolean
}

export const partnerPrograms: PartnerProgram[] = [
  {
    key: 'solarcamp',
    merchant: 'SolarCamp.no',
    programId: '12781',
    partnerId: '57447',
    bannerId: '118050',
    feedId: '246',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=118046&feedid=246',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=118050&htmlurl=PRODUKTLINK',
    commissionPercent: 10,
    approved: true,
  },
  {
    key: 'ritohobby',
    merchant: 'Ritohobby.no',
    programId: '5588',
    partnerId: '57447',
    bannerId: '50621',
    feedId: '2',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=50620&feedid=2',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=50621&htmlurl=PRODUKTLINK',
    commissionPercent: 7,
    cookieDays: 21,
    approved: true,
  },
  {
    key: 'bymoller',
    merchant: 'ByMoller NO',
    programId: '12717',
    partnerId: '57447',
    bannerId: '117688',
    feedId: '245',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=117670&feedid=245',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=117688&htmlurl=PRODUKTLINK',
    commissionPercent: 17.5,
    cookieDays: 40,
    discountCode: 'BM10BTGA',
    approved: true,
    // Left the Partner-ads program. A non-empty BYMOLLER_FEED_URL turns it back on.
    enabled: false,
  },
  {
    key: 'aktivvinter',
    merchant: 'AktivVinter.no',
    programId: '8158',
    partnerId: '57447',
    bannerId: '78802',
    feedId: '52',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=78801&feedid=52',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=78802&htmlurl=PRODUKTLINK',
    commissionPercent: 8,
    cookieDays: 30,
    approved: true,
  },
  {
    key: 'dogsome',
    merchant: 'Dogsome.no',
    programId: '10742',
    partnerId: '57447',
    bannerId: '105659',
    feedId: '178',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=105557&feedid=178',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=105659&htmlurl=PRODUKTLINK',
    commissionPercent: 8,
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'byhappyme',
    merchant: 'Byhappyme.com',
    programId: '7287',
    partnerId: '57447',
    bannerId: '69200',
    feedId: '43',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=69197&feedid=43',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=69200&htmlurl=PRODUKTLINK',
    commissionPercent: 10,
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'utefugl',
    merchant: 'Utefugl.no',
    programId: '12417',
    partnerId: '57447',
    bannerId: '115896',
    feedId: '240',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=115876&feedid=240',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=115896&htmlurl=PRODUKTLINK',
    commissionPercent: 8,
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'kulesokker',
    merchant: 'Kule Sokker',
    programId: '8619',
    partnerId: '57447',
    bannerId: '84602',
    feedId: '77',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=84601&feedid=77',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=84602&htmlurl=PRODUKTLINK',
    commissionPercent: 10,
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'satana',
    merchant: 'Satana.no',
    programId: '10357',
    partnerId: '57447',
    bannerId: '101685',
    feedId: '164',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=101682&feedid=164',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=101685&htmlurl=PRODUKTLINK',
    commissionPercent: 15,
    cookieDays: 7,
    approved: true,
  },
]

const feedOverrides: Record<string, string | undefined> = {
  solarcamp: process.env.PARTNER_ADS_FEED_URL,
  ritohobby: process.env.RITO_HOBBY_FEED_URL,
  bymoller: process.env.BYMOLLER_FEED_URL,
  aktivvinter: process.env.AKTIVVINTER_FEED_URL,
  dogsome: process.env.DOGSOME_FEED_URL,
  byhappyme: process.env.BYHAPPYME_FEED_URL,
  utefugl: process.env.UTEFUGL_FEED_URL,
  kulesokker: process.env.KULESOKKER_FEED_URL,
  satana: process.env.SATANA_FEED_URL,
}

const templateOverrides: Record<string, string | undefined> = {
  solarcamp: process.env.PARTNER_ADS_PRODUCT_LINK_TEMPLATE,
  ritohobby: process.env.RITO_HOBBY_PRODUCT_LINK_TEMPLATE,
  bymoller: process.env.BYMOLLER_PRODUCT_LINK_TEMPLATE,
  aktivvinter: process.env.AKTIVVINTER_PRODUCT_LINK_TEMPLATE,
  dogsome: process.env.DOGSOME_PRODUCT_LINK_TEMPLATE,
  byhappyme: process.env.BYHAPPYME_PRODUCT_LINK_TEMPLATE,
  utefugl: process.env.UTEFUGL_PRODUCT_LINK_TEMPLATE,
  kulesokker: process.env.KULESOKKER_PRODUCT_LINK_TEMPLATE,
  satana: process.env.SATANA_PRODUCT_LINK_TEMPLATE,
}

export function isProgramEnabled(program: PartnerProgram) {
  if (program.key === 'bymoller' && process.env.BYMOLLER_FEED_URL?.trim()) return true
  return program.enabled !== false
}

export function activePartnerPrograms() {
  return partnerPrograms.filter(isProgramEnabled)
}

export function getPartnerProgram(key: string) {
  return activePartnerPrograms().find((program) => program.key === key) ?? null
}

export function programFeedUrl(program: PartnerProgram) {
  return feedOverrides[program.key] || program.feedUrl
}

export function programAffiliateTemplate(program: PartnerProgram) {
  return templateOverrides[program.key] || program.affiliateTemplate
}

export async function loadPartnerFeed(program: PartnerProgram, options?: { fresh?: boolean }): Promise<FeedProduct[]> {
  if (!program.approved || !isProgramEnabled(program)) return []
  const products = await fetchPartnerAdsFeed(programFeedUrl(program), program.merchant, options)
  const template = programAffiliateTemplate(program)

  return products.map((product) => ({
    ...product,
    affiliateUrl: product.productUrl
      ? buildPartnerAdsAffiliateUrl(template, product.productUrl, dealUid(program.merchant, product.id))
      : null,
  }))
}
