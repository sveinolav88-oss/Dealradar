import { getPublishedCatalog } from './published-catalog'
import { signupMessages, type SignupMessageKey } from './newsletter-copy'
import {
  DIGEST_BATCH_SIZE,
  digestIssueKey,
  idempotencyKey,
  normalizeEmail,
  renderConfirmEmail,
  renderDigest,
  selectDigestDeals,
  type DigestDeal,
} from './newsletter-mail'
import {
  claimDigestRecipients,
  listQueuedConfirmations,
  markConfirmationSent,
  markDeliveries,
  newsletterDatabaseConfigured,
  releaseDeliveries,
  upsertSubscriber,
  type SubscriberClaim,
} from './newsletter-store'
import { resendConfigured, resendFailureIsPermanent, sendResendBatch, sendResendEmail, type ResendMessage } from './resend'

const QUEUED_LOG = '[newsletter] RESEND_API_KEY or NEWSLETTER_FROM is not set. Confirmation email queued; the signup was stored.'

export type SubscribeResult =
  | { ok: true; state: 'confirm_sent' | 'confirm_queued' | 'already_confirmed'; message: string }
  | { ok: false; error: SignupMessageKey; message: string }

export function subscribeRedirectStatus(result: SubscribeResult) {
  if (!result.ok) {
    if (result.error === 'invalid_email') return 'invalid'
    if (result.error === 'consent_required') return 'consent'
    return 'unavailable'
  }
  if (result.state === 'confirm_sent') return 'sent'
  if (result.state === 'confirm_queued') return 'queued'
  return 'already'
}

export async function subscribeToNewsletter(emailRaw: string, consent: boolean): Promise<SubscribeResult> {
  if (!consent) return fail('consent_required')
  const email = normalizeEmail(emailRaw)
  if (!email) return fail('invalid_email')
  if (!newsletterDatabaseConfigured()) {
    console.error('[newsletter] DATABASE_URL is not set. Signup was not stored.')
    return fail('unavailable')
  }

  try {
    const stored = await upsertSubscriber(email)
    if (!stored) return fail('unavailable')
    if (stored.status === 'confirmed') {
      return { ok: true, state: 'already_confirmed', message: signupMessages.already_confirmed }
    }
    if (!stored.confirmToken) return fail('unavailable')
    const sent = await sendConfirmation(email, stored.confirmToken)
    if (sent === 'sent') return { ok: true, state: 'confirm_sent', message: signupMessages.confirm_sent }
    if (sent === 'queued') return { ok: true, state: 'confirm_queued', message: signupMessages.confirm_queued }
    return { ok: true, state: 'confirm_queued', message: signupMessages.confirm_queued }
  } catch (error) {
    console.error('[newsletter] Signup failed', error instanceof Error ? error.message : error)
    return fail('unavailable')
  }
}

export async function flushQueuedConfirmations(limit = DIGEST_BATCH_SIZE) {
  if (!newsletterDatabaseConfigured()) return { queued: 0, sent: 0 }
  const queued = await listQueuedConfirmations(limit)
  if (!resendConfigured()) {
    if (queued.length > 0) console.error(QUEUED_LOG)
    return { queued: queued.length, sent: 0 }
  }
  let sent = 0
  for (const subscriber of queued) {
    if (!subscriber.confirmToken) continue
    const outcome = await sendConfirmation(subscriber.email, subscriber.confirmToken)
    if (outcome === 'sent') sent += 1
  }
  return { queued: queued.length, sent }
}

