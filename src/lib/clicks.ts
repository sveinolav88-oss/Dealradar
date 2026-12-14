import { getPool } from './db'

export type ClickEvent = {
  uid?: string | null
  merchant?: string | null
  productId?: string | null
  affiliateUrl: string
  referrer?: string | null
}

export async function recordClick(event: ClickEvent) {
  const db = getPool()
  if (!db) return { stored: false }

  try {
    await db.query(
      `insert into click_events (uid, merchant, product_id, affiliate_url, referrer)
       values ($1, $2, $3, $4, $5)`,
      [event.uid ?? null, event.merchant ?? null, event.productId ?? null, event.affiliateUrl, event.referrer ?? null],
    )
    return { stored: true }
  } catch (error) {
    console.error('DealRadar click tracking failed', error instanceof Error ? error.message : error)
    return { stored: false }
  }
}
