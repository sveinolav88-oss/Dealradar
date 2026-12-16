import { createHash } from 'node:crypto'

export type ResendMessage = {
  to: string
  subject: string
  html: string
  text: string
  headers?: Record<string, string>
  idempotencyKey?: string
}

export type ResendSendResult = { ok: true } | { ok: false; error: string; status: number }

export function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.NEWSLETTER_FROM)
}

export function newsletterFrom() {
  return process.env.NEWSLETTER_FROM || ''
}

export function newsletterReplyTo() {
  return process.env.NEWSLETTER_REPLY_TO || 'hei@dealradar.no'
}

export async function sendResendEmail(message: ResendMessage, fetchImpl: typeof fetch = fetch): Promise<ResendSendResult> {
  const result = await postResend('/emails', [message], fetchImpl)
  if (!result.ok) return result
  return { ok: true }
}

/** Resend accepts at most 100 emails per batch call. Callers should stay at or below that. */
export async function sendResendBatch(messages: ResendMessage[], fetchImpl: typeof fetch = fetch): Promise<ResendSendResult> {
  if (messages.length === 0) return { ok: true }
  if (messages.length === 1) return sendResendEmail(messages[0], fetchImpl)
  return postResend('/emails/batch', messages, fetchImpl)
}

export function resendFailureIsPermanent(status: number) {
  return status >= 400 && status < 500 && status !== 408 && status !== 429
}

function batchIdempotencyKey(messages: ResendMessage[]) {
  if (messages.length === 1) return messages[0].idempotencyKey
  const material = messages.map((message) => message.idempotencyKey || message.to).join('\n')
  return createHash('sha256').update(material).digest('hex')
}

async function postResend(path: '/emails' | '/emails/batch', messages: ResendMessage[], fetchImpl: typeof fetch): Promise<ResendSendResult> {
  if (!resendConfigured()) {
    return { ok: false, error: 'RESEND_API_KEY or NEWSLETTER_FROM is not set', status: 0 }
  }

  const from = newsletterFrom()
  const replyTo = newsletterReplyTo()
  const payload = messages.map((message) => ({
    from,
    to: [message.to],
    subject: message.subject,
    html: message.html,
    text: message.text,
    reply_to: replyTo,
    headers: message.headers,
  }))
  const body = path === '/emails' ? payload[0] : payload
  const idempotencyKey = batchIdempotencyKey(messages)

  try {
    const response = await fetchImpl(`https://api.resend.com${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300)
      return { ok: false, error: `Resend ${response.status}: ${detail}`, status: response.status }
    }
    return { ok: true }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Resend request failed', status: 0 }
  }
}
