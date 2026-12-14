import { databaseConfigured, getPool } from './db'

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

export async function loadClickSummary() {
  if (!databaseConfigured()) return null
  const db = getPool()
  if (!db) return null
  try {
    const result = await db.query<{ merchant: string; clicks: number }>(
      `select coalesce(merchant, 'Ukjent') as merchant, count(*)::int as clicks
       from click_events
       where clicked_at >= now() - interval '30 days'
       group by merchant
       order by clicks desc
       limit 20`,
    )
    return {
      total: result.rows.reduce((sum, row) => sum + Number(row.clicks), 0),
      rows: result.rows,
    }
  } catch (error) {
    console.error('DealRadar click summary unavailable', error instanceof Error ? error.message : error)
    return null
  }
}
