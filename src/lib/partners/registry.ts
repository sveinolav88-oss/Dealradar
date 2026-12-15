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
  /** Omitted when Partner-ads does not publish the rate on the feed or the click redirect. */
  commissionPercent?: number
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
  {
    key: 'hundinorge',
    merchant: 'Hund i Norge',
    programId: '8221',
    partnerId: '57447',
    bannerId: '79683',
    feedId: '60',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=79683&feedid=60',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=79683&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'dyrebutikk',
    merchant: 'Dyrebutikk.no',
    programId: '7987',
    partnerId: '57447',
    bannerId: '81809',
    feedId: '67',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=81809&feedid=67',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=81809&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'doggonesmart',
    merchant: 'Dog Gone Smart',
    programId: '8655',
    partnerId: '57447',
    bannerId: '84591',
    feedId: '76',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=84591&feedid=76',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=84591&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'buddyschoice',
    merchant: 'Buddys Choice NO',
    programId: '12982',
    partnerId: '57447',
    bannerId: '119653',
    feedId: '254',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=119653&feedid=254',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=119653&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'australianbodycare',
    merchant: 'Australian Bodycare NO',
    programId: '9241',
    partnerId: '57447',
    bannerId: '91619',
    feedId: '122',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=91619&feedid=122',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=91619&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'staybeautiful',
    merchant: 'Staybeautiful Norge',
    programId: '9404',
    partnerId: '57447',
    bannerId: '93531',
    feedId: '130',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=93531&feedid=130',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=93531&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'canacare',
    merchant: 'Cana Care NO',
    programId: '12448',
    partnerId: '57447',
    bannerId: '116926',
    feedId: '244',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=116926&feedid=244',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=116926&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'bobohome',
    merchant: 'BOBOHome.no',
    programId: '11432',
    partnerId: '57447',
    bannerId: '111029',
    feedId: '216',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=111029&feedid=216',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=111029&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'dibea',
    merchant: 'Dibea',
    programId: '12024',
    partnerId: '57447',
    bannerId: '114323',
    feedId: '229',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=114323&feedid=229',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=114323&htmlurl=PRODUKTLINK',
    cookieDays: 40,
    approved: true,
  },
  {
    key: 'proshop',
    merchant: 'Proshop.no',
    programId: '7083',
    partnerId: '57447',
    bannerId: '68769',
    feedId: '40',
    feedUrl: 'https://www.partner-ads.com/no/feed_udlaes.php?partnerid=57447&bannerid=68769&feedid=40',
    affiliateTemplate: 'https://www.partner-ads.com/no/klikbanner.php?partnerid=57447&bannerid=68769&htmlurl=PRODUKTLINK',
    cookieDays: 40,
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
  hundinorge: process.env.HUNDINORGE_FEED_URL,
  dyrebutikk: process.env.DYREBUTIKK_FEED_URL,
  doggonesmart: process.env.DOGGONESMART_FEED_URL,
  buddyschoice: process.env.BUDDYSCHOICE_FEED_URL,
  australianbodycare: process.env.AUSTRALIANBODYCARE_FEED_URL,
  staybeautiful: process.env.STAYBEAUTIFUL_FEED_URL,
  canacare: process.env.CANACARE_FEED_URL,
  bobohome: process.env.BOBOHOME_FEED_URL,
  dibea: process.env.DIBEA_FEED_URL,
  proshop: process.env.PROSHOP_FEED_URL,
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
  hundinorge: process.env.HUNDINORGE_PRODUCT_LINK_TEMPLATE,
  dyrebutikk: process.env.DYREBUTIKK_PRODUCT_LINK_TEMPLATE,
  doggonesmart: process.env.DOGGONESMART_PRODUCT_LINK_TEMPLATE,
  buddyschoice: process.env.BUDDYSCHOICE_PRODUCT_LINK_TEMPLATE,
  australianbodycare: process.env.AUSTRALIANBODYCARE_PRODUCT_LINK_TEMPLATE,
  staybeautiful: process.env.STAYBEAUTIFUL_PRODUCT_LINK_TEMPLATE,
  canacare: process.env.CANACARE_PRODUCT_LINK_TEMPLATE,
  bobohome: process.env.BOBOHOME_PRODUCT_LINK_TEMPLATE,
  dibea: process.env.DIBEA_PRODUCT_LINK_TEMPLATE,
  proshop: process.env.PROSHOP_PRODUCT_LINK_TEMPLATE,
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
