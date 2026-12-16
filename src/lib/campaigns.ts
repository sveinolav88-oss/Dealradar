import type { Metadata } from 'next'

/**
 * Seasonal landing pages. Add an object here and it gets a stable URL at
 * `/{slug}`, a sitemap entry, a footer link, and a homepage/nav link while
 * the date window is active. The page stays up outside the window.
 *
 * Windows are inclusive, repeat every year, and use the Europe/Oslo calendar.
 * Keep them from overlapping: the first match is the one we feature.
 * Do not reuse a slug that already has its own route (deals, kategorier, …).
 *
 * A later season, for example vinterutsalg, is another object:
 * `{ slug: 'vinterutsalg', start: { month: 2, day: 1 }, end: { month: 2, day: 28 }, … }`.
 * February campaigns should end on the 28th. Day 29 only exists in leap years.
 */
export type MonthDay = { month: number; day: number }

export type CampaignFaq = { question: string; answer: string }

export type SeasonCampaign = {
  slug: string
  navLabel: string
  title: string
  h1: string
  description: string
  offSeasonDescription: string
  ogTitle: string
  ogSubtitle: string
  intro: string
  offSeasonIntro: string
  banner: string
  bannerCta: string
  faqs: CampaignFaq[]
  start: MonthDay
  end: MonthDay
}

export const CAMPAIGN_METHOD =
  'Utvalget følger samme regler som forsiden. Deal Score vises når vi har sett prisen i minst tre dager. Før det er prosenten rabatt mot butikkens oppgitte førpris. Vi sprer listen på flere butikker. «Til butikken» er en annonselenke.'

const MONTHS = [
  'januar',
  'februar',
  'mars',
  'april',
  'mai',
  'juni',
  'juli',
  'august',
  'september',
  'oktober',
  'november',
  'desember',
] as const

export const campaigns: SeasonCampaign[] = [
  {
    slug: 'romjulssalg',
    navLabel: 'Romjulssalg',
    title: 'Romjulssalg – tilbud mellom jul og nyttår',
    h1: 'Romjulssalg',
    description:
      'Romjulssalg hos DealRadar: de sterkeste tilbudene akkurat nå, fra flere butikker. Rabatt mot oppgitt førpris, og Deal Score når vi har prishistorikk.',
    offSeasonDescription:
      'Romjulssalget er ikke i gang nå. DealRadar viser likevel de sterkeste tilbudene som ligger ute, med samme krav som resten av året.',
    ogTitle: 'Romjulssalg',
    ogSubtitle: 'Tilbud mellom jul og nyttår',
    intro:
      'Romjulen er dagene mellom jul og nyttår. Mange butikker setter ned vintervarer da, og noen begynner allerede i siste halvdel av desember. Her er de sterkeste tilbudene som ligger ute nå.',
    offSeasonIntro:
      'Romjulssalget er ikke i gang akkurat nå. Siden blir stående, så en lenke fra Google eller Facebook virker også utenom romjulen. Listen under er de sterkeste tilbudene i dag.',
    banner: 'Romjulssalg: de sterkeste tilbudene akkurat nå, fra flere butikker.',
    bannerCta: 'Se romjulssalget',
    start: { month: 12, day: 15 },
    end: { month: 12, day: 31 },
    faqs: [
      {
        question: 'Hva er romjulssalg?',
        answer:
          'Romjulen er dagene mellom jul og nyttår. Butikkene setter ofte ned sesongvarer da. DealRadar har ikke en egen salgsliste. Vi viser de sterkeste tilbudene som ligger i feedene akkurat nå.',
      },
      {
        question: 'Er en høy rabatt nok?',
        answer:
          'Et høyt prosenttall er rabatt mot butikkens oppgitte førpris, med mindre vi har nok egen prishistorikk til å vise Deal Score. Prosenten alene sier ikke at prisen er den laveste.',
      },
      {
        question: 'Hva skjer med siden etter romjulen?',
        answer:
          'Den blir liggende. Utenom sesongen viser vi de sterkeste tilbudene som ellers ligger på DealRadar, så adressen ikke blir en blindvei.',
      },
    ],
  },
  {
    slug: 'januarsalg',
    navLabel: 'Januarsalg',
    title: 'Januarsalg – vintervarer til lavere pris',
    h1: 'Januarsalg',
    description:
      'Januarsalg hos DealRadar: de sterkeste tilbudene akkurat nå, ofte klær, sko og vinterutstyr. Flere butikker, og lenken til butikken er merket som annonselenke.',
    offSeasonDescription:
      'Januarsalget er i januar. Utenom den måneden viser siden de sterkeste tilbudene som ligger ute nå.',
    ogTitle: 'Januarsalg',
    ogSubtitle: 'Vintervarer i januar',
    intro:
      'I januar setter mange butikker ned det som sto igjen etter jul, særlig klær, sko og vinterutstyr. Ikke alt som kalles salg er en god pris. Her er de sterkeste tilbudene akkurat nå.',
    offSeasonIntro:
      'Januarsalget er i januar. Utenom den måneden står siden oppe, med de sterkeste tilbudene som ligger ute nå.',
    banner: 'Januarsalg: de sterkeste tilbudene akkurat nå, fra flere butikker.',
    bannerCta: 'Se januarsalget',
    start: { month: 1, day: 1 },
    end: { month: 1, day: 31 },
    faqs: [
      {
        question: 'Når er januarsalget?',
        answer:
          'Januarsalget er i januar, når mange butikker setter ned vintervarer etter jul. DealRadar løfter siden i navigasjonen den måneden. Resten av året er siden fortsatt åpen.',
      },
      {
        question: 'Viser dere bare klær?',
        answer:
          'Listen er de sterkeste tilbudene på tvers av kategorier. Lenger ned kan du gå rett til en kategori. Klær og vinterutstyr er ofte med, sammen med det andre som holder mål.',
      },
      {
        question: 'Hvordan tjener DealRadar penger?',
        answer:
          'Lenken «Til butikken» er en annonselenke. Handler du etter å ha klikket, kan vi få provisjon. Det koster ikke ekstra for deg.',
      },
    ],
  },
  {
    slug: 'black-friday',
    navLabel: 'Black Friday',
    title: 'Black Friday – tilbud i salgsuken',
    h1: 'Black Friday',
    description:
      'Black Friday hos DealRadar: de sterkeste tilbudene i salgsuken, fra flere butikker. Samme krav til pris og historikk som resten av året.',
    offSeasonDescription:
      'Black Friday er ikke denne uken. Siden viser de sterkeste tilbudene som ligger ute nå, med samme krav som resten av året.',
    ogTitle: 'Black Friday',
    ogSubtitle: 'Salgsuken i november',
    intro:
      'Black Friday er salgshelgen i slutten av november. Butikkene setter ned mye på en gang, og en oppgitt førpris er ikke alltid like nyttig. Her er de sterkeste tilbudene som ligger ute nå.',
    offSeasonIntro:
      'Black Friday er ikke denne uken. Siden blir stående resten av året, med de sterkeste tilbudene som ligger ute nå.',
    banner: 'Black Friday: de sterkeste tilbudene akkurat nå, fra flere butikker.',
    bannerCta: 'Se Black Friday',
    start: { month: 11, day: 20 },
    end: { month: 11, day: 30 },
    faqs: [
      {
        question: 'Når er Black Friday?',
        answer:
          'Black Friday er i slutten av november. Utenom den uken er siden åpen med de sterkeste tilbudene akkurat nå.',
      },
      {
        question: 'Er alt på salg en god deal?',
        answer:
          'Vi bruker samme krav som resten av året: pris fra butikkens feed, Deal Score når historikken holder, og en ekte annonselenke.',
      },
      {
        question: 'Hvorfor ligger siden oppe hele året?',
        answer:
          'Så et treff i Google eller en delt lenke på Facebook fortsatt virker etter salgshelgen.',
      },
    ],
  },
]