export async function runWeeklyNewsletter(now = new Date()) {
  if (!newsletterDatabaseConfigured()) {
    return { ok: false as const, status: 503, error: 'DATABASE_URL is not configured' }
  }

  const flush = await flushQueuedConfirmations()
  if (!resendConfigured()) {
    console.error('[newsletter] RESEND_API_KEY or NEWSLETTER_FROM is not set. Weekly digest skipped.')
    return { ok: true as const, status: 200, skipped: true, reason: 'resend_not_configured', flush }
  }

  const catalog = await getPublishedCatalog()
  const deals = selectDigestDeals(catalog.deals.length > 0 ? catalog.deals : catalog.catalog)
  if (deals.length === 0) {
    console.error('[newsletter] No tracked deals in the catalog snapshot. Weekly digest skipped.')
    return { ok: true as const, status: 200, skipped: true, reason: 'no_deals', flush, deals: 0 }
  }

  const issueKey = digestIssueKey(now)
  let sent = 0
  let failed = 0
  let retryable = false

  while (!retryable) {
    const recipients = await claimDigestRecipients(issueKey, DIGEST_BATCH_SIZE)
    if (recipients.length === 0) break
    const outcome = await dispatchDigest(recipients, deals, issueKey, now)
    sent += outcome.sent
    failed += outcome.failed
    retryable = outcome.retryable
  }

  if (retryable) {
    return { ok: false as const, status: 500, error: 'Digest send will be retried', sent, failed, issueKey, flush }
  }
  return { ok: true as const, status: 200, sent, failed, deals: deals.length, issueKey, flush }
}

async function sendConfirmation(email: string, confirmToken: string): Promise<'sent' | 'queued' | 'failed'> {
  if (!resendConfigured()) {
    console.error(QUEUED_LOG)
    return 'queued'
  }
  const message = renderConfirmEmail(confirmToken)
  const result = await sendResendEmail({
    to: email,
    subject: message.subject,
    html: message.html,
    text: message.text,
    headers: message.headers,
    idempotencyKey: idempotencyKey('confirm', [confirmToken]),
  })
  if (!result.ok) {
    console.error('[newsletter] Confirmation email failed and was left queued.', result.error)
    return 'failed'
  }
  await markConfirmationSent(email, confirmToken)
  return 'sent'
}

async function dispatchDigest(recipients: SubscriberClaim[], deals: DigestDeal[], issueKey: string, now: Date) {
  const messages = recipients.map((person) => digestMessage(person, deals, issueKey, now))
  const batch = await sendResendBatch(messages)
  if (batch.ok) {
    await markDeliveries(recipients.map((person) => person.id), issueKey, 'sent')
    return { sent: recipients.length, failed: 0, retryable: false }
  }
  if (recipients.length > 1) return sendDigestOneByOne(recipients, deals, issueKey, now)
  if (resendFailureIsPermanent(batch.status)) {
    await markDeliveries(recipients.map((person) => person.id), issueKey, 'failed')
    console.error('[newsletter] Digest recipient was rejected', batch.error)
    return { sent: 0, failed: 1, retryable: false }
  }
  await releaseDeliveries(recipients.map((person) => person.id), issueKey)
  console.error('[newsletter] Digest send failed and will be retried', batch.error)
  return { sent: 0, failed: 0, retryable: true }
}

async function sendDigestOneByOne(recipients: SubscriberClaim[], deals: DigestDeal[], issueKey: string, now: Date) {
  let sent = 0
  let failed = 0
  let retryable = false
  for (const person of recipients) {
    const result = await sendResendEmail(digestMessage(person, deals, issueKey, now))
    if (result.ok) {
      await markDeliveries([person.id], issueKey, 'sent')
      sent += 1
      continue
    }
    if (resendFailureIsPermanent(result.status)) {
      await markDeliveries([person.id], issueKey, 'failed')
      failed += 1
      console.error('[newsletter] Digest recipient was rejected', result.error)
      continue
    }
    await releaseDeliveries([person.id], issueKey)
    retryable = true
    console.error('[newsletter] Digest recipient will be retried', result.error)
  }
  return { sent, failed, retryable }
}

function digestMessage(person: SubscriberClaim, deals: DigestDeal[], issueKey: string, now: Date): ResendMessage {
  const rendered = renderDigest(deals, person.unsubscribeToken, now)
  return {
    to: person.email,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    headers: rendered.headers,
    idempotencyKey: idempotencyKey(`digest-${issueKey}`, [person.email]),
  }
}

function fail(error: SignupMessageKey): SubscribeResult {
  return { ok: false, error, message: signupMessages[error] }
}
