import { databaseConfigured, getPool } from './db'
import { NEWSLETTER_CONSENT_TEXT, NEWSLETTER_CONSENT_VERSION } from './newsletter-copy'
import { isNewsletterToken, newNewsletterToken } from './newsletter-mail'

export type SubscriberClaim = {
  id: string
  email: string
  confirmToken: string | null
  unsubscribeToken: string
}

export type StoredSignup = {
  status: 'pending' | 'confirmed' | 'unsubscribed'
  confirmToken: string | null
  unsubscribeToken: string
}

export function newsletterDatabaseConfigured() {
  return databaseConfigured()
}

export async function upsertSubscriber(email: string): Promise<StoredSignup | null> {
  const db = getPool()
  if (!db) return null
  const confirmToken = newNewsletterToken()
  const unsubscribeToken = newNewsletterToken()
  const result = await db.query<{ status: StoredSignup['status']; confirm_token: string | null; unsubscribe_token: string }>(
    `insert into newsletter_subscribers (
       email, status, confirm_token, unsubscribe_token,
       consent_text, consent_version, consented_at, confirm_email_status, updated_at
     ) values ($1, 'pending', $2, $3, $4, $5, now(), 'pending', now())
     on conflict (email) do update set
       status = case when newsletter_subscribers.status = 'confirmed' then 'confirmed' else 'pending' end,
       confirm_token = case
         when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.confirm_token
         else excluded.confirm_token
       end,
       consent_text = excluded.consent_text,
       consent_version = excluded.consent_version,
       consented_at = now(),
       confirmed_at = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.confirmed_at else null end,
       unsubscribed_at = case when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.unsubscribed_at else null end,
       confirm_email_status = case
         when newsletter_subscribers.status = 'confirmed' then newsletter_subscribers.confirm_email_status
         else 'pending'
       end,
       updated_at = now()
     returning status, confirm_token, unsubscribe_token`,
    [email, confirmToken, unsubscribeToken, NEWSLETTER_CONSENT_TEXT, NEWSLETTER_CONSENT_VERSION],
  )
  const row = result.rows[0]
  if (!row) return null
  return { status: row.status, confirmToken: row.confirm_token, unsubscribeToken: row.unsubscribe_token }
}

export async function markConfirmationSent(email: string, confirmToken: string) {
  const db = getPool()
  if (!db) return
  await db.query(
    `update newsletter_subscribers
     set confirm_email_status = 'sent', updated_at = now()
     where email = $1 and confirm_token = $2`,
    [email, confirmToken],
  )
}

export async function listQueuedConfirmations(limit: number): Promise<SubscriberClaim[]> {
  const db = getPool()
  if (!db) return []
  const result = await db.query<{ id: string; email: string; confirm_token: string; unsubscribe_token: string }>(
    `select id, email, confirm_token, unsubscribe_token
     from newsletter_subscribers
     where status = 'pending'
       and confirm_email_status = 'pending'
       and confirm_token is not null
     order by created_at, id
     limit $1`,
    [limit],
  )
  return result.rows.map((row) => ({
    id: row.id,
    email: row.email,
    confirmToken: row.confirm_token,
    unsubscribeToken: row.unsubscribe_token,
  }))
}

export async function confirmSubscriber(token: string): Promise<'confirmed' | 'invalid' | 'unavailable'> {
  if (!isNewsletterToken(token)) return 'invalid'
  const db = getPool()
  if (!db) return 'unavailable'
  try {
    const result = await db.query(
      `update newsletter_subscribers
       set status = 'confirmed',
           confirmed_at = coalesce(confirmed_at, now()),
           confirm_token = null,
           confirm_email_status = 'sent',
           updated_at = now()
       where confirm_token = $1 and status = 'pending'`,
      [token],
    )
    return (result.rowCount ?? 0) > 0 ? 'confirmed' : 'invalid'
  } catch (error) {
    console.error('[newsletter] Confirmation update failed', error instanceof Error ? error.message : error)
    return 'unavailable'
  }
}

export async function unsubscribeSubscriber(token: string): Promise<'unsubscribed' | 'invalid' | 'unavailable'> {
  if (!isNewsletterToken(token)) return 'invalid'
  const db = getPool()
  if (!db) return 'unavailable'
  try {
    const result = await db.query(
      `update newsletter_subscribers
       set status = 'unsubscribed',
           unsubscribed_at = coalesce(unsubscribed_at, now()),
           confirm_token = null,
           updated_at = now()
       where unsubscribe_token = $1`,
      [token],
    )
    return (result.rowCount ?? 0) > 0 ? 'unsubscribed' : 'invalid'
  } catch (error) {
    console.error('[newsletter] Unsubscribe update failed', error instanceof Error ? error.message : error)
    return 'unavailable'
  }
}

/** Short transaction: drop crashed claims, then lock the next confirmed rows. */
export async function claimDigestRecipients(issueKey: string, limit: number): Promise<SubscriberClaim[]> {
  const db = getPool()
  if (!db) return []
  const client = await db.connect()
  try {
    await client.query('begin')
    await client.query(
      `delete from newsletter_deliveries
       where issue_key = $1 and status = 'sending' and created_at < now() - interval '15 minutes'`,
      [issueKey],
    )
    const claimed = await client.query<{ subscriber_id: string }>(
      `with picked as (
         select s.id
         from newsletter_subscribers s
         where s.status = 'confirmed'
           and not exists (
             select 1 from newsletter_deliveries d
             where d.subscriber_id = s.id and d.issue_key = $1
           )
         order by s.created_at, s.id
         limit $2
         for update of s skip locked
       )
       insert into newsletter_deliveries (subscriber_id, issue_key, status)
       select id, $1, 'sending' from picked
       returning subscriber_id`,
      [issueKey, limit],
    )
    if (claimed.rows.length === 0) {
      await client.query('commit')
      return []
    }
    const people = await client.query<{ id: string; email: string; unsubscribe_token: string }>(
      `select id, email, unsubscribe_token
       from newsletter_subscribers
       where id = any($1::uuid[])`,
      [claimed.rows.map((row) => row.subscriber_id)],
    )
    await client.query('commit')
    return people.rows.map((row) => ({
      id: row.id,
      email: row.email,
      confirmToken: null,
      unsubscribeToken: row.unsubscribe_token,
    }))
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

export async function markDeliveries(ids: string[], issueKey: string, status: 'sent' | 'failed') {
  const db = getPool()
  if (!db || ids.length === 0) return
  await db.query(
    `update newsletter_deliveries
     set status = $3, sent_at = case when $3 = 'sent' then now() else sent_at end
     where issue_key = $1 and subscriber_id = any($2::uuid[])`,
    [issueKey, ids, status],
  )
}

export async function releaseDeliveries(ids: string[], issueKey: string) {
  const db = getPool()
  if (!db || ids.length === 0) return
  await db.query(
    `delete from newsletter_deliveries
     where issue_key = $1 and subscriber_id = any($2::uuid[]) and status = 'sending'`,
    [issueKey, ids],
  )
}