const OSLO = 'Europe/Oslo'

export function campaignPath(campaign: Pick<SeasonCampaign, 'slug'>) {
  return `/${campaign.slug}`
}

export function campaignBySlug(slug: string) {
  return campaigns.find((campaign) => campaign.slug === slug) ?? null
}

export function osloMonthDay(now: Date): MonthDay {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: OSLO,
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  const day = Number(parts.find((part) => part.type === 'day')?.value)
  return { month, day }
}

/** Inclusive month-day window. A start after the end wraps across New Year. */
export function isMonthDayInWindow(date: MonthDay, start: MonthDay, end: MonthDay) {
  const key = date.month * 100 + date.day
  const startKey = start.month * 100 + start.day
  const endKey = end.month * 100 + end.day
  if (startKey <= endKey) return key >= startKey && key <= endKey
  return key >= startKey || key <= endKey
}

export function isCampaignActive(campaign: SeasonCampaign, now: Date) {
  return isMonthDayInWindow(osloMonthDay(now), campaign.start, campaign.end)
}

/** The campaign to feature in the header and on the homepage. Null outside every window. */
export function activeCampaign(now = new Date()) {
  return campaigns.find((campaign) => isCampaignActive(campaign, now)) ?? null
}

export function campaignWindowLabel(campaign: SeasonCampaign) {
  const startMonth = MONTHS[campaign.start.month - 1]
  const endMonth = MONTHS[campaign.end.month - 1]
  if (campaign.start.month === campaign.end.month) {
    return `${campaign.start.day}.–${campaign.end.day}. ${startMonth}`
  }
  return `${campaign.start.day}. ${startMonth}–${campaign.end.day}. ${endMonth}`
}

export function campaignStatusNote(campaign: SeasonCampaign, now: Date) {
  const windowLabel = campaignWindowLabel(campaign)
  if (isCampaignActive(campaign, now)) return `Sesongvinduet er ${windowLabel}, norsk tid.`
  return `Sesongvinduet er ${windowLabel}, norsk tid. Utenom det står siden oppe med dagens sterkeste tilbud.`
}

export function campaignMetadata(campaign: SeasonCampaign, now: Date): Metadata {
  const description = isCampaignActive(campaign, now) ? campaign.description : campaign.offSeasonDescription
  const path = campaignPath(campaign)
  return {
    title: campaign.title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      title: campaign.ogTitle,
      description,
      url: path,
      locale: 'nb_NO',
      type: 'website',
      siteName: 'DealRadar',
    },
    twitter: {
      card: 'summary_large_image',
      title: campaign.ogTitle,
      description,
    },
  }
}
